import test from "node:test";
import assert from "node:assert/strict";

import { createImageThumbnail, pickImageSource } from "../src/lib/image-thumbnail";

const base = {
    previewUrl: "data:image/webp;base64,preview",
    originalUrl: "data:image/png;base64,original",
    naturalWidth: 4000,
    naturalHeight: 3000,
    renderedWidth: 420,
    renderedHeight: 315,
};

test("uses the preview while it has enough pixels for the rendered size", () => {
    assert.equal(pickImageSource({ ...base, scale: 1, devicePixelRatio: 1 }), base.previewUrl);
});

test("falls back to the original once the rendered size outgrows the preview", () => {
    assert.equal(pickImageSource({ ...base, scale: 3, devicePixelRatio: 2 }), base.originalUrl);
});

test("uses the original when no preview exists", () => {
    assert.equal(pickImageSource({ ...base, previewUrl: undefined, scale: 1, devicePixelRatio: 1 }), base.originalUrl);
});

test("thumbnail decoding releases its owned bitmap even when drawing fails", async () => {
    const previous = { document: globalThis.document, bitmap: globalThis.createImageBitmap }; let closed = 0;
    globalThis.createImageBitmap = (async () => ({ width: 2000, height: 1000, close: () => closed++ })) as typeof createImageBitmap;
    globalThis.document = { createElement: () => ({ getContext: () => ({ drawImage: () => { throw new Error("synthetic decode failure"); } }) }) } as unknown as Document;
    try { await assert.rejects(createImageThumbnail(new Blob(["synthetic"])), /synthetic decode failure/); assert.equal(closed, 1); }
    finally { if (previous.document === undefined) delete (globalThis as unknown as Record<string, unknown>).document; else globalThis.document = previous.document; globalThis.createImageBitmap = previous.bitmap; }
});
