import test from "node:test";
import assert from "node:assert/strict";
import fixture from "./fixtures/catalog.json";
import complete from "./fixtures/catalog-154.json";
import { studioExamples, exampleModel } from "../src/lib/studio-examples";
import { buildComposerRequest, firstAllowedPreset } from "../src/services/api/aggregator/composer";
import { schemaProperties, validateJob } from "../src/services/api/aggregator/capabilities";
import type { Catalog } from "../src/services/api/aggregator/types";
import { composerSlots } from "../src/services/api/aggregator/inputs";

const catalog = { models: fixture.capabilities.map((item) => ({ ...item, usage: fixture.models.find((model) => model.id === item.id)!.usage })), policy: { scopes: fixture.scopes, limits: {} }, releaseGuard: true } as unknown as Catalog;
for (const example of studioExamples.filter((item) => !item.texts && !item.manualInputs)) test(`example ${example.id}: published task, reference count, roles and schema match`, async () => {
    const model = exampleModel(example, catalog)!;
    assert.ok(model, "Fixture must publish a matching authorized model");
    assert.equal(model.task_type, example.taskType);
    const slots = model.usage.references.slots.filter((slot) => slot.path !== "input.mask");
    assert.equal(slots.length, example.references);
    const input = "prompt" in schemaProperties(model.usage, "input") ? { prompt: example.prompt } : {};
    const references = Object.fromEntries(slots.map((slot, index) => [slot.path, { assetId: `asset_example_${index}` }]));
    const request = buildComposerRequest(model, firstAllowedPreset(model, catalog.policy), { input, parameters: {}, references });
    assert.deepEqual(await validateJob(model, request), []);
    if (example.taskType === "image_to_3d") assert.deepEqual(Object.keys(request.input), ["source_image"]);
});

const fullCatalog = { models: complete.capabilities.map((item) => ({ ...item, usage: complete.models.find((model) => model.id === item.id)!.usage })), policy: { scopes: complete.scopes, limits: {} }, releaseGuard: true } as unknown as Catalog;
for (const example of studioExamples.filter((item) => item.texts || item.manualInputs)) test(`structured example ${example.id}: actual published slots and explicit missing originals`, async () => {
    const model = exampleModel(example, fullCatalog);
    assert.ok(model, "Recorded business catalog must publish the exact required input shape");
    const slots = composerSlots(model.usage);
    const references = Object.fromEntries(slots.map((slot, index) => [slot.path, { assetId: `asset_example_${index}` }]));
    const texts = Object.fromEntries(Object.entries(example.texts || {}).map(([name, value]) => [name, value || "参考样本的准确转写"]));
    const request = buildComposerRequest(model, firstAllowedPreset(model, fullCatalog.policy), { input: {}, parameters: {}, references, texts });
    assert.deepEqual(await validateJob(model, request), []);
    if (example.manualInputs) assert.throws(() => buildComposerRequest(model, 0, { input: {}, parameters: {}, references: {}, texts }), /请添加/);
    assert.equal(exampleModel(example, { ...fullCatalog, models: fullCatalog.models.filter((item) => item.task_type !== example.taskType) }), undefined);
});

test("examples never substitute a different reference count or generation type", () => {
    const firstFrame = studioExamples.find((example) => example.id === "video-first-frame")!;
    const onlyMultiple = { ...catalog, models: catalog.models.filter((model) => model.usage.references.exact_reference_count !== 1) };
    assert.equal(exampleModel(firstFrame, onlyMultiple), undefined);
    assert.equal(exampleModel(studioExamples[0], { ...catalog, models: catalog.models.filter((model) => model.task_type !== "text_to_image") }), undefined);
});

test("examples reject unavailable models and keys without any allowed specification", () => {
    assert.equal(exampleModel(studioExamples[0], { ...catalog, models: catalog.models.map((model) => ({ ...model, unavailable_reason: "offline" })) }), undefined);
    assert.equal(exampleModel(studioExamples[0], { ...catalog, policy: { ...catalog.policy, spec_limits: { allowed_qualities: [] } } }), undefined);
});

test("simple image example cannot claim a model requiring an unprovided mask", () => {
    const example = studioExamples.find((example) => example.taskType === "image_to_image")!;
    const model = exampleModel(example, catalog)!;
    const requiringMask = { ...model, usage: { ...model.usage, references: { ...model.usage.references, slots: [...model.usage.references.slots.filter((slot) => slot.path !== "input.mask"), { path: "input.mask", required: true, description: "required mask", weight_supported: false }] } } };
    assert.equal(exampleModel(example, { ...catalog, models: [requiringMask] }), undefined);
});
