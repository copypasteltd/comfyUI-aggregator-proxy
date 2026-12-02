import test from "node:test";
import assert from "node:assert/strict";
import { assertDesk, assertDeskPlan, emptyDesk, newDeskIdea, readDeskCsv, relatedDeskIdeas } from "../src/lib/desk";
import { exportDeskBackup, mergeDeskBackup, readDeskBackup } from "../src/services/desk-backup";
import { blobHash } from "../src/services/api/aggregator/client";
import { createZip, readZip } from "../src/lib/zip";
import { callDeskWriter, writerEndpoint, writingRequest } from "../src/services/api/desk-writer";
import { changeAppLocale } from "../src/i18n";
import { s } from "../src/i18n/studio";
import { studioMessages, studioResources } from "../src/i18n/studio-messages";
import { localizedStudioExamples, studioExamples } from "../src/lib/studio-examples";
import { deskPresetStyles } from "../src/lib/desk-presets";

const plan = { title: "Title", format: "script" as const, body: "Full draft", coverText: "Cover", coverPrompt: "A green robot", images: [{ id: "image-1", caption: "Detail", prompt: "Robot detail" }], shots: [{ id: "shot-1", visual: "Wide", voice: "Hello", seconds: 5, prompt: "Wide robot shot" }] };
const csvHeader = "idea_id,date,platform,views,likes,comments,shares,saves\n";

