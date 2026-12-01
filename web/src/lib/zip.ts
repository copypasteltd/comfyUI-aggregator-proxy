import { startZipProgress } from "@/services/zip-progress";

type ZipFile = {
    name: string;
    data: BlobPart;
};

type Options = { signal?: AbortSignal };
async function operate<T>(operation: "pack" | "unpack", request: unknown, fallback: (signal: AbortSignal, progress: ReturnType<typeof startZipProgress>) => Promise<T>, options: Options): Promise<T> {
    const progress = startZipProgress(operation, options.signal); let worker: Worker | undefined;
    try {
        progress.signal.throwIfAborted();
        if (typeof Worker === "undefined") { const value = await fallback(progress.signal, progress); progress.finish(); return value; }
        worker = new Worker(new URL("./zip.worker.ts", import.meta.url), { type: "module" });
        const owned = worker;
        const value = await new Promise<T>((resolve, reject) => {
            const abort = () => reject(progress.signal.reason || new DOMException("Stopped", "AbortError"));
            progress.signal.addEventListener("abort", abort, { once: true });
            owned.onerror = () => { progress.signal.removeEventListener("abort", abort); reject(new Error("文件处理失败，已有内容保留")); };
            owned.onmessage = event => {
                if (event.data.error) { progress.signal.removeEventListener("abort", abort); reject(new Error(event.data.error)); }
                else if (Object.hasOwn(event.data, "result")) { progress.signal.removeEventListener("abort", abort); resolve(event.data.result); }
                else progress.publish(event.data);
            };
            owned.postMessage(request);
        });
        progress.signal.throwIfAborted(); progress.finish(); return value;
    } catch (error) { progress.finish(error); throw error; }
    finally { worker?.terminate(); }
}
export async function createZip(files: ZipFile[], options: Options = {}) {
    if (new Set(files.map(file => file.name)).size !== files.length) throw new Error("压缩包文件名重复，尚未打包");
    const originals = files.map(file => ({ name: file.name, data: new Blob([file.data]) }));
    return operate<Blob>("pack", { operation: "pack", files: originals }, async (signal, progress) => {
        const entries: Record<string, Uint8Array> = Object.create(null);
        for (const [index, file] of originals.entries()) { signal.throwIfAborted(); entries[file.name] = new Uint8Array(await file.data.arrayBuffer()); progress.publish({ done: index + 1, total: files.length }); }
        const { zipSync } = await import("fflate");
        signal.throwIfAborted(); return new Blob([zipSync(entries, { level: 0 }) as Uint8Array<ArrayBuffer>], { type: "application/zip" });
    }, options);
}
export async function readZip(file: Blob, options: Options = {}) {
    const entries = await operate<[string, Blob][]>("unpack", { operation: "unpack", file }, async signal => {
        const buffer = await file.arrayBuffer(); signal.throwIfAborted();
        const { unzipSync } = await import("fflate"); signal.throwIfAborted();
        return Object.entries(unzipSync(new Uint8Array(buffer))).map(([name, data]) => [name, new Blob([data as Uint8Array<ArrayBuffer>])]);
    }, options);
    return new Map(entries);
}
