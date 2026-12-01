import { nanoid } from "nanoid";
import { flushDeskWrites, useDeskStore } from "@/stores/use-desk-store";
import { useCanvasStore } from "@/stores/canvas/use-canvas-store";
import { useStudioStore } from "@/stores/use-studio-store";
import { createIntent, submitIntent } from "./aggregator-engine";
import { journalList } from "./aggregator-journal";
import { newManagedMediaKey, trackLocalMediaWrite } from "./studio-local-media";
import { setImageBlob } from "./image-storage";
import { setMediaBlob } from "./file-storage";
import { blobHash } from "./api/aggregator/client";
import { buildComposerRequest } from "./api/aggregator/composer";
import { flushStudioDocuments } from "./studio-persistence";
import type { CatalogModel } from "./api/aggregator/types";
import type { DeskIdea } from "./desk-types";
import { CanvasNodeType, type CanvasNodeData } from "@/types/canvas";
import { deskCanvasDiff, deskSnapshot, deskTextSources, type DeskCanvasChange } from "@/lib/desk-canvas";

export function deskMediaTargets(idea: DeskIdea) {
    const plan = idea.plan;
    return plan ? [
        ...(plan.coverPrompt.trim() ? [{ id: "cover", title: plan.coverText || plan.title, prompt: plan.coverPrompt }] : []),
        ...plan.images.filter((item) => item.prompt.trim()).map((item) => ({ id: "image:" + item.id, title: item.caption, prompt: item.prompt })),
        ...plan.shots.filter((item) => item.prompt.trim()).map((item, index) => ({ id: "shot:" + item.id, title: `${index + 1} · ${item.visual}`, prompt: item.prompt })),
    ] : [];
}
export async function deskToCanvas(ideaId: string): Promise<string> {
    await flushDeskWrites();
    const data = useDeskStore.getState().data, idea = data.ideas.find((item) => item.id === ideaId);
    if (!idea) throw new Error("请选择内容");
    const existing = useCanvasStore.getState().projects.find((item) => item.id === idea.projectId);
    if (existing) return existing.id;
    await flushStudioDocuments();
    const nodes: CanvasNodeData[] = deskTextSources(idea).map((source, index) => ({ id: `desk-text-${idea.id}-${source.role}`, type: CanvasNodeType.Text, title: source.title, position: index ? { x: 600 + (index - 1) % 3 * 380, y: 80 + Math.floor((index - 1) / 3) * 300 } : { x: 80, y: 80 }, width: index ? 340 : 440, height: index ? 240 : 320, metadata: { content: source.content, status: "success" } }));
    await trackLocalMediaWrite(async () => {
        for (const [index, id] of idea.fileIds.entries()) {
            const file = data.files[id];
            if (!file || await blobHash(file.blob) !== file.sha256) throw new Error("工作台参考原件无法核对");
            const image = file.mime.startsWith("image/"), key = newManagedMediaKey(image ? "image" : "media");
            await (image ? setImageBlob(key, file.blob) : setMediaBlob(key, file.blob));
            const type = image ? CanvasNodeType.Image : file.mime.startsWith("video/") ? CanvasNodeType.Video : file.mime.startsWith("audio/") ? CanvasNodeType.Audio : "studio:model3d";
            const bitmap = image ? await createImageBitmap(file.blob) : undefined;
            const dimensions = bitmap ? { naturalWidth: bitmap.width, naturalHeight: bitmap.height } : {}; bitmap?.close();
            nodes.push({ id: nanoid(), type, title: file.name, position: { x: 80 + index * 340, y: 500 }, width: 300, height: dimensions.naturalHeight && dimensions.naturalWidth ? 300 * dimensions.naturalHeight / dimensions.naturalWidth : 240, metadata: { storageKey: key, mimeType: file.mime, bytes: file.bytes, ...dimensions, status: "success" } });
        }
    });
    const id = useCanvasStore.getState().importProject({ title: idea.plan?.title || idea.title, nodes, connections: [], viewport: { x: 0, y: 0, k: 0.8 } });
    await flushStudioDocuments();
    await useDeskStore.getState().update((current) => { const item = current.ideas.find((entry) => entry.id === ideaId); if (!item) throw new Error("原灵感已改变，画布仍保留"); item.projectId = id; item.canvasSnapshot = deskSnapshot(idea, id, nodes); return current; });
    return id;
}