test("CSV replacement counts interpolate in all interface languages without becoming translation options", async () => {
    const key = "导入 {{count}} 条，替换 {{replace}} 条，口径未知 {{unknown}} 条";
    try {
        for (const language of ["zh-CN", "en-US", "ru-RU"] as const) {
            await changeAppLocale(language);
            const text = s(key, { count: 7, replace: 3, unknown: 2 });
            for (const number of ["7", "3", "2"]) assert(text.includes(number), language + ": " + text);
            assert(!text.includes("{{"));
            assert(s(key, { count: 0, replace: 0, unknown: 0 }).includes("0"));
        }
    } finally { await changeAppLocale("zh-CN"); }
});
test("CSV accepts quoted values and preserves replacement identity without mutating content", () => {
    const idea = newDeskIdea("Автор", "ru-RU"), before = structuredClone(idea);
    const rows = readDeskCsv(csvHeader + `${idea.id},2026-12-01,"YouTube, channel",100,5,2,1,3`, [idea]);
    assert.equal(rows[0].platform, "YouTube, channel"); assert.deepEqual(idea, before);
    assert.equal(readDeskCsv(csvHeader + `${idea.id},2026-12-01,"YouTube, channel",200,6,2,1,3`, [idea])[0].id, rows[0].id);
});
test("CSV rejects impossible dates, unknown IDs, blank values, duplicates and invalid integers before import", () => {
    const idea = newDeskIdea("Idea", "en-US"), valid = `${idea.id},2026-12-01,YouTube,100,5,2,1,3`;
    for (const row of [valid.replace("2026-12-01", "2026-02-31"), valid.replace(idea.id, "unknown"), valid.replace(",100,", ",,"), valid.replace(",100,", ",-1,"), valid.replace(",100,", ",1.5,"), valid + "\n" + valid, '"unterminated']) assert.throws(() => readDeskCsv(csvHeader + row, [idea]));
});
test("related ideas match Cyrillic and Chinese keywords without inventing matches", () => {
    const a = newDeskIdea("Путешествие по Москве", "ru-RU"), b = newDeskIdea("青柠机器人", "zh-CN");
    assert.deepEqual(relatedDeskIdeas([a, b], "Москве"), [a.id]); assert.deepEqual(relatedDeskIdeas([a, b], "机器人"), [b.id]); assert.deepEqual(relatedDeskIdeas([a, b], "unrelated"), []);
});
test("AI plan validation rejects duplicate target IDs and malformed durations", () => {
    assertDeskPlan(plan);
    assert.throws(() => assertDeskPlan({ ...plan, images: [plan.images[0], plan.images[0]] }));
    assert.throws(() => assertDeskPlan({ ...plan, shots: [{ ...plan.shots[0], seconds: 0 }] }));
});
test("complete desk backup round-trips binary originals and layout; merges with fresh IDs and no credential settings", async () => {
    const data = emptyDesk(), idea = newDeskIdea("Original text ?secret=kept", "en-US"), blob = new Blob([new Uint8Array([0, 1, 255, 9])], { type: "audio/wav" });
    data.files.file = { id: "file", name: "original.wav", blob, bytes: blob.size, mime: blob.type, sha256: await blobHash(blob) }; idea.fileIds = ["file"]; idea.url = "https://example.com/post?token=secret#hidden"; idea.plan = structuredClone(plan); data.ideas = [idea]; data.home.title = "My workspace";
    const zip = await exportDeskBackup(data), entries = await readZip(zip), manifest = await entries.get("desk.json")!.text();
    assert(!manifest.includes("token=secret") && !manifest.includes("#hidden") && manifest.includes("?secret=kept"));
    assert(!manifest.includes("savedKey") && !manifest.includes("writer-profile"));
    const restored = await readDeskBackup(zip), merged = mergeDeskBackup(data, restored); assertDesk(merged);
    assert.equal(merged.ideas.length, 2); assert.notEqual(merged.ideas[0].id, idea.id); assert.notEqual(merged.ideas[0].fileIds[0], "file");
    assert.equal(await blobHash(merged.files[merged.ideas[0].fileIds[0]].blob), data.files.file.sha256); assert.equal(merged.home.title, "My workspace");
});
test("a changed or missing original prevents the whole backup import", async () => {
    const data = emptyDesk(), blob = new Blob(["original"], { type: "audio/wav" }); data.files.f = { id: "f", name: "f.wav", mime: blob.type, blob, bytes: blob.size, sha256: await blobHash(blob) };
    const entries = await readZip(await exportDeskBackup(data)), files = [...entries].map(([name, value]) => ({ name, data: name === "desk.json" ? value : new Blob(["tampered"]) }));
    await assert.rejects(readDeskBackup(await createZip(files)), /原件缺失或摘要/);
    await assert.rejects(readDeskBackup(await createZip(files.filter(file => file.name === "desk.json"))), /原件缺失或摘要/);
});
test("writing endpoint accepts an origin, prefixed base or complete chat endpoint and rejects credentials", () => {
    assert.equal(writerEndpoint("https://writer.example"), "https://writer.example/v1/chat/completions");
    assert.equal(writerEndpoint("https://writer.example/gateway/v1"), "https://writer.example/gateway/v1/chat/completions");
    assert.equal(writerEndpoint("https://writer.example/v1/chat/completions"), "https://writer.example/v1/chat/completions");
    for (const url of ["file:///x", "https://user:pass@writer.example", "https://writer.example?key=secret"]) assert.throws(() => writerEndpoint(url));
});
test("writing transport omits cookies, uses only its own key and returns reviewed text fields", async () => {
    const data = emptyDesk(), idea = newDeskIdea("Source", "ru-RU"), messages = writingRequest("produce", "ru-RU", idea, data, "Write"); let called = 0;
    assert(messages[0].content.includes("Russian"));
    const result = await callDeskWriter({ url: "https://writer.example/v1", key: "synthetic-writer-key", model: "test-text" }, messages, new AbortController().signal, (async (url, options) => {
        called++; assert.equal(url, "https://writer.example/v1/chat/completions"); assert.equal(options?.credentials, "omit"); assert.equal(options?.redirect, "error"); assert.equal((options?.headers as Record<string, string>).Authorization, "Bearer synthetic-writer-key");
        assert(!JSON.stringify(options).includes("media-key")); return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ reply: "Review me", plan, tool_calls: [{ dangerous: true }] }) } }] }));
    }) as typeof fetch);
    assert.equal(called, 1); assert.deepEqual(Object.keys(result).sort(), ["plan", "reply"]);
});
test("unconfigured, invalid and cancelled writing calls cannot apply content", async () => {
    const config = { url: "https://writer.example", key: "synthetic", model: "text" }, messages = writingRequest("assist", "en-US", undefined, emptyDesk(), "Help");
    await assert.rejects(callDeskWriter({ ...config, key: "" }, messages, new AbortController().signal, (() => { throw new Error("must not fetch"); }) as typeof fetch), /尚未配置/);
    await assert.rejects(callDeskWriter(config, messages, new AbortController().signal, (async () => new Response(JSON.stringify({ choices: [{ message: { content: "bad JSON" } }] }))) as typeof fetch), /无法解析/);
    const cancelled = new AbortController(); cancelled.abort();
    await assert.rejects(callDeskWriter(config, messages, cancelled.signal, (async (_url, options) => { options!.signal!.throwIfAborted(); throw new Error("unreachable"); }) as typeof fetch), { name: "AbortError" });
});
test("all managed message translations preserve interpolation fields; built-in examples and all 15 styles follow three languages", async () => {
    const fields = (value: string) => [...value.matchAll(/{{([^}]+)}}/g)].map(match => match[1]).sort();
    for (const [key, [en, ru]] of Object.entries(studioMessages)) { assert(en && ru, key); assert.deepEqual(fields(en), fields(key), key); assert.deepEqual(fields(ru), fields(key), key); }
    assert.equal(Object.keys(studioResources["zh-CN"]).length, Object.keys(studioResources["ru-RU"]).length);
    try { for (const language of ["en-US", "ru-RU", "zh-CN"] as const) { await changeAppLocale(language); const examples = localizedStudioExamples(); assert.equal(examples.length, studioExamples.length); assert.equal(examples.filter(example => !example.historicalModel).length, 13); assert.equal(deskPresetStyles(language).length, 15); if (language !== "zh-CN") for (const example of examples) assert(!/[\u3400-\u9fff]/.test(example.title + example.description + example.steps + example.prompt), example.id); } }
    finally { await changeAppLocale("zh-CN"); }
});
