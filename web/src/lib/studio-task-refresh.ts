import { mergeTaskChanges, taskChangeAffects, type TaskChange } from "@/services/studio-task-events";

// Serialize reads so an older completion cannot replace a newer list. Intent
// events read only their affected IDs; upload/result events need no task scan.
export function taskListRefresh<T extends { id: string; createdAt: number }>(read: (ids?: string[]) => Promise<T[]>, publish: (rows: T[]) => void, failed: (error: unknown) => void) {
    let rows = new Map<string, T>(), pending: TaskChange | undefined, running: Promise<void> | undefined, closed = false;
    const request = (change: TaskChange = { version: 1, full: true }): Promise<void> => {
        if (closed || !taskChangeAffects(change, "intents")) return running || Promise.resolve();
        pending = pending ? mergeTaskChanges(pending, change) : change;
        if (!running) running = (async () => {
            while (!closed && pending) {
                const change = pending; pending = undefined;
                try {
                    const found = await read(change.full ? undefined : [...new Set(change.intents || [])]);
                    if (closed) return;
                    if (change.full) rows = new Map(); else for (const id of change.intents || []) rows.delete(id);
                    for (const row of found) rows.set(row.id, row);
                    publish([...rows.values()].sort((a, b) => b.createdAt - a.createdAt));
                } catch (error) { if (!closed) failed(error); }
            }
        })().finally(() => { running = undefined; });
        return running;
    };
    return { request, close: () => { closed = true; pending = undefined; rows.clear(); } };
}
