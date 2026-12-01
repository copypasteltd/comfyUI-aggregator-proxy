import { create } from "zustand";
import type { AggregatorClient } from "./api/aggregator/client";
import type { ContentMetadata } from "./api/aggregator/types";
import type { InputUpload } from "./aggregator-journal";

export type Transfer = { id: string; label: string; fingerprint: string; direction: "upload" | "download"; bytes?: number; total: number; stage: "preparing" | "upload" | "confirm" | "download" | "verify" | "saving" | "complete" | "stopped" | "error"; message?: string };
type Publish = (patch: Partial<Transfer>) => void;
const controllers = new Map<string, { fingerprint: string; controller: AbortController }>();
export const useStudioTransfers = create<{ items: Record<string, Transfer>; cancel: (id: string) => void; dismiss: (id: string) => void }>((set) => ({
    items: {}, cancel: (id) => controllers.get(id)?.controller.abort(),
    dismiss: (id) => set((state) => { const items = { ...state.items }; delete items[id]; return { items }; }),
}));
export function cancelIdentityTransfers(fingerprint: string) {
    for (const item of controllers.values()) if (item.fingerprint === fingerprint) item.controller.abort();
}

async function tracked<T>(entry: Transfer, parent: AbortSignal | undefined, run: (signal: AbortSignal, publish: Publish) => Promise<T>): Promise<T> {
    if (controllers.has(entry.id)) throw new Error("这份素材正在处理，请等待原操作完成");
    const controller = new AbortController(); controllers.set(entry.id, { fingerprint: entry.fingerprint, controller });
    const abort = () => controller.abort(parent?.reason);
    if (parent?.aborted) abort(); else parent?.addEventListener("abort", abort, { once: true });
    let percent = -1, previousStage: Transfer["stage"] | undefined;
    const publish: Publish = (patch) => {
        Object.assign(entry, patch);
        const next = entry.bytes === undefined ? -1 : Math.floor(entry.bytes / entry.total * 100);
        if (previousStage === entry.stage && percent === next && !patch.message) return;
        previousStage = entry.stage; percent = next;
        useStudioTransfers.setState((state) => ({ items: { ...state.items, [entry.id]: { ...entry } } }));
    };
    publish({});
    try { controller.signal.throwIfAborted(); const result = await run(controller.signal, publish); publish({ stage: "complete", bytes: entry.total }); return result; }
    catch (error) {
        const message = controller.signal.aborted ? entry.direction === "upload" ? "本次上传已停止。服务可能已收到原文件；原件和原幂等键保留，再次明确提交会使用原键。" : "本次取件已停止，原任务和已有原件保留" : error instanceof Error ? error.message : "素材操作尚未完成";
        publish({ stage: controller.signal.aborted ? "stopped" : "error", message }); throw error;
    } finally { controllers.delete(entry.id); parent?.removeEventListener("abort", abort); }
}

export function trackStudioUpload<T>(client: AggregatorClient, record: InputUpload, signal: AbortSignal | undefined, run: (signal: AbortSignal, publish: Publish) => Promise<T>): Promise<T> {
    return tracked({ id: `upload:${client.fingerprint}:${record.id}`, label: record.name, fingerprint: client.fingerprint, direction: "upload", bytes: 0, total: record.blob.size, stage: "preparing" }, signal, run);
}

export function receiveStudioContent<T>(client: AggregatorClient, metadata: ContentMetadata, parent: AbortSignal | undefined, save: (blob: Blob) => Promise<T>): Promise<T> {
    return tracked({ id: `${client.fingerprint}:${metadata.id}`, label: metadata.id, fingerprint: client.fingerprint, direction: "download", bytes: 0, total: metadata.bytes, stage: "download" }, parent, async (signal, publish) => {
        const blob = await client.download(metadata, signal, (bytes, stage) => publish({ bytes, stage }));
        signal.throwIfAborted(); publish({ stage: "saving" });
        return save(blob);
    });
}
