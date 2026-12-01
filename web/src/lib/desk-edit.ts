import { safeDeskUrl } from "./desk";
import type { DeskDocument, DeskPlan } from "@/services/desk-types";

export type TextDraft = { version: 1; scope: string; field: string; owner: string; base: string; text: string; updatedAt: string };
export function textDraftConflict(base: string, saved: string, draft: string) { return saved !== base && saved !== draft; }
export function editDeskText(data: DeskDocument, scope: string, field: string, base: string, text: string): DeskDocument {
    let target: Record<string, unknown> | undefined, key = field;
    if (scope === "home") target = data.home;
    else if (scope.startsWith("style:")) target = data.styles.find(item => item.id === scope.slice(6));
    else if (scope.startsWith("rule:")) target = data.rules.find(item => item.id === scope.slice(5));
    else if (scope.startsWith("idea:")) {
        const idea = data.ideas.find(item => item.id === scope.slice(5));
        if (!idea) throw new Error("原内容已修改，请保留建议并重新核对");
        target = idea as unknown as Record<string, unknown>;
        if (field.startsWith("plan.")) {
            const plan: DeskPlan = idea.plan || { title: idea.title, body: idea.body, format: "script", coverText: "", coverPrompt: "", images: [], shots: [] };
            key = field.slice(5); target = plan as unknown as Record<string, unknown>;
            if (key.startsWith("images:") || key.startsWith("shots:")) {
                const [kind, id, name] = key.split(":");
                target = (kind === "images" ? plan.images : plan.shots).find(item => item.id === id) as unknown as Record<string, unknown> | undefined; key = name;
            }
            if (!target) throw new Error("原内容已修改，请保留建议并重新核对");
            idea.plan = plan; if (idea.status === "idea") idea.status = "draft";
        }
        if (field === "tags") {
            if (textDraftConflict(base, idea.tags.join(", "), text)) throw new Error("该字段已在另一处修改，两个版本均已保留");
            idea.tags = [...new Set(text.split(/[,，]/).map(value => value.trim()).filter(Boolean))]; idea.updatedAt = new Date().toISOString(); return data;
        }
        idea.updatedAt = new Date().toISOString();
    }
    if (!target || typeof target[key] !== "string") throw new Error("原内容已修改，请保留建议并重新核对");
    if (textDraftConflict(base, target[key] as string, text)) throw new Error("该字段已在另一处修改，两个版本均已保留");
    target[key] = key === "url" ? safeDeskUrl(text) : text;
    return data;
}
