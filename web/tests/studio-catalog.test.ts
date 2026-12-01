import test from "node:test";
import assert from "node:assert/strict";
import fixture from "./fixtures/catalog-154.json";
import { catalogChanges, matchesModel, modelComparison, presetIndexFor, samePublishedModel } from "../src/lib/studio-catalog";
import { connectionDiagnostic, connectionReport } from "../src/lib/studio-diagnostics";
import { AggregatorClient, blobHash, GatewayError } from "../src/services/api/aggregator/client";
import { joinCatalog } from "../src/services/api/aggregator/capabilities";
import type { Catalog, CatalogModel, ContentMetadata } from "../src/services/api/aggregator/types";
import { modelPreferenceKey, validLibraryData } from "../src/stores/use-studio-library-store";

const catalog = { models: fixture.capabilities.map((model) => ({ ...model, usage: fixture.models.find((item) => item.id === model.id)!.usage })), policy: { scopes: fixture.scopes, limits: {} }, releaseGuard: true, submissionLookup: true } as unknown as Catalog;
const filters = { type: "all", kind: "all", tag: "all", preset: "all", input: "all" };

test("published catalog filters combine exact specification, tag and declared input requirements", () => {
    const model = catalog.models.find((item) => item.usage.text_slots?.some((slot) => slot.required))!;
    assert(matchesModel(model, { ...filters, type: model.task_type, tag: model.usage.tags[0], preset: JSON.stringify(model.usage.presets[0]), input: "texts" }));
    assert(!matchesModel(model, { ...filters, type: "image_to_3d" }));
    assert(!matchesModel(model, { ...filters, tag: "not-a-published-tag" }));
    assert(!matchesModel(model, { ...filters, preset: JSON.stringify({ size: "not-a-preset" }) }));
    assert(!matchesModel(model, { ...filters, input: "context" }));
});

test("an optional media slot does not incorrectly require a reference", () => {
    const model = structuredClone(catalog.models.find((item) => item.usage.input_slots?.some((slot) => slot.kind === "audio"))!);
    for (const slot of model.usage.input_slots!) slot.required = false;
    assert(matchesModel(model, { ...filters, kind: "none" }));
    assert(matchesModel(model, { ...filters, kind: "audio" }));
    assert(!matchesModel(model, { ...filters, input: "media" }));
});

test("model comparison uses current permissions, roles and output contracts", () => {
    const models = [catalog.models.find((item) => item.task_type === "text_to_image")!, catalog.models.find((item) => item.usage.input_slots?.length)!];
    const rows = modelComparison(models, { ...catalog.policy, spec_limits: { allowed_qualities: [] } });
    assert(rows.every((row) => row.values.length === 2));
    assert(rows.find((row) => row.label === "授权规格")!.values.every((value) => value === "当前 Key 无可用规格"));
    assert(rows.find((row) => row.label === "参考角色")!.values[1].includes(models[1].usage.input_slots![0].label));
    assert(rows.find((row) => row.label === "发布")!.values[0].includes(models[0].release.digest));
});

test("catalog changes identify additions, removals, releases and permissions without changing snapshots", () => {
    const old = { ...catalog, models: catalog.models.slice(0, 2) }, next = structuredClone(old);
    next.models.shift(); next.models[0].release.version++;
    next.models.push(catalog.models[2]); next.policy.scopes = [];
    const before = JSON.stringify(old), delta = catalogChanges(old, next)!;
    assert.deepEqual(delta.added, [catalog.models[2].id]); assert.deepEqual(delta.removed, [old.models[0].id]);
    assert.deepEqual(delta.updated, [old.models[1].id]); assert(delta.policyChanged);
    assert.equal(JSON.stringify(old), before);
    assert.equal(catalogChanges(old, structuredClone(old)), null);
});

test("presets keep their full value across reordering and a removed preset remains unselected", () => {
    const model = structuredClone(catalog.models.find((item) => item.usage.presets.length > 1)!);
    const selected = structuredClone(model.usage.presets[0]);
    model.usage.presets.reverse(); assert.deepEqual(model.usage.presets[presetIndexFor(model, selected)], selected);
    model.usage.presets = model.usage.presets.filter((preset) => JSON.stringify(preset) !== JSON.stringify(selected));
    assert.equal(presetIndexFor(model, selected), -1);
    assert(samePublishedModel(catalog.models[0], structuredClone(catalog.models[0])));
    const changed = structuredClone(catalog.models[0]); changed.release.digest = "f".repeat(64);
    assert(!samePublishedModel(catalog.models[0], changed));
});

test("mixed model/capability snapshots cannot become an available model", async () => {
    const model = fixture.models[0], capability = structuredClone(fixture.capabilities[0]);
    capability.presets = [{ quality: "unpublished" } as never];
    const result = await joinCatalog([model] as never, [capability] as never, fixture.scopes);
    assert.match(result[0].unavailable_reason || "", /发布说明不一致/);
});

test("diagnostics preserve fixed failure metadata but exclude raw errors and private payloads", () => {
    const error = new GatewayError("private prompt and secret", 403, "key_scope_denied", undefined, "req_diagnostic", "/v1/access-policy");
    const diagnostic = connectionDiagnostic(error);
    assert.equal(diagnostic.stage, "permission"); assert.equal(diagnostic.path, "/v1/access-policy");
    const report = connectionReport({ catalog: null, diagnostic }, { protocol: "https:", userAgent: "synthetic-browser", online: true });
    assert(!JSON.stringify(report).includes("private prompt")); assert(!JSON.stringify(report).includes("secret"));
    assert.equal(report.diagnostic?.requestId, "req_diagnostic");
    assert.equal(connectionDiagnostic(new TypeError("private network details")).stage, "connection");
});

test("library display metadata rejects corrupt values while identity keys stay distinct", () => {
    const valid = { version: 1, favorites: {}, recent: {}, assetNames: {}, projects: {} };
    assert(validLibraryData(valid));
    assert(!validLibraryData({ ...valid, assetNames: { example: { text: "wrong shape" } } }));
    assert(!validLibraryData({ ...valid, recent: { example: NaN } }));
    assert(!validLibraryData({ ...valid, version: 2 }));
    assert.notEqual(modelPreferenceKey({ origin: "https://a.invalid", fingerprint: "key-a" }, "model"), modelPreferenceKey({ origin: "https://a.invalid", fingerprint: "key-b" }, "model"));
});

test("local hash cancellation stops a real multi-chunk reader", async () => {
    const controller = new AbortController(); let cancelled = false, read = 0;
    const blob = { stream: () => new ReadableStream({ pull(stream) { read++; stream.enqueue(new Uint8Array(64)); }, cancel() { cancelled = true; } }) } as Blob;
    await assert.rejects(blobHash(blob, { signal: controller.signal, onProgress: (bytes) => { if (bytes) controller.abort(); } }));
    assert(cancelled); assert(read < 10);
});

test("download cancellation cancels its stream before integrity completion", async () => {
    const controller = new AbortController(); let cancelled = false;
    const stream = new ReadableStream({ pull(value) { value.enqueue(new Uint8Array(64)); }, cancel() { cancelled = true; } });
    const client = new AggregatorClient("https://fixture.invalid", "synthetic-key", async () => new Response(stream, { headers: { "Content-Type": "audio/wav" } }));
    const meta = { id: "content_" + "e".repeat(32), bytes: 1024, sha256: "0".repeat(64), media_type: "audio/wav" } as ContentMetadata;
    await assert.rejects(client.download(meta, controller.signal, (bytes) => { if (bytes) controller.abort(); }));
    assert(cancelled);
});
