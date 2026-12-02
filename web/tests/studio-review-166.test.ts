import test from "node:test";
import assert from "node:assert/strict";
import { profileIdentityRemoved, type StudioProfile } from "../src/services/studio-profiles";
import { exampleDefaults, exampleModel, exampleMatchReason, workflowExamples } from "../src/lib/studio-examples";
import { buildComposerRequest } from "../src/services/api/aggregator/composer";
import { presetParameters, validateJob } from "../src/services/api/aggregator/capabilities";
import type { Catalog } from "../src/services/api/aggregator/types";
import fixture from "./fixtures/catalog-154.json";

const profiles: StudioProfile[] = [{ id:"a", name:"A", origin:"https://a.invalid", fingerprint:"a" }, { id:"b", name:"B", origin:"https://b.invalid", fingerprint:"b" }];
test("local read-only B survives metadata updates and deletion of A, and exits only when its own saved identity disappears", () => {
    assert.equal(profileIdentityRemoved(profiles, profiles.map(profile => profile.id === "a" ? { ...profile, name:"Renamed A" } : profile), "b", profiles[1]), false);
    assert.equal(profileIdentityRemoved(profiles, [profiles[1]], "b", profiles[1]), false);
    assert.equal(profileIdentityRemoved(profiles, [profiles[0]], "b", profiles[1]), true);
    assert.equal(profileIdentityRemoved(profiles, profiles.map(profile => profile.id === "b" ? { ...profile, fingerprint:"changed" } : profile), "b", profiles[1]), true);
});
test("a newly supplied unsaved local identity is not mistaken for a deleted connection", () => {
    assert.equal(profileIdentityRemoved(profiles, profiles, "new", { origin:"https://c.invalid", fingerprint:"c" }), false);
});
const catalog = { models: fixture.capabilities.map(model => ({ ...model, usage: fixture.models.find(row => row.id === model.id)!.usage })), policy: { scopes: fixture.scopes, limits:{} }, releaseGuard:true } as unknown as Catalog;
for (const seed of [7313101, "731", -1]) test(`historical seed ${JSON.stringify(seed)} is not inherited when the current schema rejects it`, async () => {
    const source = workflowExamples.find(example => example.id === "verified-video")!, model = structuredClone(exampleModel(source, catalog)!);
    const properties = (model.usage.request_schema.properties!.parameters as any).properties;
    properties.seed = { type:"integer", minimum:0, maximum:1000 }; model.usage.defaults.seed = 0;
    const sample = { ...source, parameters:{ ...presetParameters(model.usage, model.usage.presets[0]), seed } }, before=structuredClone(sample);
    const defaults = await exampleDefaults(sample, model, catalog.policy);
    assert.equal(defaults.parameters.seed, undefined); assert(defaults.changedParameters.includes("seed")); assert(defaults.usesCurrentSpecification);
    const request=buildComposerRequest(model,defaults.presetIndex,{ input:{prompt:source.prompt},parameters:defaults.parameters,references:{} });
    assert.deepEqual(await validateJob(model,request),[]);assert.equal(request.parameters.seed,0);assert.deepEqual(sample,before);
});
test("a schema-accepted historical seed is retained; an unsupported optional field is reported without changing the historical source", async () => {
    const source=workflowExamples.find(example=>example.id==='verified-video')!,model=exampleModel(source,catalog)!;
    const sample={...source,parameters:{...presetParameters(model.usage,model.usage.presets[0]),seed:7,unsupported_historical_parameter:12}};
    const defaults=await exampleDefaults(sample,model,catalog.policy);
    assert.equal(defaults.parameters.seed,7);assert.deepEqual(defaults.changedParameters,['unsupported_historical_parameter']);assert.equal(sample.parameters.unsupported_historical_parameter,12);
});
test("output-only audio preset fields do not create a false request-specification warning", async()=>{
    const source=workflowExamples.find(example=>example.id==='verified-audio')!,model=exampleModel(source,catalog)!;
    const sample={...source,parameters:presetParameters(model.usage,model.usage.presets[0])};
    assert('sample_rate' in model.usage.presets[0]);assert(!('sample_rate' in sample.parameters));
    const defaults=await exampleDefaults(sample,model,catalog.policy);
    assert.equal(defaults.usesCurrentSpecification,false);assert.deepEqual(defaults.changedParameters,[]);
});
test("example matching reasons separate unpublished types, unavailable models, policy limits and incompatible inputs",()=>{
    const sample=workflowExamples[0],model=exampleModel(sample,catalog)!;
    assert.equal(exampleMatchReason(sample,{...catalog,models:[]}),"当前目录未发布此类模型");
    assert.equal(exampleMatchReason(sample,{...catalog,models:[{...model,unavailable_reason:'synthetic unavailable'}]}),"同类模型当前不可用，请查看模型说明");
    assert.equal(exampleMatchReason(sample,{...catalog,models:[model],policy:{...catalog.policy,spec_limits:{allowed_qualities:[]}}}),"当前 Key 未授权可用规格");
    assert.equal(exampleMatchReason({...sample,references:9},catalog),"现有模型的参考或专用输入要求与案例不同");
});