// Prepare every immutable original before the first POST. This is an adapter to
// the existing journal/API, not another generation service or background queue.
export async function generateDeskMedia(ideaId: string, model: CatalogModel, presetIndex: number, selected: string[], signal: AbortSignal, variantId?: string) {
    await flushDeskWrites(); signal.throwIfAborted();
    const idea = useDeskStore.getState().data.ideas.find((item) => item.id === ideaId), client = useStudioStore.getState().client;
    if (!idea || !client || model.task_type !== "text_to_image") throw new Error("请连接媒体服务并选择可用文生图模型");
    const targets = deskMediaTargets(idea).filter((target) => selected.includes(target.id));
    if (!targets.length) throw new Error("请选择要生成的素材");
    const projectId = await deskToCanvas(ideaId), currentIdea = useDeskStore.getState().data.ideas.find((item) => item.id === ideaId)!;
    const existing = await journalList("intents"), prepared: DeskIdea["tasks"] = [];
    for (const [index, target] of targets.entries()) {
        signal.throwIfAborted();
        if (useStudioStore.getState().client !== client) throw new Error("连接已切换，原任务保留");
        const link = currentIdea.tasks.filter((item) => item.target === target.id && (variantId ? item.variantId === variantId : true)).at(-1), nodeId = `desk-generation-${idea.id}-${target.id}${variantId ? "-version-" + variantId : ""}`;
        if (link && (link.fingerprint !== client.fingerprint || link.origin !== client.origin)) throw new Error("请使用原连接核对既有素材任务");
        const original = link ? existing.find((item) => item.id === link.intentId) : existing.find((item) => item.identity.fingerprint === client.fingerprint && item.projectId === projectId && item.nodeId === nodeId);
        if (link && !original) throw new Error("原素材任务记录不在此浏览器，请先核对，未补发生成");
        const request = buildComposerRequest(model, presetIndex, { input: { prompt: target.prompt }, parameters: {}, references: {} });
        const node: CanvasNodeData = { id: nodeId, type: "studio:task", title: target.title || model.usage.display_name, position: { x: 600 + index % 3 * 380, y: variantId ? Math.max(1050, ...useCanvasStore.getState().projects.find(project => project.id === projectId)!.nodes.map(node => node.position.y + node.height)) + 80 : 1050 + Math.floor(index / 3) * 300 }, width: 340, height: 260, metadata: { prompt: target.prompt, model: model.id, status: "loading" } };
        const intent = original || await createIntent(projectId, nodeId, model, request, { node, sourceIds: [] });
        prepared.push(link || { target: target.id, intentId: intent.id, origin: client.origin, fingerprint: client.fingerprint, ...(variantId ? { variantId } : {}), prompt: target.prompt, createdAt: new Date().toISOString() });
    }
    await useDeskStore.getState().update((current) => {
        const item = current.ideas.find((entry) => entry.id === ideaId); if (!item) throw new Error("原内容已改变，已准备请求仍保留在任务页");
        for (const link of prepared) { const old = item.tasks.find((entry) => entry.target === link.target && entry.variantId === link.variantId); if (old && old.intentId !== link.intentId) throw new Error("其他页面已关联原任务，未发送重复生成"); if (!old) item.tasks.push(link); }
        return current;
    }, false);
    for (const task of prepared) {
        signal.throwIfAborted();
        const result = await submitIntent(task.intentId, signal);
        if (!result.job) throw new Error("原提交仍需核对，后续未发送项保留");
    }
    return projectId;
}

export async function previewDeskCanvasUpdate(ideaId: string) {
    await flushDeskWrites(); await flushStudioDocuments();
    const idea = useDeskStore.getState().data.ideas.find(item => item.id === ideaId), project = useCanvasStore.getState().projects.find(item => item.id === idea?.projectId);
    if (!idea?.canvasSnapshot || !project) throw new Error("这个关联画布没有可核对的初始快照，请在画布中手工继续");
    return { ideaId, projectId: project.id, source: JSON.stringify(idea), canvas: JSON.stringify(project), changes: deskCanvasDiff(idea, project.nodes) };
}
export async function applyDeskCanvasUpdate(preview: Awaited<ReturnType<typeof previewDeskCanvasUpdate>>, selected: string[]) {
    await flushDeskWrites(); await flushStudioDocuments();
    const idea = useDeskStore.getState().data.ideas.find(item => item.id === preview.ideaId), project = useCanvasStore.getState().projects.find(item => item.id === preview.projectId);
    if (!idea || !project || JSON.stringify(idea) !== preview.source || JSON.stringify(project) !== preview.canvas) throw new Error("内容或画布已改变，请重新预览");
    const changes = preview.changes.filter(item => selected.includes(item.role));
    if (changes.some(item => item.conflict)) throw new Error("画布人工修改已保留，请手工核对冲突节点");
    const nodes = [...project.nodes];
    for (const change of changes) {
        const index = nodes.findIndex(node => node.id === change.id);
        if (change.remove) { if (index >= 0) nodes.splice(index, 1); }
        else if (index >= 0) nodes[index] = { ...nodes[index], title: change.title, metadata: { ...nodes[index].metadata, content: change.after } };
        else nodes.push({ id: change.id, type: CanvasNodeType.Text, title: change.title, position: { x: 600, y: 80 + nodes.length * 300 }, width: 340, height: 240, metadata: { content: change.after, status: "success" } });
    }
    const removed = new Set(changes.filter(item => item.remove).map(item => item.id));
    useCanvasStore.getState().updateProject(project.id, { nodes, connections: project.connections.filter(item => !removed.has(item.fromNodeId) && !removed.has(item.toNodeId)) });
    await flushStudioDocuments();
    await useDeskStore.getState().update(current => {
        const item = current.ideas.find(row => row.id === idea.id); if (!item || JSON.stringify(item) !== preview.source) throw new Error("画布已更新，内容关联请重新核对");
        const previous = item.canvasSnapshot!.nodes.filter(node => !changes.some(change => change.role === node.role));
        item.canvasSnapshot = { ...item.canvasSnapshot!, sourceUpdatedAt: idea.updatedAt, nodes: [...previous, ...changes.filter(change => !change.remove).map(change => ({ id: change.id, role: change.role, title: change.title, content: change.after }))] }; return current;
    });
}
