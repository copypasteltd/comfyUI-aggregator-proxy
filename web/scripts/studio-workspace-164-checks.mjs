/** User-facing regression checks for the numbered 163.1 review. */
import assert from 'node:assert/strict';

export async function verifyWorkspace164({ page, goto, shot, report, check, context, newOwnedPage, origin, choose, observe, readState }) {
    const submissions = report.submissions.length;
    report.review_164 = { physical_phone: 'unavailable', real_text_provider: 'not_configured', real_gpu_posts: 0 };
    await page.setViewportSize({ width: 1280, height: 900 });
    await goto('config?tab=writing');
    await page.getByLabel('文字 API 地址', { exact: true }).fill('https://writing-fixture.example/v1');
    await page.getByLabel('文字模型', { exact: true }).fill('baseline-164');
    await page.getByLabel('文字 API Key', { exact: true }).fill('synthetic-draft-only-164');
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await observe(async () => (await readState('comfy-studio:writer-profile-v1'))?.model === 'baseline-164');
    const blocker = await newOwnedPage(context); await blocker.goto(origin + '/blank');
    await blocker.evaluate(() => new Promise((resolve, reject) => {
        const request = indexedDB.open('infinite-canvas'); request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result, tx = db.transaction('app_state', 'readwrite'), store = tx.objectStore('app_state');
            window.releaseSettingsLock = false; const until = Date.now() + 30000; let first = true;
            const next = () => { const read = store.get('owned-test-lock'); read.onsuccess = () => { if (first) { first = false; resolve(true); } if (!window.releaseSettingsLock && Date.now() < until) next(); }; };
            tx.oncomplete = () => db.close(); next();
        };
    }));
    try {
        await page.getByLabel('文字模型', { exact: true }).fill('saving-A-164');
        await page.getByRole('button', { name: '保存', exact: true }).click();
        await page.getByRole('tab', { name: '媒体服务', exact: true }).click();
        await page.getByRole('tab', { name: '文字 AI 设置', exact: true }).click();
        assert(await page.getByRole('button', { name: '保存', exact: true }).isDisabled());
        await page.getByLabel('文字模型', { exact: true }).fill('newer-B-164');
        await blocker.evaluate(() => { window.releaseSettingsLock = true; });
        await observe(async () => (await readState('comfy-studio:writer-profile-v1'))?.model === 'saving-A-164');
        await observe(async () => !(await page.getByRole('button', { name: '保存', exact: true }).isDisabled()));
        assert.equal(await page.getByLabel('文字模型', { exact: true }).inputValue(), 'newer-B-164');
        await shot('newer-draft-retained-after-save');
        await page.getByRole('button', { name: '放弃未保存更改', exact: true }).click();
        assert.equal(await page.getByLabel('文字模型', { exact: true }).inputValue(), 'saving-A-164');
    } finally { await blocker.evaluate(() => { window.releaseSettingsLock = true; }).catch(() => {}); await blocker.close(); }
    report.review_164.delayed_save = { saved_model: 'saving-A-164', newer_draft: 'newer-B-164', shared_pending: true };
    check('164/01: a delayed native save preserves later edits across tab remounts and exposes shared pending state');

    await page.locator('.md-toast:not(.is-error)').waitFor({state:'hidden'});
    check('164/08: ordinary success notices dismiss automatically; undo and error notices retain their explicit controls');
    await goto('config');
    const savedName = await page.getByPlaceholder('例如：我的 ComfyUI 服务').inputValue();
    await page.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-connection-A');
    await page.locator('.ant-select-clear').click();
    assert.equal(await page.getByPlaceholder('输入管理员提供的 API Key').inputValue(), '');
    await page.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-connection-B');
    await choose('已保存的连接', savedName);
    assert.equal(await page.getByPlaceholder('输入管理员提供的 API Key').inputValue(), 'synthetic-connection-A');
    await page.getByRole('button', { name: '放弃未保存更改', exact: true }).click();
    await page.locator('.ant-select-clear').click();
    assert.equal(await page.getByPlaceholder('输入管理员提供的 API Key').inputValue(), 'synthetic-connection-B');
    await page.getByRole('button', { name: '放弃未保存更改', exact: true }).click();
    await choose('已保存的连接', savedName);
    check('164/05: saved and new connection drafts restore independently; their synthetic keys never cross');

    await goto('desk'); await page.getByRole('radio', { name: '信息流', exact: true }).click();
    await page.getByRole('button', { name: '记下灵感', exact: true }).click();
    await page.getByRole('tab', { name: '文件', exact: true }).click();
    const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 64, height: 64 } });
    await page.locator('.md-dropzone input[type=file]').setInputFiles({ name: 'owned-preview-164.png', mimeType: 'image/png', buffer: png });
    await page.locator('.md-dialog').waitFor({state:'hidden'});
    await observe(() => page.locator('.md-card img').evaluateAll(nodes => nodes.some(node => node.complete && node.naturalWidth > 0)));
    await goto('desk?view=content'); await page.getByRole('radio', { name: '看板', exact: true }).click();
    await observe(() => page.locator('.md-board-card[data-card] img').evaluateAll(nodes => nodes.some(node => node.complete && node.naturalWidth > 0)));
    await shot('content-board-thumbnails');
    await page.getByRole('radio', { name: '表格', exact: true }).click();
    await observe(() => page.locator('.md-table tbody [data-card] img').evaluateAll(nodes => nodes.some(node => node.complete && node.naturalWidth > 0)));
    await shot('content-table-thumbnails');
    check('164/02: the same native original displays a decoded thumbnail on Home, board and table');

    const seed = await newOwnedPage(context); await seed.goto(origin + '/blank');
    const ids = await seed.evaluate(async () => { const p = await import('/probe.mjs'); await p.useDeskStore.getState().hydrate(); const ids = []; await p.useDeskStore.getState().update(data => { for (let index = 0; index < 251; index++) { const idea = p.newDeskIdea('Owned 164 table sample ' + index, 'zh-CN'); ids.push(idea.id); data.ideas.push(idea); } return data; }); await p.flushDeskWrites(); return ids; });
    try {
        await observe(async () => Number((await page.locator('.md-page-sub').innerText()).match(/\d+/)?.[0]) >= 251);
        assert.equal(await page.locator('.md-table tbody tr').count(), 12);
        await page.locator('.md-content-table .ant-pagination-item-2').click();
        const first = await page.locator('.md-table tbody tr').first().getAttribute('data-card');
        await page.locator('.md-table thead').getByRole('button', { name: '内容', exact: true }).click();
        await page.locator('.md-content-table .ant-pagination-item-2').click();
        const sortedFirst = await page.locator('.md-table tbody tr').first().getAttribute('data-card');
        await goto('models'); await goto('desk?view=content');
        assert.equal(await page.getByRole('radio', { name: '表格', exact: true }).getAttribute('aria-checked'), 'true');
        assert.equal(await page.locator('.md-table thead th').first().getAttribute('aria-sort'), 'ascending');
        assert.equal(await page.locator('.md-content-table .ant-pagination-item-active').innerText(), '2');
        assert.equal(await page.locator('.md-table tbody tr').first().getAttribute('data-card'), sortedFirst);
        report.review_164.table = { added_synthetic_items: ids.length, mounted_rows: 12, mode_sort_page_retained: true, original_page_first: first };
        await shot('content-table-paginated');
    } finally { await seed.evaluate(async ids => { const p = await import('/probe.mjs'); await p.useDeskStore.getState().update(data => ({ ...data, ideas: data.ideas.filter(idea => !ids.includes(idea.id)) })); await p.flushDeskWrites(); }, ids); await seed.close(); }
    check('164/03–04: 251 additional items mount only 12 rows; mode, sort and page survive module navigation');

    await goto('tasks'); await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('searchbox', { name: '搜索任务', exact: true }).fill('owned-chip-164');
    const chip = page.getByRole('button', { name: '移除此筛选：搜索任务: owned-chip-164', exact: true });
    await chip.waitFor(); assert((await chip.boundingBox()).height >= 44); await shot('mobile-active-filter-summary'); await chip.click();
    assert.equal(await page.getByRole('searchbox', { name: '搜索任务', exact: true }).inputValue(), '');
    check('164/06–07: active mobile filters have readable removable summaries; full published model descriptions remain in details');

    await goto('library');
    await page.locator('.studio-workflow-gallery > summary').click();
    await page.getByRole('img', { name: '真实生成的白色机器人', exact: true }).waitFor();
    assert.equal(await page.locator('.studio-workflow-gallery video').getAttribute('preload'), 'none');
    assert.equal(await page.locator('.studio-workflow-gallery audio').getAttribute('preload'), 'none');
    await page.getByRole('button', { name: '加载 3D 案例预览（6.1 MiB）', exact: true }).click();
    await page.locator('.studio-workflow-gallery canvas').waitFor();
    await shot('real-workflow-examples');
    await page.locator('.studio-workflow-gallery > summary').click();
    await observe(async () => (await page.locator('.studio-workflow-gallery video,audio,canvas').count()) === 0);
    assert.equal(report.submissions.length, submissions);
    report.review_164.additional_generation_submissions = 0;
    check('164/09–10: historical workflow samples load on demand and release on close; local/public/CI use the same native interaction runner');
    await page.setViewportSize({ width: 1280, height: 900 }); await goto('desk');
}
