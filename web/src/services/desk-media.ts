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
    const nodes: CanvasNodeData[] = [{ id: nanoid(), type: CanvasNodeType.Text, title: idea.plan?.title || idea.title, position: { x: 80, y: 80 }, width: 440, height: 320, metadata: { content: idea.plan?.body || idea.body || idea.title, status: "success" } }];
    for (const [index, target] of deskMediaTargets(idea).entries()) nodes.push({ id: "desk-text-" + idea.id + "-" + index, type: CanvasNodeType.Text, title: target.title, position: { x: 600 + index % 3 * 380, y: 80 + Math.floor(index / 3) * 300 }, width: 340, height: 240, metadata: { content: target.prompt, status: "success" } });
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
    await useDeskStore.getState().update((current) => { const item = current.ideas.find((entry) => entry.id === ideaId); if (!item) throw new Error("原灵感已改变，画布仍保留"); item.projectId = id; return current; });
    return id;
}

// Prepare every immutable original before the first POST. This is an adapter to
// the existing journal/API, not another generation service or background queue.
export async function generateDeskMedia(ideaId: string, model: CatalogModel, presetIndex: number, selected: string[], signal: AbortSignal) {
    await flushDeskWrites(); signal.throwIfAborted();
    const idea = useDeskStore.getState().data.ideas.find((item) => item.id === ideaId), client = useStudioStore.getState().client;
    if (!idea || !client || model.task_type !== "text_to_image") throw new Error("请连接媒体服务并选择可用文生图模型");
    const targets = deskMediaTargets(idea).filter((target) => selected.includes(target.id));
    if (!targets.length) throw new Error("请选择要生成的素材");
    const projectId = await deskToCanvas(ideaId), currentIdea = useDeskStore.getState().data.ideas.find((item) => item.id === ideaId)!;
    const existing = await journalList("intents"), prepared: { target: string; intentId: string; origin: string; fingerprint: string }[] = [];
    for (const [index, target] of targets.entries()) {
        signal.throwIfAborted();
        if (useStudioStore.getState().client !== client) throw new Error("连接已切换，原任务保留");
        const link = currentIdea.tasks.find((item) => item.target === target.id), nodeId = `desk-generation-${idea.id}-${target.id}`;
        if (link && (link.fingerprint !== client.fingerprint || link.origin !== client.origin)) throw new Error("请使用原连接核对既有素材任务");
        const original = link ? existing.find((item) => item.id === link.intentId) : existing.find((item) => item.identity.fingerprint === client.fingerprint && item.projectId === projectId && item.nodeId === nodeId);
        if (link && !original) throw new Error("原素材任务记录不在此浏览器，请先核对，未补发生成");
        const request = buildComposerRequest(model, presetIndex, { input: { prompt: target.prompt }, parameters: {}, references: {} });
        const node: CanvasNodeData = { id: nodeId, type: "studio:task", title: target.title || model.usage.display_name, position: { x: 600 + index % 3 * 380, y: 1050 + Math.floor(index / 3) * 300 }, width: 340, height: 260, metadata: { prompt: target.prompt, model: model.id, status: "loading" } };
        const intent = original || await createIntent(projectId, nodeId, model, request, { node, sourceIds: [] });
        prepared.push({ target: target.id, intentId: intent.id, origin: client.origin, fingerprint: client.fingerprint });
    }
    await useDeskStore.getState().update((current) => {
        const item = current.ideas.find((entry) => entry.id === ideaId); if (!item) throw new Error("原内容已改变，已准备请求仍保留在任务页");
        for (const link of prepared) { const old = item.tasks.find((entry) => entry.target === link.target); if (old && old.intentId !== link.intentId) throw new Error("其他页面已关联原任务，未发送重复生成"); if (!old) item.tasks.push(link); }
        return current;
    }, false);
    for (const task of prepared) {
        signal.throwIfAborted();
        const result = await submitIntent(task.intentId, signal);
        if (!result.job) throw new Error("原提交仍需核对，后续未发送项保留");
    }
    return projectId;
}
