import test from "node:test";
import assert from "node:assert/strict";
import { emptyDesk, newDeskIdea, deskInsights, readDeskCsv } from "../src/lib/desk";
import { editDeskText, textDraftConflict } from "../src/lib/desk-edit";
import { createDeskUndo, deskUndoBaseline, shareDeskDocument, undoDeskChange } from "../src/lib/desk-history";
import { deskCanvasDiff, deskSnapshot, deskTextSources } from "../src/lib/desk-canvas";
import { deskPlanReview } from "../src/lib/desk-review";
import { assertWriterResult, callDeskWriter, writingRequest } from "../src/services/api/desk-writer";
import { composerDraftKey, isComposerDraft } from "../src/services/composer-drafts";
import { taskChange, mergeTaskChanges, taskChangeAffects } from "../src/services/studio-task-events";
import { mergeDeskBackup } from "../src/services/desk-backup";
import { createZip } from "../src/lib/zip";
import { CanvasNodeType } from "../src/types/canvas";
import type { DeskMetric, DeskPlan } from "../src/services/desk-types";

const plan: DeskPlan = { title: "Plan", format: "script", body: "Body", coverText: "Cover", coverPrompt: "Cover prompt", images: [{ id: "image", caption: "Caption", prompt: "Image prompt" }], shots: [{ id: "shot", visual: "Visual", voice: "Voice", prompt: "Shot prompt", seconds: 5 }] };
function content() { const data = emptyDesk(), idea = newDeskIdea("Title", "zh-CN", "Original"); idea.plan = structuredClone(plan); data.ideas.push(idea); return { data, idea }; }
test("field compare-and-set preserves unrelated edits and rejects a stale field without touching the original", () => {
    const { data, idea } = content(); idea.platform = "YouTube";
    editDeskText(data, "idea:" + idea.id, "body", "Original", "My draft"); assert.equal(idea.platform, "YouTube");
    const snapshot = structuredClone(data);
    assert.throws(() => editDeskText(structuredClone(data), "idea:" + idea.id, "body", "Original", "Stale"), /两个版本/);
    assert.deepEqual(data, snapshot); assert.equal(textDraftConflict("A", "B", "A"), true); assert.equal(textDraftConflict("A", "B", "B"), false);
});
test("a removed plan row cannot be resurrected and tag/source normalization uses the original field comparison", () => {
    const { data, idea } = content(); idea.plan!.images = [];
    assert.throws(() => editDeskText(structuredClone(data), "idea:" + idea.id, "plan.images:image:prompt", "Image prompt", "New"), /原内容已修改/);
    editDeskText(data, "idea:" + idea.id, "tags", "", "一, два, 一"); assert.deepEqual(idea.tags, ["一", "два"]);
    assert.throws(() => editDeskText(data, "idea:" + idea.id, "url", "", "javascript:alert(1)"), /有效的链接/);
});
test("compact undo preserves a concurrent edit on another record and refuses a changed target", () => {
    const { data, idea } = content(), next = structuredClone(data); next.ideas[0].body = "Edited";
    const change = createDeskUndo(data, next); assert.equal(change.rows.length, 1); assert(!Object.hasOwn(change, "before"));
    const other = newDeskIdea("Another page", "en-US"); next.ideas.push(other);
    const restored = undoDeskChange(structuredClone(next), change); assert.equal(restored.ideas[0].body, idea.body); assert.equal(restored.ideas[1].id, other.id);
    next.ideas[0].body = "Concurrent target"; assert.throws(() => undoDeskChange(structuredClone(next), change), /重新核对/);
});
test("native isolated mutations reuse a verified UI preimage and preserve a stale-tab preimage independently", () => {
    const { data } = content(), current = structuredClone(data), baseline = deskUndoBaseline(current, data);
    assert.equal(baseline, data); current.ideas[0].body = "Local mutation"; assert.notEqual(data.ideas[0].body, current.ideas[0].body);
    const remote = structuredClone(data); remote.revision++; remote.ideas[0].body = "Remote committed";
    const remoteBaseline = deskUndoBaseline(remote, data); assert.notEqual(remoteBaseline, remote); remote.ideas[0].body = "New local mutation";
    assert.equal(remoteBaseline.ideas[0].body, "Remote committed"); assert.equal(data.ideas[0].body, "Original");
});
test("undo restores explicit row order and rejects removal of a record changed concurrently", () => {
    const { data } = content(), second = newDeskIdea("Second", "en-US"); data.ideas.push(second);
    const next = structuredClone(data); next.ideas.reverse(); const change = createDeskUndo(data, next);
    assert.deepEqual(undoDeskChange(structuredClone(next), change).ideas.map(item => item.id), data.ideas.map(item => item.id));
    const added = structuredClone(data); added.rules.push({ id: "rule", text: "A", source: "manual", enabled: true }); const add = createDeskUndo(data, added); added.rules[0].text = "B";
    assert.throws(() => undoDeskChange(added, add), /重新核对/);
});
test("structural sharing retains unchanged rows and files for subscribers without changing data", () => {
    const { data } = content(); data.ideas.push(newDeskIdea("Unchanged", "ru-RU"));
    const next = structuredClone(data); next.ideas[0].body = "New"; next.revision++;
    const shared = shareDeskDocument(data, next); assert.notEqual(shared.ideas[0], data.ideas[0]); assert.equal(shared.ideas[1], data.ideas[1]); assert.equal(shared.files, data.files); assert.equal(shared.home, data.home); assert.deepEqual(shared, next);
});
test("review enumerates every applied plan field including removed images and changed duration/voice/prompt", () => {
    const next = structuredClone(plan); next.format = "article"; next.coverText = "New cover"; next.images = []; next.shots[0].seconds = 8; next.shots[0].prompt = "New prompt";
    const rows = deskPlanReview(plan, next);
    for (const key of ["title", "format", "body", "coverText", "coverPrompt", "images:image:presence", "images:image:caption", "images:image:prompt", "shots:shot:visual", "shots:shot:voice", "shots:shot:prompt", "shots:shot:seconds"]) assert(rows.some(row => row.key === key), key);
    assert.equal(rows.find(row => row.key === "images:image:presence")!.after, ""); assert.equal(rows.find(row => row.key === "shots:shot:seconds")!.after, "8");
});
test("writing actions reject cross-task proposals, missing mandatory fields and retain only declared nested text", () => {
    for (const task of ["style", "insights", "assist"] as const) assert.throws(() => assertWriterResult({ reply: "Text", plan }, task), /不属于/);
    for (const task of ["produce", "revise", "style", "insights"] as const) assert.throws(() => assertWriterResult({ reply: "Text" }, task), /缺少/);
    const value = assertWriterResult({ reply: "Text", plan: { ...plan, tool: "never-run" }, execute: true }, "produce");
    assert(!Object.hasOwn(value.plan!, "tool")); assert(!Object.hasOwn(value, "execute"));
});
test("writing requests strip credentials from structured source URLs while preserving user prose", () => {
    const { data, idea } = content(); idea.url = "https://example.com/article?token=not-for-model#secret"; idea.body = "Keep literal prose ?token=example";
    const source = writingRequest("produce", "en-US", idea, data, "Write")[1].content;
    assert(!source.includes("not-for-model") && !source.includes("#secret")); assert(source.includes("Keep literal prose ?token=example"));
});
test("writing diagnostics distinguish HTTP/JSON errors and describe network uncertainty without exposing server secrets", async () => {
    const config = { url: "https://writing.invalid", model: "synthetic", key: "synthetic-secret" }, messages = writingRequest("assist", "en-US", undefined, emptyDesk(), "Help");
    for (const status of [401, 403, 429]) await assert.rejects(callDeskWriter(config, messages, new AbortController().signal, (async () => new Response("synthetic-secret", { status })) as typeof fetch), error => !String(error).includes(config.key) && String(error).includes(String(status)));
    await assert.rejects(callDeskWriter(config, messages, new AbortController().signal, (async () => new Response("html", { status: 200 })) as typeof fetch), /未返回 JSON/);
    await assert.rejects(callDeskWriter(config, messages, new AbortController().signal, (async () => { throw new TypeError("synthetic-secret"); }) as typeof fetch), /网络.*CORS/);
});
const metric = (date: string, views: number, basis?: DeskMetric["basis"]): DeskMetric => ({ id: date, ideaId: "idea", platform: "YouTube", date, basis, views, likes: 1, comments: 1, shares: 1, saves: 1 });
test("daily increments and latest cumulative snapshots never mix and unknown/zero denominators never become a fabricated zero", () => {
    const rows = [metric("2026-11-28", 100, "daily"), metric("2026-11-29", 200, "daily"), metric("2026-11-30", 900, "cumulative"), metric("2026-12-01", 1200, "cumulative"), metric("2026-12-02", 3000)];
    assert.equal(deskInsights(rows).views, 300); assert.equal(deskInsights(rows, "cumulative").views, 1200); assert.equal(deskInsights(rows, "cumulative").count, 1);
    assert.equal(deskInsights(rows, "unknown").views, null); assert.equal(deskInsights([metric("2026-12-01", 0, "daily")]).rate, null); assert.equal(deskInsights([]).rate, null); assert.equal(deskInsights(rows).unknown, 1);
});
test("CSV accepts an explicit basis, preserves missing basis as unknown and rejects unsupported values", () => {
    const idea = newDeskIdea("Metrics", "en-US"), header = "idea_id,date,platform,views,likes,comments,shares,saves";
    assert.equal(readDeskCsv(header + ",basis\n" + `${idea.id},2026-12-01,YouTube,10,1,1,1,1,cumulative`, [idea])[0].basis, "cumulative");
    assert.equal(readDeskCsv(header + "\n" + `${idea.id},2026-12-01,YouTube,10,1,1,1,1`, [idea])[0].basis, undefined);
    assert.throws(() => readDeskCsv(header + ",basis\n" + `${idea.id},2026-12-01,YouTube,10,1,1,1,1,guess`, [idea]), /统计口径/);
});
test("canvas diff detects manual edits, added/removed targets and never includes task or original nodes", () => {
    const { idea } = content(), nodes = deskTextSources(idea).map(source => ({ id: `desk-text-${idea.id}-${source.role}`, type: CanvasNodeType.Text, title: source.title, position: { x: 0, y: 0 }, width: 300, height: 200, metadata: { content: source.content } }));
    idea.canvasSnapshot = deskSnapshot(idea, "project", nodes); idea.plan!.body = "Revised";
    assert.equal(deskCanvasDiff(idea, nodes).find(row => row.role === "body")!.conflict, false);
    nodes[0].metadata.content = "Manual canvas edit"; assert.equal(deskCanvasDiff(idea, nodes).find(row => row.role === "body")!.conflict, true);
    idea.plan!.images = []; idea.plan!.shots.push({ id: "new", visual: "New", voice: "", prompt: "New shot", seconds: 2 });
    assert(deskCanvasDiff(idea, nodes).some(row => row.role === "image:image" && row.remove)); assert(deskCanvasDiff(idea, nodes).some(row => row.role === "shot:new" && row.add));
});
test("backup import can preserve the current layout while remapping every imported content/file identity", () => {
    const current = emptyDesk(), source = content().data; current.home.title = "Keep"; source.home.title = "Replace";
    const copy = mergeDeskBackup(current, source, { applyLayout: false }); assert.equal(copy.home.title, "Keep"); assert.notEqual(copy.ideas[0].id, source.ideas[0].id);
    assert.equal(mergeDeskBackup(current, source, { applyLayout: true }).home.title, "Replace");
});
test("composer drafts are isolated by origin, key fingerprint and project with no credential-bearing identity key", () => {
    const identity = { origin: "https://media.invalid", fingerprint: "fingerprint" }, value = { version: 1, ...identity, projectId: "project", draft: { id: "draft", prompt: "", position: { x: 0, y: 0 }, sourceIds: [] }, modelId: "model", parentId: "", updatedAt: "2026-12-01T00:00:00.000Z", input: {}, parameters: {}, texts: {}, choices: {}, weights: {}, canvasSources: {}, count: 1 };
    assert(isComposerDraft(value, identity, "project")); assert(!isComposerDraft(value, { ...identity, fingerprint: "other" }, "project")); assert(!isComposerDraft(value, identity, "other"));
    assert.notEqual(composerDraftKey(identity.origin, identity.fingerprint, "project"), composerDraftKey(identity.origin, "other", "project")); assert(!isComposerDraft({ ...value, version: 99 }, identity, "project"));
});
test("typed task notifications coalesce IDs and retain the highest revision while unknown messages force reconciliation", () => {
    const a = taskChange({ version: 1, intents: ["A"], revisions: { A: 3 } }), b = taskChange({ version: 1, intents: ["A", "B"], results: ["R"], revisions: { A: 1, B: 2 } });
    const merged = mergeTaskChanges(a, b); assert.deepEqual(merged.intents, ["A", "B"]); assert.equal(merged.revisions!.A, 3); assert(taskChangeAffects(merged, "results")); assert(!taskChangeAffects(merged, "intents", ["C"]));
    assert(taskChange("changed").full); assert(taskChange({ version: 1, intents: "wrong" }).full); assert(taskChangeAffects(undefined, "results"));
});
test("ZIP cancellation before preparation cannot produce a partial archive and duplicate names are rejected", async () => {
    const signal = AbortSignal.abort(); await assert.rejects(createZip([{ name: "original", data: "keep" }], { signal }), { name: "AbortError" });
    await assert.rejects(createZip([{ name: "same", data: "a" }, { name: "same", data: "b" }]), /重复/);
});
