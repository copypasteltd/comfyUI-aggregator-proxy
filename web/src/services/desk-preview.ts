import { createImageThumbnail, getThumbnailDimensions } from "@/lib/image-thumbnail";
import type { DeskFile } from "./desk-types";

// Only live views retain a derived preview. A last release revokes its URL.
const previews = new Map<string, { users: number; url: Promise<string>; value?: string; controller: AbortController }>();
function videoPoster(blob: Blob, signal: AbortSignal, maxEdge: number): Promise<Blob | undefined> {
    return new Promise(resolve => {
        const video = document.createElement("video"), url = URL.createObjectURL(blob);
        video.muted = true; video.playsInline = true; video.preload = "auto";
        let finished = false;
        const done = (value?: Blob) => { if (finished) return; finished = true; signal.removeEventListener("abort", abort); video.onloadeddata = video.onerror = null; video.pause(); video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); resolve(value); };
        const abort = () => done();
        video.onerror = () => done();
        video.onloadeddata = () => {
            if (signal.aborted || !video.videoWidth || !video.videoHeight) { done(); return; }
            const size = getThumbnailDimensions(video.videoWidth, video.videoHeight, maxEdge), canvas = document.createElement("canvas"); canvas.width = size.width; canvas.height = size.height;
            try { const context = canvas.getContext("2d"); if (!context) { done(); return; } context.drawImage(video, 0, 0, size.width, size.height); canvas.toBlob(value => done(value || undefined), "image/webp", 0.86); }
            catch { done(); }
        };
        signal.addEventListener("abort", abort, { once: true });
        if (signal.aborted) done(); else { video.src = url; video.load(); }
    });
}
export function acquireDeskPreview(file: DeskFile, maxEdge = 768) {
    const key = file.sha256 + ":" + file.mime + ":" + maxEdge;
    let entry = previews.get(key);
    if (!entry) {
        entry = { users: 0, url: Promise.resolve(""), controller: new AbortController() }; const created = entry;
        entry.url = (async () => {
            if (!file.mime.startsWith("image/") && !file.mime.startsWith("video/")) return "";
            const thumbnail = await (file.mime.startsWith("video/") ? videoPoster(file.blob, created.controller.signal, maxEdge) : createImageThumbnail(file.blob, maxEdge)).catch(() => undefined);
            if (!created.users) return "";
            if (!thumbnail && file.mime.startsWith("video/")) return "";
            const value = URL.createObjectURL(thumbnail || file.blob); created.value = value; return value;
        })(); previews.set(key, entry);
    }
    entry.users++; const selected = entry; let released = false;
    return { url: entry.url, release: () => { if (released) return; released = true; if (--selected.users === 0) { selected.controller.abort(); if (selected.value) URL.revokeObjectURL(selected.value); previews.delete(key); } } };
}
