import test from "node:test";
import assert from "node:assert/strict";
import fixture from "./fixtures/catalog-154.json";
import { joinCatalog, validateJob } from "../src/services/api/aggregator/capabilities";
import { buildComposerRequest } from "../src/services/api/aggregator/composer";
import { resolveExample, studioExamples, workflowExamples } from "../src/lib/studio-examples";
import { matchesModel } from "../src/lib/studio-catalog";
import { beginSettingsSave, finishSettingsSave, mediaSaveStillSelected, selectMediaDraft, updateSettingsDraft, useStudioSettingsDrafts } from "../src/stores/use-studio-settings-drafts";
import type { Catalog } from "../src/services/api/aggregator/types";

const policy = { scopes: fixture.scopes, limits: {} };
const catalog = (): Catalog => ({ policy, models: fixture.capabilities.map(model => ({ ...model, usage: fixture.models.find(row => row.id === model.id)!.usage })) } as unknown as Catalog);
test("an asynchronous A save cannot follow over a newer choice of B or a later return to A", () => {
    selectMediaDraft("168-a"); const token = beginSettingsSave("media")!; assert(mediaSaveStillSelected(token));
    selectMediaDraft("168-b"); assert.equal(mediaSaveStillSelected(token), false);
    selectMediaDraft("168-a"); assert.equal(mediaSaveStillSelected(token), false); finishSettingsSave(token);
});
test("finishing A retains the independently selected B draft and its memory-only input", () => {
    const a = { origin: "https://a.invalid", name: "A", key: "synthetic-a", remember: false, selected: "168-a" };
    selectMediaDraft("168-a"); updateSettingsDraft("media", a, { ...a, key: "" }); const token = beginSettingsSave("media")!;
    selectMediaDraft("168-b"); const b = { ...a, origin: "https://b.invalid", name: "B", key: "synthetic-b", selected: "168-b" };
    updateSettingsDraft("media", b, { ...b, key: "" }); finishSettingsSave(token, a);
    assert.equal(useStudioSettingsDrafts.getState().mediaScope, "168-b"); assert.deepEqual(useStudioSettingsDrafts.getState().media?.value, b);
    assert.equal(mediaSaveStillSelected(token), false);
});
for (const [name, change] of [
    ["missing usage", (row: any) => { delete row.usage; }],
    ["non-array presets", (row: any) => { row.usage.presets = "invalid"; }],
    ["null preset", (row: any) => { row.usage.presets = [null]; }],
    ["non-array notes", (row: any) => { row.usage.notes = {}; }],
    ["non-array reference slots", (row: any) => { row.usage.references.slots = {}; }],
] as const) test(`a single ${name} is isolated while every complete model and unfiltered discovery remain readable`, async () => {
    const sample = structuredClone(fixture); change(sample.models[0]);
    const joined = await joinCatalog(sample.models as never, sample.capabilities as never, sample.scopes);
    const broken = joined.find(model => model.id === sample.models[0].id)!;
    assert(broken.unavailable_reason); assert.equal(joined.filter(model => !model.unavailable_reason).length, joined.length - 1);
    assert(matchesModel(broken, { type: "all", kind: "all", tag: "all", preset: "all", input: "all" }));
    assert.equal(matchesModel(broken, { type: "all", kind: "all", tag: "no-tag", preset: "all", input: "all" }), false);
    assert((await resolveExample(studioExamples[0], { ...catalog(), models: joined })).model);
});
test("a rejected first preset does not hide a later schema-valid complete preset of the same model", async () => {
    const current = catalog(), model = structuredClone(current.models.find(model => model.task_type === "text_to_image")!), valid = structuredClone(model.usage.presets[0]);
    model.usage.presets = [{ ...valid, size: "0x0" }, valid];
    const schema = model.usage.request_schema as any; schema.properties.parameters.properties.size = { type: "string", enum: [valid.size] };
    const result = await resolveExample(studioExamples[0], { ...current, models: [model] });
    assert.equal(result.model?.id, model.id); assert.equal(result.defaults?.presetIndex, 1); assert.deepEqual(result.issues, []);
    assert.deepEqual(await validateJob(model, buildComposerRequest(model, 1, { input: { prompt: studioExamples[0].prompt }, parameters: {}, references: {} })), []);
    assert.equal(model.usage.presets[0].size, "0x0");
});
test("preset fallback never selects a valid specification disallowed by the current Key", async () => {
    const current = catalog(), model = structuredClone(current.models.find(model => model.task_type === "text_to_image")!), valid = structuredClone(model.usage.presets[0]);
    model.usage.presets = [{ ...valid, size: "0x0" }, valid];
    const result = await resolveExample(studioExamples[0], { ...current, models: [model], policy: { ...policy, spec_limits: { image_max_pixels: 1 } } });
    assert.equal(result.model, undefined); assert(result.issues?.length);
});
test("the authorized historical exact preset keeps priority when an earlier declared preset rejects the case", async () => {
    const current = catalog(), example = workflowExamples[0], model = structuredClone(current.models.find(model => model.id === example.historicalModel)!);
    const exact = model.usage.presets.find(preset => preset.size === "1024x1024")!;
    model.usage.presets = [{ ...exact, size: "0x0" }, exact];
    const result = await resolveExample(example, { ...current, models: [model] });
    assert.equal(result.defaults?.presetIndex, 1); assert.equal(result.defaults?.usesCurrentSpecification, false);
});
