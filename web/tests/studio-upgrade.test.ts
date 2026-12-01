import test from "node:test";
import assert from "node:assert/strict";
import { pageItems, safeFilename, searchIncludes, taskDescription } from "../src/lib/studio-library";
import { AggregatorClient, blobHash } from "../src/services/api/aggregator/client";
import type { ContentMetadata } from "../src/services/api/aggregator/types";
import { receiveStudioContent, useStudioTransfers } from "../src/services/studio-transfer";

test("audio without prompt describes its actual named texts rather than a 3D workflow", () => {
    assert.equal(taskDescription(JSON.stringify({ task_type: "text_to_audio", input: { texts: { style: "温暖的配乐", abc: "", lyrics: "晨光" } } })), "style：温暖的配乐 · lyrics：晨光");
    assert.match(taskDescription('{"task_type":"text_to_audio","input":{}}'), /音频/);
    assert.match(taskDescription("malformed"), /原请求需要核对/);
});

test("large local lists paginate without dropping the last page after a filter shrinks", () => {
    const records = Array.from({ length: 1000 }, (_, index) => ({ id: index }));
    assert.deepEqual(pageItems(records, 84).map((item) => item.id), [996, 997, 998, 999]);
    assert.deepEqual(pageItems(records.slice(0, 2), 84), records.slice(0, 2));
    assert.equal(records.length, 1000);
    assert(searchIncludes("  ABC ", "模型 abc"));
    assert.equal(safeFilename("a/b:c?d"), "a_b_c_d");
});

test("download progress retains streaming length and digest rejection", async () => {
    const blob = new Blob(["original bytes"], { type: "audio/wav" });
    const metadata: ContentMetadata = { id: "content_" + "a".repeat(32), bytes: blob.size, sha256: await blobHash(blob), media_type: blob.type, expires_at: 9999999999, metadata: {} };
    const client = new AggregatorClient("https://fixture.invalid", "synthetic-key", async (_url, options) => {
        assert.equal(options?.credentials, "omit");
        return new Response(blob, { headers: { "Content-Type": blob.type, "Content-Length": String(blob.size) } });
    });
    const progress: unknown[] = [];
    assert.equal(await (await client.download(metadata, undefined, (bytes, stage) => progress.push([bytes, stage]))).text(), "original bytes");
    assert.deepEqual(progress[0], [0, "download"]); assert.deepEqual(progress.at(-1), [blob.size, "verify"]);
    await assert.rejects(client.download({ ...metadata, sha256: "0".repeat(64) }), /校验失败/);
});

test("stopping a local transfer aborts bytes before saving and never cancels a remote job", async () => {
    const metadata = { id: "content_" + "b".repeat(32), bytes: 10 } as ContentMetadata;
    let saved = 0, cancelled = 0;
    const client = { fingerprint: "synthetic", origin: "https://fixture.invalid", cancel: () => cancelled++, download: async (_metadata: ContentMetadata, signal: AbortSignal) => { await new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true })); return new Blob(); } } as unknown as AggregatorClient;
    const promise = receiveStudioContent(client, metadata, undefined, async () => { saved++; });
    useStudioTransfers.getState().cancel("synthetic:" + metadata.id);
    await assert.rejects(promise);
    assert.equal(saved, 0); assert.equal(cancelled, 0);
    assert.equal(useStudioTransfers.getState().items["synthetic:" + metadata.id].stage, "stopped");
    useStudioTransfers.getState().dismiss("synthetic:" + metadata.id);
});

test("a verified transfer is complete only after the original has committed", async () => {
    const metadata = { id: "content_" + "c".repeat(32), bytes: 4 } as ContentMetadata;
    const client = { fingerprint: "synthetic", download: async () => new Blob(["data"]) } as unknown as AggregatorClient;
    await receiveStudioContent(client, metadata, undefined, async (blob) => { assert.equal(await blob.text(), "data"); assert.equal(useStudioTransfers.getState().items["synthetic:" + metadata.id].stage, "saving"); });
    assert.equal(useStudioTransfers.getState().items["synthetic:" + metadata.id].stage, "complete");
    useStudioTransfers.getState().dismiss("synthetic:" + metadata.id);
});
