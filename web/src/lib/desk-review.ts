import type { DeskPlan } from "@/services/desk-types";

export type PlanReviewRow = { key: string; label: string; before: string; after: string; changed: boolean };
export function deskPlanReview(before: DeskPlan | undefined, after: DeskPlan): PlanReviewRow[] {
    const rows: PlanReviewRow[] = [];
    const add = (key: string, label: string, old: unknown, next: unknown) => { const left = old === undefined ? "" : String(old), right = next === undefined ? "" : String(next); rows.push({ key, label, before: left, after: right, changed: left !== right }); };
    for (const [field, label] of Object.entries({ title: "正文标题", format: "正文类型", body: "正文", coverText: "封面文字", coverPrompt: "封面描述" })) add(field, label, before?.[field as keyof DeskPlan], after[field as keyof DeskPlan]);
    for (const kind of ["images", "shots"] as const) {
        const previous = before?.[kind] || [], next = after[kind], ids = [...new Set([...previous.map(row => row.id), ...next.map(row => row.id)])];
        for (const [index, id] of ids.entries()) {
            const old = previous.find(row => row.id === id), value = next.find(row => row.id === id);
            add(`${kind}:${id}:presence`, `${kind === "images" ? "配图" : "分镜"} ${index + 1}`, old ? "原有" : "", value ? "保留或新增" : "");
            const fields: Record<string, string> = kind === "images" ? { caption: "配图说明", prompt: "配图描述" } : { visual: "画面", voice: "旁白", prompt: "分镜描述", seconds: "时长（秒）" };
            for (const [field, label] of Object.entries(fields)) add(`${kind}:${id}:${field}`, label, (old as unknown as Record<string, unknown>)?.[field], (value as unknown as Record<string, unknown>)?.[field]);
        }
    }
    return rows;
}
