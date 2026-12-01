import type { DeskCanvasSnapshot, DeskIdea } from "@/services/desk-types";
import type { CanvasNodeData } from "@/types/canvas";

export function deskTextSources(idea: DeskIdea) {
    return [{ role: "body", title: idea.plan?.title || idea.title, content: idea.plan?.body || idea.body || idea.title },
        ...(idea.plan ? [
            ...(idea.plan.coverPrompt.trim() ? [{ role: "cover", title: idea.plan.coverText || idea.plan.title, content: idea.plan.coverPrompt }] : []),
            ...idea.plan.images.filter(item => item.prompt.trim()).map(item => ({ role: "image:" + item.id, title: item.caption, content: item.prompt })),
            ...idea.plan.shots.filter(item => item.prompt.trim()).map((item, index) => ({ role: "shot:" + item.id, title: `${index + 1} · ${item.visual}`, content: item.prompt })),
        ] : [])];
}
export type DeskCanvasChange = { role: string; id: string; title: string; before: string; after: string; current: string; conflict: boolean; remove: boolean; add: boolean };
export function deskCanvasDiff(idea: DeskIdea, nodes: CanvasNodeData[]): DeskCanvasChange[] {
    const snapshot = idea.canvasSnapshot; if (!snapshot) return [];
    const sources = deskTextSources(idea), roles = [...new Set([...snapshot.nodes.map(item => item.role), ...sources.map(item => item.role)])];
    return roles.flatMap(role => {
        const old = snapshot.nodes.find(item => item.role === role), source = sources.find(item => item.role === role), node = old && nodes.find(item => item.id === old.id);
        if (old && source && old.title === source.title && old.content === source.content) return [];
        return [{ role, id: old?.id || `desk-text-${idea.id}-${role}`, title: source?.title || old!.title, before: old?.content || "", after: source?.content || "", current: String(node?.metadata?.content || ""), conflict: Boolean(old && (!node || node.type !== "text" || node.title !== old.title || node.metadata?.content !== old.content)), remove: !source, add: !old }];
    });
}
export function deskSnapshot(idea: DeskIdea, projectId: string, nodes: CanvasNodeData[]): DeskCanvasSnapshot {
    return { projectId, createdAt: new Date().toISOString(), sourceUpdatedAt: idea.updatedAt, nodes: deskTextSources(idea).map(source => { const node = nodes.find(item => item.id === `desk-text-${idea.id}-${source.role}`)!; return { id: node.id, ...source }; }) };
}
