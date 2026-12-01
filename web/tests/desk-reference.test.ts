import test from "node:test";
import assert from "node:assert/strict";
import { applyDeskViewOperations } from "../src/services/desk-reference";
import { assertDesk, deskInsights, emptyDesk, newDeskIdea } from "../src/lib/desk";
import { exportDeskBackup, readDeskBackup } from "../src/services/desk-backup";
import type { DeskStyle } from "../src/services/desk-types";

const defaults = { language: "zh-CN" as const };
function fixture() { const data = emptyDesk(), idea = newDeskIdea("Original", "zh-CN", "Saved text"); idea.publishedAt = "2026-12-01T12:00:00.000Z"; idea.tasks.push({ target: "cover", intentId: "original-intent", origin: "https://media.invalid", fingerprint: "original-identity" }); data.ideas.push(idea); return { data, idea }; }

test("source-view metadata edits preserve immutable media links and existing local file references", () => {
    const { data, idea } = fixture(), tasks = structuredClone(idea.tasks);
    applyDeskViewOperations(data, [{ op: "update_item", id: idea.id, title: "New title", pos: { x: 40, y: -20 }, pinned: true, body: "Edited" }], defaults);
    assert.equal(idea.title, "New title"); assert.deepEqual(idea.position, { x: 40, y: -20 }); assert.deepEqual(idea.tasks, tasks);
    assertDesk(data);
});
test("source schedule cancellation returns ready content to draft and preserves publication history", () => {
    const { data, idea } = fixture(), original = idea.publishedAt;
    applyDeskViewOperations(data, [{ op: "schedule_item", id: idea.id, scheduledAt: "2026-12-04T09:30:00+08:00" }], defaults);
    assert.equal(idea.scheduledAt, "2026-12-04T01:30:00.000Z"); assert.equal(idea.status, "ready");
    applyDeskViewOperations(data, [{ op: "schedule_item", id: idea.id, scheduledAt: null }], defaults);
    assert.equal(idea.status, "draft"); assert.equal(idea.scheduledAt, undefined); assert.equal(idea.publishedAt, original);
});
test("choosing a source preset commits its writing instructions and focused association in the same mutation", () => {
    const { data, idea } = fixture(), preset: DeskStyle = { id: "dsh:tech", name: "Tech", summary: "Summary", instruction: "Original instructions", references: "", builtin: true };
    applyDeskViewOperations(data, [{ op: "set_style", id: preset.id }], { ...defaults, focusId: idea.id }, [preset]);
    assert.equal(idea.styleId, preset.id); assert.equal(data.styles[0].instruction, preset.instruction); assert.notEqual(data.styles[0], preset);
    applyDeskViewOperations(data, [{ op: "update_style", id: preset.id, name: "My version", tone: "Specific", words: ["clear"] }], defaults, [preset]);
    assert.equal(data.styles[0].builtin, true); const copy = data.styles.find(style => !style.builtin)!; assert(copy.id !== preset.id); assert(copy.instruction.includes("Specific")); assert.equal(preset.name, "Tech");
});
test("source metric edits preserve daily/cumulative/unknown separation and stable replacement identity", () => {
    const { data, idea } = fixture(), metric = { op: "add_metric", itemId: idea.id, platform: "YouTube", date: "2026-12-01T12:00:00Z", views: 100, basis: "daily" };
    applyDeskViewOperations(data, [metric], defaults);
    applyDeskViewOperations(data, [{ ...metric, views: 150, basis: "cumulative" }], defaults);
    assert.equal(data.metrics.length, 1); assert.equal(deskInsights(data.metrics, "cumulative").views, 150); assert.equal(deskInsights(data.metrics, "daily").views, null);
    applyDeskViewOperations(data, [{ ...metric, basis: "unknown" }], defaults); assert.equal(deskInsights(data.metrics, "unknown").views, null);
    assertDesk(data);
});
test("unknown host operations, invalid source positions and corrupted style metadata are rejected", () => {
    const { data, idea } = fixture(); assert.throws(() => applyDeskViewOperations(data, [{ op: "execute_script", code: "never-run" }], defaults));
    assert.throws(() => applyDeskViewOperations(data, [{ op: "update_item", id: idea.id, pos: { x: NaN, y: 1 } }], defaults));
    data.styles.push({ id: "bad", name: "Bad", summary: "", instruction: "", references: "", presentation: { samples: [123] as unknown as string[] } });
    assert.throws(() => assertDesk(data), /风格记录/);
});
test("complete local desk backup retains source-view style details without introducing another storage version", async () => {
    const { data } = fixture(); data.styles.push({ id: "custom", name: "My style", summary: "S", instruction: "I", references: "R", presentation: { icon: "✍️", tone: "Specific", category: "科技数码", words: ["clear"], avoid: [], samples: ["A sample"] } });
    const restored = await readDeskBackup(await exportDeskBackup(data)); assert.equal(restored.version, 1); assert.deepEqual(restored.styles, data.styles); assert.deepEqual(restored.ideas[0].tasks, data.ideas[0].tasks);
});
