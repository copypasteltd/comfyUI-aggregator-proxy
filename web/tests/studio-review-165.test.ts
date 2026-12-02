import test from "node:test";
import assert from "node:assert/strict";
import { profileSnapshot, renameSavedProfile, type StudioConnections } from "../src/services/studio-profiles";
import { taskListRefresh } from "../src/lib/studio-task-refresh";
import { taskView, taskModel } from "../src/lib/studio-library";
import { workflowExamples, studioExamples, exampleModel, exampleDefaults } from "../src/lib/studio-examples";
import fixture from "./fixtures/catalog-154.json";
import { buildComposerRequest } from "../src/services/api/aggregator/composer";
import { validateJob } from "../src/services/api/aggregator/capabilities";
import type { Catalog } from "../src/services/api/aggregator/types";
import type { Intent } from "../src/services/aggregator-journal";

const connections: StudioConnections = { version: 1, activeProfileId: "a", profiles: [{ id: "a", name: "A", origin: "https://a.invalid", fingerprint: "a".repeat(64), savedKey: "synthetic-A" }, { id: "b", name: "B", origin: "https://b.invalid", fingerprint: "b".repeat(64), savedKey: "synthetic-B" }] };
test("profile name compare-and-set preserves unrelated profiles and saved keys without mutating the input", () => {
    const next = renameSavedProfile(connections, "a", "Renamed A", "A");
    assert.equal(next.profiles[0].name, "Renamed A"); assert.equal(next.profiles[0].savedKey, "synthetic-A");
    assert.deepEqual(next.profiles[1], connections.profiles[1]); assert.equal(connections.profiles[0].name, "A");
    assert.equal(next.activeProfileId, "a");
    assert.throws(() => renameSavedProfile(next, "a", "stale", "A"), /其他标签页修改/);
    assert.throws(() => renameSavedProfile(next, "gone", "stale", "A"), /其他标签页修改/);
});
test("profile mutations reject unknown versions and duplicate IDs without normalizing away their original data", () => {
    assert.deepEqual(profileSnapshot(null), { version: 1, profiles: [], activeProfileId: "" });
    assert.equal(profileSnapshot(connections), connections);
    assert.throws(() => profileSnapshot({ ...connections, version: 2 }), /原数据已保留/);
    assert.throws(() => profileSnapshot({ ...connections, profiles: [connections.profiles[0], connections.profiles[0]] }), /原数据已保留/);
});
test("an intent notification arriving in the final publication microtask is processed without another wake-up", async () => {
    const calls: (string[] | undefined)[] = [], snapshots: string[][] = []; let followup: Promise<void> | undefined, queued = false;
    const refresh = taskListRefresh(async ids => { calls.push(ids); return ids ? [{ id: "B", createdAt: 2 }] : [{ id: "A", createdAt: 1 }]; }, rows => {
        snapshots.push(rows.map(row => row.id));
        if (!queued) { queued = true; queueMicrotask(() => { followup = refresh.request({ version: 1, intents: ["B"] }); }); }
    }, error => { throw error; });
    await refresh.request(); await followup;
    assert.deepEqual(calls, [undefined, ["B"]]); assert.deepEqual(snapshots.at(-1), ["B", "A"]); refresh.close();
});
test("task refresh recovers from a synchronous reader error and retains deterministic order across edits and removals", async () => {
    let fail = true, last: { id: string; createdAt: number }[] = [], errors = 0;
    const data = new Map([['b', { id: 'b', createdAt: 1 }], ['a', { id: 'a', createdAt: 1 }]]);
    const refresh = taskListRefresh(ids => { if (fail) { fail = false; throw Error('synthetic read failure'); } return Promise.resolve(ids ? ids.flatMap(id => data.has(id) ? [data.get(id)!] : []) : [...data.values()]); }, rows => { last = rows; }, () => { errors++; });
    await refresh.request(); await refresh.request(); assert.equal(errors, 1); assert.deepEqual(last.map(row => row.id), ['a','b']);
    const old = last; data.set('b', { id:'b', createdAt:3 }); await refresh.request({version:1,intents:['b']}); assert.deepEqual(last.map(row=>row.id),['b','a']); assert.deepEqual(old.map(row=>row.id),['a','b']);
    data.delete('a'); await refresh.request({version:1,intents:['a']}); assert.deepEqual(last.map(row=>row.id),['b']); refresh.close();
});
test("task presentation caches immutable bodies and invalidates a changed body without retaining an unbounded key map", () => {
    const task = { body: JSON.stringify({ model: "sample", task_type: "text_to_audio", input: { texts: { dialogue: "Original" } } }) } as Intent;
    const first = taskView(task); assert.equal(taskView(task), first); assert.equal(taskModel(task), 'sample'); assert(first.description.includes('Original'));
    task.body = JSON.stringify({ model: 'changed', task_type:'text_to_image', input:{prompt:'New description'} });
    assert.equal(taskView(task).description,'New description'); assert.equal(taskModel(task),'changed'); assert.notEqual(taskView(task),first);
});
const catalog = { models: fixture.capabilities.map(item => ({ ...item, usage: fixture.models.find(model => model.id === item.id)!.usage })), policy: { scopes: fixture.scopes, limits: {} }, releaseGuard: true } as unknown as Catalog;
test("historical examples extend the existing templates with distinct IDs and explicitly public input references", () => {
    assert.equal(studioExamples.filter(example => !example.historicalModel).length,13);
    assert.equal(workflowExamples.length,4); assert.equal(new Set(studioExamples.map(example => example.id)).size,studioExamples.length);
    assert.deepEqual(workflowExamples.find(example=>example.taskType==='image_to_3d')?.files,['workflow-examples/image.png']);
});
for (const example of workflowExamples) test(`historical ${example.id}: defaults match the current published model and never use the old model ID as authorization`, async () => {
    const current = { ...catalog, models: catalog.models.map(model => ({ ...model, id: "current-165-" + model.id, usage: { ...model.usage, request_schema: { ...model.usage.request_schema, properties: { ...(model.usage.request_schema.properties as object), model: { const: "current-165-" + model.id } } } } })) };
    const model = exampleModel(example,current)!; assert(model);
    const defaults = await exampleDefaults(example,model,catalog.policy); assert(defaults.presetIndex>=0);
    const slots = model.usage.references.slots.filter(slot => slot.path!=='input.mask');
    const references=Object.fromEntries(slots.map(slot=>[slot.path,{assetId:'asset_historical_fixture'}]));
    const input = example.prompt ? {prompt:example.prompt} : {};
    const request=buildComposerRequest(model,defaults.presetIndex,{input,parameters:defaults.parameters,references});
    assert.equal(request.model,model.id); assert.notEqual(request.model,example.historicalModel);
    assert.deepEqual(await validateJob(model,request),[]);
    assert.equal(request.parameters.n,1);
});
