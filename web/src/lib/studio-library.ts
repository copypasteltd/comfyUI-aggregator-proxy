import type { Intent } from "@/services/aggregator-journal";
import { taskLabels } from "@/services/api/aggregator/capabilities";
import type { JobRequest } from "@/services/api/aggregator/types";

export const libraryPageSize = 12;
function requestDescription(request: JobRequest): string {
    if (typeof request.input?.prompt === "string" && request.input.prompt.trim()) return request.input.prompt;
    const texts = request.input?.texts;
    if (texts && typeof texts === "object") {
        const summary = Object.entries(texts).filter(([, value]) => typeof value === "string" && value.trim()).map(([name, value]) => `${name}：${value}`).join(" · ");
        if (summary) return summary;
    }
    return `${taskLabels[request.task_type] || "生成任务"} · 使用已选择的参考素材`;
}
const taskViews = new WeakMap<Intent, { body: string; model: string; description: string; request?: JobRequest }>();
export function taskView(intent: Intent) {
    const cached = taskViews.get(intent); if (cached?.body === intent.body) return cached;
    let value;
    try { const request = JSON.parse(intent.body) as JobRequest; value = { body: intent.body, model: request.model || "未知模型", description: requestDescription(request), request }; }
    catch { value = { body: intent.body, model: "原请求待核对", description: "原请求需要核对，请保留任务编号" }; }
    taskViews.set(intent, value); return value;
}
export function taskDescription(body: string): string {
    try { return requestDescription(JSON.parse(body)); } catch { return "原请求需要核对，请保留任务编号"; }
}

export function taskModel(intent: Intent): string {
    return taskView(intent).model;
}

export function searchIncludes(query: string, ...values: unknown[]): boolean {
    return values.join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
}

export function pageItems<T>(values: T[], page: number): T[] {
    const current = Math.min(Math.max(1, page), Math.max(1, Math.ceil(values.length / libraryPageSize)));
    return values.slice((current - 1) * libraryPageSize, current * libraryPageSize);
}

export function safeFilename(value: string): string {
    return value.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim() || "作品";
}
