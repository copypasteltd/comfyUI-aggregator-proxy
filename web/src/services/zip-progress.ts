import { create } from "zustand";
import { nanoid } from "nanoid";
export type ZipProgress = { id: string; operation: "pack" | "unpack"; stage: "prepare" | "process" | "complete" | "stopped" | "error"; done?: number; total?: number; error?: string };
const controllers = new Map<string, AbortController>();
export const useZipProgress = create<{ items: Record<string, ZipProgress>; stop: (id: string) => void; dismiss: (id: string) => void }>(set => ({ items: {}, stop: id => controllers.get(id)?.abort(), dismiss: id => set(state => { const items = { ...state.items }; if (!controllers.has(id)) delete items[id]; return { items }; }) }));
export function startZipProgress(operation: ZipProgress["operation"], signal?: AbortSignal) {
    const id = nanoid(), controller = new AbortController(); controllers.set(id, controller);
    const abort = () => controller.abort(signal?.reason); if (signal?.aborted) abort(); else signal?.addEventListener("abort", abort, { once: true });
    const publish = (patch: Partial<ZipProgress>) => useZipProgress.setState(state => ({ items: { ...state.items, [id]: { ...(state.items[id] || { id, operation, stage: "prepare" as const }), ...patch, id, operation } } }));
    publish({});
    return { signal: controller.signal, publish, finish: (error?: unknown) => { publish(error ? { stage: controller.signal.aborted ? "stopped" : "error", error: controller.signal.aborted ? "文件处理已停止，已有内容保留" : "文件处理失败，已有内容保留" } : { stage: "complete" }); controllers.delete(id); signal?.removeEventListener("abort", abort); } };
}
