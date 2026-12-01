export type TaskChange = { version: 1; full?: true; intents?: string[]; uploads?: string[]; results?: string[]; revisions?: Record<string, number> };
export function taskChange(value: unknown): TaskChange {
    if (!value || typeof value !== "object" || (value as TaskChange).version !== 1) return { version: 1, full: true };
    const input = value as TaskChange;
    if (input.full || ["intents", "uploads", "results"].some(key => (input as Record<string, unknown>)[key] !== undefined && (!Array.isArray((input as Record<string, unknown>)[key]) || ((input as Record<string, unknown>)[key] as unknown[]).some(item => typeof item !== "string")))) return { version: 1, full: true };
    if (input.revisions !== undefined && (!input.revisions || typeof input.revisions !== "object" || Array.isArray(input.revisions) || Object.values(input.revisions).some(value => !Number.isSafeInteger(value) || value < 0))) return { version: 1, full: true };
    if (!input.intents && !input.uploads && !input.results) return { version: 1, full: true };
    return input;
}
export function mergeTaskChanges(left: TaskChange, right: TaskChange): TaskChange {
    if (left.full || right.full) return { version: 1, full: true };
    const result: TaskChange = { version: 1, revisions: { ...left.revisions } };
    for (const key of ["intents", "uploads", "results"] as const) if (left[key] || right[key]) result[key] = [...new Set([...left[key] || [], ...right[key] || []])];
    for (const [id, revision] of Object.entries(right.revisions || {})) if (Number.isSafeInteger(revision)) result.revisions![id] = Math.max(result.revisions![id] || 0, revision);
    return result;
}
export function taskChangeAffects(change: TaskChange | undefined, kind: "intents" | "uploads" | "results", ids?: string[]) { return !change || change.full || Boolean(change[kind]?.some(id => !ids || ids.includes(id))); }
