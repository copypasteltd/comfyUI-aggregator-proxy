import test from "node:test";
import assert from "node:assert/strict";
import { beginSettingsSave, finishSettingsSave, updateSettingsDraft, clearSettingsDraft, selectMediaDraft, useStudioSettingsDrafts } from "../src/stores/use-studio-settings-drafts";
import { taskListRefresh } from "../src/lib/studio-task-refresh";

const baseline = { url: "https://writer.invalid/v1", model: "base", key: "synthetic", remember: false };
test("delayed settings commit retains the latest edit, including an edit back to the old baseline", () => {
    clearSettingsDraft("writing");
    updateSettingsDraft("writing", { ...baseline, model: "A" }, baseline);
    const token = beginSettingsSave("writing")!;
    assert.equal(beginSettingsSave("writing"), undefined);
    updateSettingsDraft("writing", baseline, baseline);
    finishSettingsSave(token, { ...baseline, model: "A" });
    assert.equal(useStudioSettingsDrafts.getState().writing?.value.model, "base");
    assert.equal(useStudioSettingsDrafts.getState().writing?.base.model, "A");
    assert.equal(useStudioSettingsDrafts.getState().pending.writing, false);
    clearSettingsDraft("writing");
});
test("connection drafts isolate keys and an older profile save cannot clear the selected profile", () => {
    const media = { origin: "https://media.invalid", name: "A", key: "synthetic-A", remember: false, selected: "a" };
    selectMediaDraft("a"); updateSettingsDraft("media", media, { ...media, key: "" });
    const token = beginSettingsSave("media")!;
    selectMediaDraft("b"); const second = { ...media, selected: "b", name: "B", key: "synthetic-B" };
    updateSettingsDraft("media", second, { ...second, key: "" });
    finishSettingsSave(token, media);
    assert.equal(useStudioSettingsDrafts.getState().media?.value.key, "synthetic-B");
    selectMediaDraft("a"); assert.equal(useStudioSettingsDrafts.getState().media, undefined);
    selectMediaDraft("b"); assert.equal(useStudioSettingsDrafts.getState().media?.value.key, "synthetic-B");
    clearSettingsDraft("media"); selectMediaDraft("new");
});
test("failed settings saves retain the submitted draft for explicit retry", () => {
    updateSettingsDraft("writing", { ...baseline, model: "retry" }, baseline);
    finishSettingsSave(beginSettingsSave("writing")!);
    assert.equal(useStudioSettingsDrafts.getState().writing?.value.model, "retry");
    clearSettingsDraft("writing");
});
test("task refresh reads changed IDs, ignores unrelated stores, removes unreadable rows and serializes newer events", async () => {
    type Row = { id: string; createdAt: number };
    const calls: (string[] | undefined)[] = [], history: Row[][] = [];
    let release: ((rows: Row[]) => void) | undefined;
    const refresh = taskListRefresh<Row>(ids => { calls.push(ids); return calls.length === 1 ? Promise.resolve([{ id: "old", createdAt: 1 }]) : new Promise(resolve => { release = resolve; }); }, rows => history.push(rows), error => { throw error; });
    await refresh.request();
    await refresh.request({ version: 1, uploads: ["upload"] });
    await refresh.request({ version: 1, results: ["result"] });
    assert.equal(calls.length, 1);
    const pending = refresh.request({ version: 1, intents: ["old"] });
    await Promise.resolve(); // The old read must have started before the next event.
    void refresh.request({ version: 1, intents: ["new", "new"] });
    release!([]); await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(calls, [undefined, ["old"], ["new"]]);
    release!([{ id: "new", createdAt: 2 }]); await pending;
    assert.deepEqual(history.at(-1), [{ id: "new", createdAt: 2 }]);
    refresh.close(); await refresh.request(); assert.equal(calls.length, 3);
});
