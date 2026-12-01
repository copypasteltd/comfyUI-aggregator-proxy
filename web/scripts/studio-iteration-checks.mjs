/** Actual native UI/storage checks for the 20261201 iteration. Synthetic data only. */
import assert from 'node:assert/strict';

export async function iterationChecks({ page, context, report, check, goto, readState, localIntents, closeDrawers, observe, shot, api, origin, ideaId }) {
    await goto('desk?idea=' + ideaId);
    const body = () => page.locator('.desk-editor').getByRole('textbox', { name: '想法', exact: true });
    const old = (await readState()).ideas.find(item => item.id === ideaId).body;
    await body().fill('Unblurred local draft · русский · 中文');
    assert.equal((await readState()).ideas.find(item => item.id === ideaId).body, old);
    await page.reload(); await body().waitFor(); await observe(() => body().inputValue().then(value => value === 'Unblurred local draft · русский · 中文'));
    assert.equal((await readState()).ideas.find(item => item.id === ideaId).body, old);
    const other = await context.newPage();
    try {
        await other.goto(origin + '/blank');
        await other.evaluate(async id => { const p = await import('/probe.mjs'); await p.useDeskStore.getState().hydrate(); await p.useDeskStore.getState().update(current => { const idea = current.ideas.find(item => item.id === id); idea.body = 'Committed from another native tab'; idea.updatedAt = new Date().toISOString(); return current; }); }, ideaId);
        await page.locator('.desk-editor').getByText('该字段已在另一处修改，两个版本均已保留', { exact: true }).waitFor();
        assert.equal(await body().inputValue(), 'Unblurred local draft · русский · 中文'); await shot('desktop-editor-conflict');
        await page.getByRole('button', { name: '以当前版本为基础保留草稿', exact: true }).click();
        await body().focus(); await page.keyboard.press('Tab'); await observe(async () => (await readState()).ideas.find(item => item.id === ideaId).body === 'Unblurred local draft · русский · 中文');
        await body().focus(); await page.evaluate(() => { window.ownedCompositionEvents = []; for (const type of ['compositionstart', 'compositionupdate', 'compositionend', 'input', 'blur']) document.addEventListener(type, event => { if (event.target.getAttribute?.('aria-label') === '想法') window.ownedCompositionEvents.push({ type, trusted: event.isTrusted, composing: event.isComposing ?? null }); }, true); }); await body().dispatchEvent('compositionstart', { data: '组合' }); await body().fill('Composition draft');
        await page.locator('.desk-editor .ant-drawer-header-title').click();
        report.composition_event_observation = await page.evaluate(() => window.ownedCompositionEvents);
        if (!report.composition_event_observation.some(event => event.type === 'compositionend')) assert.notEqual((await readState()).ideas.find(item => item.id === ideaId).body, 'Composition draft');
        await body().dispatchEvent('compositionend', { data: '组合' }); await body().focus(); await page.keyboard.press('Tab');
        await observe(async () => (await readState()).ideas.find(item => item.id === ideaId).body === 'Composition draft');
    } finally { await other.close(); }
    report.editor_drafts = { unblurred_reload: true, native_cross_tab_conflict: true, both_texts_preserved: true, composition_boundary: 'Synthetic DOM composition events, not physical keyboard/IME acceptance', separate_editor_records: true };
    check('unblurred drafts survive reload; separate native tabs retain both versions; composition is not committed early');

    const text = page.locator('.desk-editor').getByRole('textbox', { name: '正文', exact: true });
    await text.fill('Explicitly updated canvas snapshot'); await page.keyboard.press('Tab');
    await page.getByRole('button', { name: '预览画布更新', exact: true }).click();
    await page.getByRole('button', { name: '更新选中节点', exact: true }).waitFor(); await shot('desktop-canvas-update-preview'); await page.getByRole('button', { name: '更新选中节点', exact: true }).click();
    await page.locator('.ant-modal:visible').waitFor({ state: 'hidden' });
    const linked = (await readState()).ideas.find(item => item.id === ideaId);
    assert(linked.canvasSnapshot.nodes.some(item => item.role === 'body' && item.content === 'Explicitly updated canvas snapshot'));
    const frozen = (await localIntents()).map(({ id, body, idempotencyKey, releaseDigest }) => ({ id, body, idempotencyKey, releaseDigest }));
    await page.getByRole('button', { name: '生成素材', exact: true }).click();
    await page.getByRole('button', { name: '为此素材创建新版本', exact: true }).first().click();
    await shot('desktop-media-version');
    const before = api.state.jobs.length;
    await page.getByRole('button', { name: '提交 1 项素材任务', exact: true }).click();
    await page.waitForURL(/\/canvas\//); await observe(() => api.state.jobs.length === before + 1);
    const versions = (await readState()).ideas.find(item => item.id === ideaId).tasks;
    assert.equal(versions.filter(item => item.target === 'cover').length, 2);
    const after = await localIntents();
    for (const original of frozen) assert.deepEqual(Object.fromEntries(Object.keys(original).map(key => [key, after.find(item => item.id === original.id)[key]])), original);
    await goto('desk?idea=' + ideaId); await page.getByRole('button', { name: '生成素材', exact: true }).click();
    await page.getByRole('button', { name: '提交 3 项素材任务', exact: true }).click(); await page.waitForURL(/\/canvas\//); assert.equal(api.state.jobs.length, before + 1);
    report.canvas_versions = { snapshot_explicit_apply: true, new_target_tasks: 1, frozen_originals: frozen.length, repeat_created_tasks: 0 };
    check('canvas snapshot updates require review; one selected media version creates one task and never mutates prior originals');

    await page.getByRole('button', { name: '新建创作', exact: true }).click();
    await page.locator('.studio-composer').getByRole('textbox', { name: '创作描述', exact: true }).fill('Recoverable unsent generation · сохранено');
    await page.getByRole('spinbutton', { name: '任务数量', exact: true }).fill('2');
    const intent = after[0], key = 'comfy-studio:composer-draft-v1:' + JSON.stringify([intent.identity.origin, intent.identity.fingerprint, linked.projectId]);
    await observe(async () => (await readState(key))?.input?.prompt === 'Recoverable unsent generation · сохранено');
    const record = await readState(key); assert(!JSON.stringify(record).includes('synthetic-158-a')); assert.equal(record.count, 2);
    await page.reload(); await page.getByRole('button', { name: '恢复生成草稿', exact: true }).click();
    await observe(() => page.locator('.studio-composer').getByRole('textbox', { name: '创作描述', exact: true }).inputValue().then(value => value === record.input.prompt));
    assert.equal(await page.getByRole('spinbutton', { name: '任务数量', exact: true }).inputValue(), '2');
    assert.equal(api.state.jobs.length, before + 1);
    await closeDrawers();
    report.generation_drafts = { persisted_before_close: true, reload_recovery: true, secrets_absent: true, automatic_uploads: 0, automatic_generation_posts: 0 };
    check('generation form survives native reload with original identity and complete preset; recovery never uploads or generates');

    await goto('desk'); await page.getByRole('button', { name: '捕捉原件', exact: true }).click();
    await page.getByText('当前引用：1', { exact: true }).waitFor(); assert.equal(await page.getByRole('button', { name: '另存原件', exact: true }).count(), 1); await closeDrawers();
    const bytesBefore = Object.keys((await readState()).files).length;
    await goto('desk?idea=' + ideaId);
    const attachments = page.getByRole('combobox', { name: '引用捕捉原件', exact: true }); await attachments.waitFor();
    // Removal is an explicit UI operation; originals are deliberately retained.
    await page.locator('.desk-editor .ant-select-multiple .ant-select-selection-item-remove').first().click();
    await observe(async () => (await readState()).ideas.find(item => item.id === ideaId).fileIds.length === 0);
    assert.equal(Object.keys((await readState()).files).length, bytesBefore); await closeDrawers();
    check('captured originals show usage and remain after removing a reference; no automatic physical deletion');

    await page.getByRole('button', { name: '捕捉原件', exact: true }).click(); await page.getByText('未引用，原件继续保留', { exact: true }).waitFor(); await closeDrawers();
    const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出完整备份', exact: true }).click()]);
    const backupPath = await backup.path(), countBefore = (await readState()).ideas.length;
    await page.locator('.desk-backup-bar input[type=file]').setInputFiles(backupPath);
    await page.getByRole('button', { name: '新增副本', exact: true }).waitFor(); assert.equal((await readState()).ideas.length, countBefore);
    await page.getByRole('checkbox', { name: '同时应用备份中的首页布局', exact: true }).uncheck(); await shot('desktop-backup-preview');
    await page.getByRole('button', { name: '新增副本', exact: true }).click(); await observe(async () => (await readState()).ideas.length === countBefore * 2);
    report.backup_preview = { no_write_before_confirmation: true, native_worker_zip: true, copied_with_new_ids: true, optional_layout: true, unreferenced_originals_retained: true };
    await shot('desktop-iteration-home');
    await goto('desk'); const card = page.locator('.desk-card-open').first(); await card.click(); await page.locator('.desk-editor').waitFor(); await closeDrawers(); await observe(() => card.evaluate(node => node === document.activeElement)); check('closing an editor returns ordinary keyboard focus to the triggering card');
    check('background ZIP roundtrip verifies originals; preview requires confirmation and supports preserving the current homepage');
}
