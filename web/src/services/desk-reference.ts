import { nanoid } from "nanoid";
import { newDeskIdea, safeDeskUrl } from "@/lib/desk";
import type { DeskDocument, DeskMetric, DeskPlan, DeskStyle } from "./desk-types";

export type DeskViewOperation = { op: string; id?: string; [name: string]: unknown };
export function applyDeskViewOperations(data: DeskDocument, operations: DeskViewOperation[], defaults: { language: "zh-CN" | "en-US" | "ru-RU"; styleId?: string; focusId?: string; format?: "script" | "article" }, presets: DeskStyle[] = []) {
    for (const operation of operations) {
        const id = String(operation.id || ""), idea = data.ideas.find(item => item.id === id), now = new Date().toISOString();
        if (operation.op === "add_item") {
            const item = newDeskIdea(String(operation.title || ""), defaults.language, String(operation.body || ""));
            item.kind = operation.kind === "quote" ? "quote" : operation.kind === "web" ? "link" : "note";
            item.url = safeDeskUrl(String(operation.url || "")); item.styleId = defaults.styleId || "";
            data.ideas.unshift(item); continue;
        }
        if (["update_item", "delete_item", "set_status", "schedule_item", "update_production"].includes(operation.op) && !idea) throw new Error("原内容已修改，请保留建议并重新核对");
        if (idea && operation.op === "delete_item") { data.ideas = data.ideas.filter(item => item.id !== id); continue; }
        if (idea && operation.op === "update_item") {
            for (const field of ["title", "body", "platform"] as const) if (typeof operation[field] === "string") idea[field] = operation[field];
            if (typeof operation.url === "string") idea.url = safeDeskUrl(operation.url);
            if (Array.isArray(operation.tags) && operation.tags.every(item => typeof item === "string")) idea.tags = [...operation.tags] as string[];
            if (typeof operation.pinned === "boolean") idea.pinned = operation.pinned;
            if (operation.pos && typeof operation.pos === "object") { const pos = operation.pos as { x: number; y: number }; if (![pos.x, pos.y].every(Number.isFinite)) throw new Error("灵感日期或位置无效"); idea.position = { x: pos.x, y: pos.y }; }
            idea.updatedAt = now; continue;
        }
        if (idea && operation.op === "set_status") {
            if (!["idea", "outline", "draft", "ready", "published"].includes(String(operation.status))) throw new Error("灵感记录无法识别，原数据已保留");
            idea.status = operation.status as typeof idea.status; if (idea.status === "published") idea.publishedAt = now; idea.updatedAt = now; continue;
        }
        if (idea && operation.op === "schedule_item") {
            if (operation.scheduledAt === null || operation.scheduledAt === "") { idea.scheduledAt = undefined; if (idea.status === "ready") idea.status = "draft"; }
            else { const date = new Date(String(operation.scheduledAt)); if (!Number.isFinite(date.getTime())) throw new Error("灵感日期或位置无效"); idea.scheduledAt = date.toISOString(); idea.status = "ready"; }
            idea.updatedAt = now; continue;
        }
        if (idea && operation.op === "update_production") {
            const plan: DeskPlan = idea.plan || { title: idea.title, body: idea.body, format: defaults.format || "script", coverText: "", coverPrompt: "", images: [], shots: [] };
            if (typeof operation.title === "string") plan.title = operation.title;
            if (typeof operation.article === "string") plan.body = operation.article;
            idea.plan = plan; idea.updatedAt = now; if (idea.status === "idea") idea.status = "draft"; continue;
        }
        if (operation.op === "set_style") {
            const selected = presets.find(item => item.id === id);
            if (selected && !data.styles.some(item => item.id === id)) data.styles.push(structuredClone(selected));
            const focused = data.ideas.find(item => item.id === defaults.focusId);
            if (focused) { focused.styleId = id; focused.updatedAt = now; }
            continue;
        }
        if (operation.op === "update_style") {
            const previous = data.styles.find(item => item.id === id) || presets.find(item => item.id === id);
            if (!previous) throw new Error("请选择风格");
            for (const field of ["icon", "tone", "sentences", "opening", "structure"]) if (operation[field] !== undefined && typeof operation[field] !== "string") throw new Error("风格结果无法识别");
            for (const field of ["words", "avoid"]) if (operation[field] !== undefined && (!Array.isArray(operation[field]) || !(operation[field] as unknown[]).every(value => typeof value === "string"))) throw new Error("风格结果无法识别");
            const presentation = { ...previous.presentation, ...Object.fromEntries(["icon", "tone", "sentences", "opening", "structure", "words", "avoid"].filter(key => Object.hasOwn(operation, key)).map(key => [key, operation[key]])) };
            const next: DeskStyle = { ...previous, id: previous.builtin ? nanoid() : previous.id, builtin: false, name: String(operation.name || previous.name), summary: String(operation.summary ?? previous.summary), presentation };
            next.instruction = [next.summary, presentation.tone, presentation.sentences, presentation.opening, presentation.structure, ...(presentation.words || []), ...(presentation.avoid || []).map(value => "Avoid: " + value)].filter(Boolean).join("\n");
            data.styles = [...data.styles.filter(item => item.id !== next.id), next]; continue;
        }
        if (operation.op === "delete_style") { data.styles = data.styles.filter(item => item.id !== id); continue; }
        if (operation.op === "update_skill") { const rule = data.rules.find(item => item.id === id); if (!rule) throw new Error("原内容已修改，请保留建议并重新核对"); rule.enabled = operation.status === "active"; continue; }
        if (operation.op === "delete_skill") { data.rules = data.rules.filter(item => item.id !== id); continue; }
        if (operation.op === "add_metric") {
            const ideaId = String(operation.itemId || ""), platform = String(operation.platform || ""), date = String(operation.date).slice(0, 10);
            if (!data.ideas.some(item => item.id === ideaId)) throw new Error("请选择内容");
            const metric: DeskMetric = { id: JSON.stringify([ideaId, platform, date]), ideaId, platform, date, basis: operation.basis === "cumulative" || operation.basis === "unknown" ? operation.basis : "daily", views: Number(operation.views ?? 0), likes: Number(operation.likes ?? 0), comments: Number(operation.comments ?? 0), shares: Number(operation.shares ?? 0), saves: Number(operation.saves ?? 0) };
            data.metrics = [...data.metrics.filter(item => item.id !== metric.id), metric]; continue;
        }
        throw new Error("此操作请在现有编辑入口完成");
    }
    return data;
}
