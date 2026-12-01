import { create } from "zustand";
import type { AggregatorClient } from "./api/aggregator/client";
import type { ContentMetadata } from "./api/aggregator/types";

type Transfer = { id: string; label: string; bytes: number; total: number; stage: "download" | "verify" | "saving" | "complete" | "stopped" | "error"; message?: string };
const controllers = new Map<string, AbortController>();
export const useStudioTransfers = create<{ items: Record<string, Transfer>; cancel: (id: string) => void; dismiss: (id: string) => void }>((set) => ({
    items: {}, cancel: (id) => controllers.get(id)?.abort(),
    dismiss: (id) => set((state) => { const items = { ...state.items }; delete items[id]; return { items }; }),
}));

export async function receiveStudioContent<T>(client: AggregatorClient, metadata: ContentMetadata, parent: AbortSignal | undefined, save: (blob: Blob) => Promise<T>): Promise<T> {
    const id = `${client.fingerprint}:${metadata.id}`;
    if (controllers.has(id)) throw new Error("这份原件正在取回，请等待原下载完成");
    const controller = new AbortController(); controllers.set(id, controller);
    const abort = () => controller.abort(parent?.reason);
    if (parent?.aborted) abort(); else parent?.addEventListener("abort", abort, { once: true });
    const entry: Transfer = { id, label: metadata.id, bytes: 0, total: metadata.bytes, stage: "download" };
    const publish = (patch: Partial<Transfer>) => { Object.assign(entry, patch); useStudioTransfers.setState((state) => ({ items: { ...state.items, [id]: { ...entry } } })); };
    publish({}); let percent = -1;
    try {
        const blob = await client.download(metadata, controller.signal, (bytes, stage) => {
            const next = Math.floor(bytes / metadata.bytes * 100);
            if (next !== percent || stage !== entry.stage) { percent = next; publish({ bytes, stage }); }
        });
        controller.signal.throwIfAborted(); publish({ stage: "saving" });
        const result = await save(blob); publish({ stage: "complete" }); return result;
    } catch (error) {
        const message = controller.signal.aborted ? "本次取件已停止，原任务和已有原件保留" : error instanceof Error ? error.message : "原件尚未保存，请核对原任务";
        publish({ stage: controller.signal.aborted ? "stopped" : "error", message }); throw error;
    } finally { controllers.delete(id); parent?.removeEventListener("abort", abort); }
}
