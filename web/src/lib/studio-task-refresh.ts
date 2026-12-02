import { mergeTaskChanges, taskChangeAffects, type TaskChange } from "@/services/studio-task-events";

// Serialize reads so an older completion cannot replace a newer list. Intent
// events read only their affected IDs; upload/result events need no task scan.
export function taskListRefresh<T extends { id: string; createdAt: number }>(read: (ids?: string[]) => Promise<T[]>, publish: (rows: T[]) => void, failed: (error: unknown) => void) {
    let rows = new Map<string, T>(), ordered: T[] = [], pending: TaskChange | undefined, running: Promise<void> | undefined, closed = false;
    const compare = (a: T, b: T) => b.createdAt - a.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const request = (change: TaskChange = { version: 1, full: true }): Promise<void> => {
        if (closed || !taskChangeAffects(change, "intents")) return running || Promise.resolve();
        pending = pending ? mergeTaskChanges(pending, change) : change;
        if (!running) running = Promise.resolve().then(async () => { try {
            while (!closed && pending) {
                const change = pending; pending = undefined;
                try {
                    const found = await read(change.full ? undefined : [...new Set(change.intents || [])]);
                    if (closed) return;
                    if (change.full) { rows = new Map(found.map(row => [row.id, row])); ordered = [...rows.values()].sort(compare); }
                    else {
                        const updates = new Map(found.map(row => [row.id, row])), changed = new Set([...(change.intents || []), ...updates.keys()]);
                        for (const id of changed) rows.delete(id);
                        ordered = ordered.filter(row => !changed.has(row.id));
                        for (const row of updates.values()) {
                            rows.set(row.id, row); let left = 0, right = ordered.length;
                            while (left < right) { const middle = (left + right) >>> 1; if (compare(ordered[middle], row) <= 0) left = middle + 1; else right = middle; }
                            ordered.splice(left, 0, row);
                        }
                    }
                    publish([...ordered]);
                } catch (error) { if (!closed) failed(error); }
            }
        } finally { running = undefined; } });
        return running;
    };
    return { request, close: () => { closed = true; pending = undefined; rows.clear(); ordered = []; } };
}
