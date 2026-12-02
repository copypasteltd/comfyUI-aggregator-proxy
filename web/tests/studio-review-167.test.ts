import test from "node:test";
import assert from "node:assert/strict";
import { forgetProfileKey, type StudioConnections } from "../src/services/studio-profiles";
import { AggregatorClient } from "../src/services/api/aggregator/client";
import { resolveExample, studioExamples, workflowExamples, localizeStudioExample } from "../src/lib/studio-examples";
import { changeAppLocale } from "../src/i18n";
import type { Catalog } from "../src/services/api/aggregator/types";
import fixture from "./fixtures/catalog-154.json";

const saved: StudioConnections = { version: 1, activeProfileId: "a", profiles: [
    { id: "a", name: "A", origin: "https://a.invalid", fingerprint: "a", savedKey: "synthetic-a" },
    { id: "b", name: "B", origin: "https://b.invalid", fingerprint: "b", savedKey: "synthetic-b" },
] };
test("exiting read-only B forgets only its saved key while A remains the last connected profile", () => {
    const before = structuredClone(saved), after = forgetProfileKey(saved, { profileId: "b", origin: "https://b.invalid", fingerprint: "b" });
    assert.equal(after.profiles[0].savedKey, "synthetic-a"); assert.equal(after.profiles[1].savedKey, undefined);
    assert.equal(after.activeProfileId, "a"); assert.deepEqual(saved, before);
});
for (const identity of [undefined, { profileId: "b", origin: "https://a.invalid", fingerprint: "b" }, { profileId: "b", origin: "https://b.invalid", fingerprint: "changed" }, { profileId: "new", origin: "https://b.invalid", fingerprint: "b" }]) test(`an absent or replaced identity cannot remove another profile key (${JSON.stringify(identity)})`, () => {
    assert.deepEqual(forgetProfileKey(saved, identity), saved);
});
test("stopping a catalog releases its caller even if a transport ignores abort, and late data cannot request capabilities", async () => {
    let release!: (value: Response) => void, requested!: () => void;
    const holding = new Promise<void>(resolve => { requested = resolve; }), calls: string[] = [], controller = new AbortController();
    const fetcher = (async (url: string, options: RequestInit) => {
        calls.push(new URL(url).pathname); assert.equal(options.signal, controller.signal); assert.equal(options.credentials, "omit");
        if (url.endsWith("/access-policy")) return Response.json({ scopes: fixture.scopes, limits: {} });
        assert(url.endsWith("/models")); requested(); return new Promise<Response>(resolve => { release = resolve; });
    }) as typeof fetch;
    const pending = new AggregatorClient("https://cancel.invalid", "synthetic-a", fetcher).catalog(controller.signal);
    await holding; controller.abort(); await assert.rejects(pending, { name: "AbortError" });
    release(Response.json({ data: fixture.models }));
    await Promise.resolve(); await Promise.resolve();
    assert.deepEqual(calls, ["/v1/access-policy", "/v1/models"]);
});
const catalog = { models: fixture.capabilities.map(model => ({ ...model, usage: fixture.models.find(row => row.id === model.id)!.usage })), policy: { scopes: fixture.scopes, limits: {} }, releaseGuard: true } as unknown as Catalog;
for (const example of studioExamples) test(`full case matching accepts the declared ${example.id} input without changing source text or filling personal inputs`, async () => {
    const original = structuredClone(example), match = await resolveExample(example, catalog);
    assert(match.model && match.defaults); assert.deepEqual(match.issues, []); assert.deepEqual(example, original);
    if (example.manualInputs) assert(Object.values(example.texts || {}).some(value => !value) || example.references > 0);
});
test("a compatible current historical model and its exact authorized preset take priority over an earlier directory entry", async () => {
    const example = workflowExamples.find(item => item.id === "verified-image")!, match = await resolveExample(example, catalog);
    assert.equal(match.model?.id, example.historicalModel); assert.equal(match.model?.usage.presets[match.defaults!.presetIndex].size, "1024x1024");
    assert.equal(match.defaults?.usesCurrentSpecification, false);
});
test("case matching skips a schema-incompatible first candidate and reports input constraints if every candidate rejects it", async () => {
    const example = studioExamples[0], first = structuredClone(catalog.models.find(model => model.task_type === example.taskType)!);
    const input = (first.usage.request_schema.properties!.input as any).properties;
    input.prompt.maxLength = 20;
    const restricted = { ...catalog, models: [first, ...catalog.models.filter(model => model.id !== first.id)] };
    const matched = await resolveExample(example, restricted);
    assert(matched.model); assert.notEqual(matched.model.id, first.id); assert.deepEqual(matched.issues, []);
    const missing = await resolveExample(example, { ...catalog, models: [first] });
    assert.equal(missing.model, undefined); assert.equal(missing.reason, "案例输入不符合当前模型约束，请查看模型说明");
    assert(missing.issues?.some(message => message.includes("20")));
});
test("a historical name never bypasses policy or model availability", async () => {
    const example = workflowExamples[0], blocked = { ...catalog, models: catalog.models.map(model => model.id === example.historicalModel ? { ...model, unavailable_reason: "synthetic unavailable" } : model) };
    assert.notEqual((await resolveExample(example, blocked)).model?.id, example.historicalModel);
    assert.equal((await resolveExample(example, { ...catalog, policy: { ...catalog.policy, spec_limits: { allowed_qualities: [] } } })).model, undefined);
});
test("English and Russian preset text is localized before creation while a copied case and historical source remain unchanged", async () => {
    const source = studioExamples.find(item => item.id === "music-lyrics")!, original = structuredClone(source);
    try {
        await changeAppLocale("en-US"); const english = localizeStudioExample(source), frozen = structuredClone(english.texts);
        assert(english.texts?.style.startsWith("Warm acoustic")); assert(english.texts?.lyrics.includes("Soft light"));
        await changeAppLocale("ru-RU"); const russian = localizeStudioExample(source);
        assert(russian.texts?.style.startsWith("Тёплая")); assert(russian.texts?.lyrics.includes("Свет")); assert.deepEqual(english.texts, frozen);
        const historical = workflowExamples[0]; assert.equal(localizeStudioExample(historical).prompt, historical.prompt);
        assert.deepEqual(source, original);
    } finally { await changeAppLocale("zh-CN"); }
});
