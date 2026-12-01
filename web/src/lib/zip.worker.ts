import { unzipSync, zipSync } from "fflate";

// Blobs share immutable backing data. ArrayBuffer preparation and ZIP work live
// off the UI thread; terminating this owned worker is the cancellation boundary.
self.onmessage = async (event: MessageEvent<{ operation: "pack" | "unpack"; files?: { name: string; data: Blob }[]; file?: Blob }>) => {
    try {
        const request = event.data;
        if (request.operation === "pack") {
            const entries: Record<string, Uint8Array> = Object.create(null), files = request.files!;
            for (const [index, file] of files.entries()) { entries[file.name] = new Uint8Array(await file.data.arrayBuffer()); self.postMessage({ stage: "prepare", done: index + 1, total: files.length }); }
            self.postMessage({ stage: "process" });
            const bytes = zipSync(entries, { level: 0 });
            self.postMessage({ result: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/zip" }) });
        } else {
            self.postMessage({ stage: "process" });
            const entries = unzipSync(new Uint8Array(await request.file!.arrayBuffer()));
            self.postMessage({ result: Object.entries(entries).map(([name, bytes]) => [name, new Blob([bytes as Uint8Array<ArrayBuffer>])]) });
        }
    } catch { self.postMessage({ error: "文件处理失败，已有内容保留" }); }
};
