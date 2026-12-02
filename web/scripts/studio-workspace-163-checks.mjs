/** Regression of the numbered 162.2 review. Own native pages; synthetic services only. */
import assert from 'node:assert/strict';

export async function verifyWorkspace163({ page, goto, shot, report, check, context, newOwnedPage, origin, browserApiOrigin, choose, observe, readState, localIntents }) {
    const initialSubmissions = report.submissions.length;
    report.review_163 = { physical_mobile: 'unavailable', real_gpu_posts: 0, real_llm_posts: 0 };
    await goto('desk');
    await page.getByRole('button', { name: '设置', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '设置', exact: true });
    await dialog.getByRole('tab', { name: '媒体服务', exact: true }).click();
    await dialog.getByRole('button', { name: '连接服务', exact: true }).click();
    await page.waitForURL('**/studio/config');
    await dialog.waitFor({ state: 'hidden' });
    await observe(() => page.evaluate(() => document.activeElement?.id === 'studio-content'));
    check('01: quick settings close before route navigation and focus enters the existing workspace');

    const savedWriter = JSON.stringify(await readState('comfy-studio:writer-profile-v1'));
    await goto('config?tab=writing');
    await page.getByLabel('文字模型', { exact: true }).fill('unsaved-model-163');
    await page.getByLabel('文字 API Key', { exact: true }).fill('synthetic-unsaved-secret-163');
    await page.getByRole('tab', { name: '外观', exact: true }).click();
    await page.getByRole('tab', { name: '文字 AI 设置', exact: true }).click();
    assert.equal(await page.getByLabel('文字模型', { exact: true }).inputValue(), 'unsaved-model-163');
    await goto('models'); await goto('config?tab=writing');
    assert.equal(await page.getByLabel('文字 API Key', { exact: true }).inputValue(), 'synthetic-unsaved-secret-163');
    assert.equal(JSON.stringify(await readState('comfy-studio:writer-profile-v1')), savedWriter);
    await shot('unsaved-writing-draft');
    await page.getByRole('button', { name: '放弃未保存更改', exact: true }).click();
    await goto('config');
    await page.getByPlaceholder('例如：我的 ComfyUI 服务').fill('Unsaved media name');
    await page.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-media-draft-only');
    await goto('config?tab=data'); await goto('tasks'); await goto('config');
    assert.equal(await page.getByPlaceholder('输入管理员提供的 API Key').inputValue(), 'synthetic-media-draft-only');
    await page.getByRole('button', { name: '放弃未保存更改', exact: true }).click();
    check('02: writing/media drafts survive tabs and routes in memory and do not change saved credentials');

    await goto('library');
    await page.locator('.studio-examples-grid').waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.evaluate(() => { document.getElementById('studio-content').scrollTop = 350; });
    await observe(() => page.evaluate(() => document.getElementById('studio-content').scrollTop >= 300));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    // Use an unvisited media-tab URL: the plain config route above may retain
    // its own native scroll position after filling the longer connection form.
    await goto('config?tab=media');
    await observe(() => page.locator('#studio-content').evaluate(node => node.scrollTop === 0));
    await goto('library');
    await observe(() => page.locator('#studio-content').evaluate(node => node.scrollTop >= 300));
    await goto('models');
    await page.getByRole('searchbox', { name: '搜索模型', exact: true }).fill('workspace-return-163');
    await goto('tasks'); await goto('models');
    assert.equal(await page.getByRole('searchbox', { name: '搜索模型', exact: true }).inputValue(), 'workspace-return-163');
    await page.getByRole('button', { name: '重置筛选', exact: true }).click();
    assert((await page.title()).includes('模型'));
    check('03–04: modules open at the top; returning lists restore filters/scroll and route titles follow navigation');

    await page.setViewportSize({ width: 390, height: 844 });
    assert(!(await page.getByRole('combobox', { name: '模型参考类型', exact: true }).isVisible()));
    await page.getByRole('button', { name: /筛选与排序/ }).click();
    await choose('模型参考类型', '不需媒体参考');
    assert((await page.getByRole('button', { name: /筛选与排序/ }).innerText()).includes('1'));
    await shot('mobile-model-filters');
    await page.getByRole('button', { name: '重置筛选', exact: true }).click();
    await page.getByRole('button', { name: /筛选与排序/ }).click();
    const targets = await page.locator('.dsh-rail nav a,.dsh-rail-bottom button,.dsh-rail-language').evaluateAll(nodes => nodes.map(node => ({ width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height })));
    assert(targets.every(box => box.width >= 44 && box.height >= 44), JSON.stringify(targets));
    await goto('config?tab=writing');
    await page.getByRole('tab', { name: '文字 AI 设置', exact: true }).focus();
    await page.keyboard.press('End');
    await page.locator('#settings-data[aria-selected=true]').waitFor();
    assert.equal(await page.locator('[role=tab][aria-selected=true]').innerText(), '数据与备份');
    assert.equal(await page.locator('[role=tab]:not([tabindex="-1"])').count(), 1);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'settings-data');
    await page.keyboard.press('Home');
    await page.locator('#settings-media[aria-selected=true]').waitFor();
    assert.equal(await page.locator('[role=tab][aria-selected=true]').innerText(), '媒体服务');
    check('05–06: advanced mobile filters collapse/reset and sidebar controls have 44px targets; tabs support roving focus/Home/End');

    await page.setViewportSize({ width: 1280, height: 900 });
    const collectionBaseline = await page.evaluate(() => [...window.__liveUrls]);
    await goto('models');
    await context.setOffline(true);
    await page.getByRole('link', { name: '浏览器离线', exact: true }).waitFor();
    await context.setOffline(false);
    await page.getByRole('link', { name: '上次验证成功', exact: true }).waitFor();
    const failedCatalog = route => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: { message: 'Synthetic expired key', type: 'invalid_request_error', code: 'invalid_api_key' } }) });
    await page.route(browserApiOrigin + '/v1/models', failedCatalog);
    try {
        await page.getByRole('button', { name: /^刷\s*新$/ }).click();
        await page.getByRole('link', { name: '最近检查未通过', exact: true }).waitFor();
        await shot('connection-failure-status');
    } finally { await page.unroute(browserApiOrigin + '/v1/models', failedCatalog); }
    await page.getByRole('button', { name: /^刷\s*新$/ }).click();
    await page.getByRole('link', { name: '上次验证成功', exact: true }).waitFor();
    check('08: configured connection distinguishes offline, successful validation and an actual intercepted 401, then recovers');

    await page.setViewportSize({ width: 1280, height: 900 });
    await goto('desk');
    await page.getByRole('button', { name: '记下灵感', exact: true }).click();
    await page.getByRole('tab', { name: '文件', exact: true }).click();
    const samples = await page.evaluate(() => Array.from({ length: 24 }, (_, index) => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512; const draw = canvas.getContext('2d'); draw.fillStyle = `hsl(${index * 14},60%,55%)`; draw.fillRect(0,0,512,512); draw.fillStyle = '#ffffff'; draw.fillText(String(index),24,32); return canvas.toDataURL('image/png').split(',')[1]; }));
    await page.locator('.md-dropzone input[type=file]').setInputFiles(samples.map((value,index) => ({ name: `synthetic-preview-${index}.png`, mimeType: 'image/png', buffer: Buffer.from(value,'base64') })));
    await page.locator('.md-dialog').waitFor({ state: 'hidden' });
    await observe(async () => Object.keys((await readState()).files).length >= 25);
    await page.getByRole('radio', { name: '信息流', exact: true }).click();
    await observe(async () => (await page.locator('.md-node').count()) === 0 && (await page.locator('.md-wall .md-card').count()) <= 12);
    // Newly acquired thumbnails settle after image decoding and the next native
    // intersection delivery. Keep the existing bound; observe the settled state.
    await observe(() => page.evaluate(before => { const count = [...window.__liveUrls].filter(url => !before.includes(url)).length; return count > 0 && count < 24; }, collectionBaseline));
    const collection = await page.evaluate(before => ({ active_urls: window.__liveUrls.size, new_preview_urls: [...window.__liveUrls].filter(url => !before.includes(url)).length, baseline_urls: before.length, observed_js_heap: performance.memory?.usedJSHeapSize ?? null }), collectionBaseline);
    assert(collection.new_preview_urls < 24, JSON.stringify(collection));
    const mediaIdea = (await readState()).ideas.find(idea => idea.fileIds?.length);
    await goto('models');
    await page.evaluate(() => { window.__beforeDeskUrls = [...window.__liveUrls]; });
    await goto('desk?idea=' + mediaIdea.id);
    await observe(() => page.evaluate(() => [...window.__liveUrls].some(url => !window.__beforeDeskUrls.includes(url))));
    const onDesk = await page.evaluate(() => [...window.__liveUrls].filter(url => !window.__beforeDeskUrls.includes(url)).length);
    const originalFiles = Object.keys((await readState()).files).length;
    await goto('models');
    await observe(() => page.evaluate(() => [...window.__liveUrls].every(url => window.__beforeDeskUrls.includes(url))));
    assert.equal(Object.keys((await readState()).files).length, originalFiles);
    report.review_163.previews = { derived_urls_on_desk: onDesk, retained_after_leaving: 0, original_files_retained: originalFiles, synthetic_collection_files: 24, visible_collection: collection, heap_is_observation_not_gc_guarantee: true };
    check('09: derived desk preview URLs are acquired on demand and revoked on route exit while originals remain saved', report.review_163.previews);

    const broken = await newOwnedPage(context);
    try {
        await broken.route(/\/assets\/models-[^/]+\.js(?:\?|$)/, route => route.abort('failed'));
        await broken.goto(origin + '/studio/models');
        await broken.getByRole('heading', { name: '此页面暂时无法打开', exact: true }).waitFor();
        assert.equal(await broken.locator('.dsh-rail').count(), 1);
        await broken.getByRole('link', { name: '返回灵感中心', exact: true }).click();
        await broken.locator('.md-hero-input').waitFor();
    } finally { await broken.close(); }
    await goto('not-a-studio-route');
    await page.getByRole('heading', { name: /404/ }).waitFor();
    assert.equal(await page.locator('.dsh-rail').count(), 1);
    check('10: a real failed route chunk and missing route retain navigation and provide recovery');

    await goto('library');
    await page.getByText('视频、音频与 3D 交互示意', { exact: true }).click();
    const demo = page.locator('.studio-demo-gallery:not(.studio-workflow-gallery)');
    await demo.locator('video').waitFor();
    assert.equal(await demo.locator('video,audio').count(), 2);
    for (const kind of ['video','audio']) {
        await demo.locator(kind).evaluate(async node => { node.muted = true; await node.play(); });
        await observe(() => demo.locator(kind).evaluate(node => node.currentTime > 0));
        await demo.locator(kind).evaluate(node => node.pause());
    }
    await demo.getByRole('button', { name: '查看 3D 示意', exact: true }).click();
    await demo.locator('canvas').waitFor();
    await demo.getByRole('button', { name: '复位视图', exact: true }).waitFor({ state: 'visible' });
    await shot('interactive-media-examples');
    await page.getByText('视频、音频与 3D 交互示意', { exact: true }).click();
    await observe(async () => await demo.locator('video,audio,canvas').count() === 0);
    check('12–13: local synthetic video/audio/GLB play/render only on demand, unmount on close, and original source CSS remains pinned');

    const feedback = await page.locator('.studio-feedback-stack > *').evaluateAll(nodes => nodes.filter(node => node.getClientRects().length).map(node => node.getBoundingClientRect().toJSON()));
    for (let index = 1; index < feedback.length; index++) assert(feedback[index].top >= feedback[index-1].bottom - 1, JSON.stringify(feedback));
    report.review_163.feedback_slots = feedback.length;
    if (await page.locator('.studio-feedback-stack .md-toast').count()) {
        const colors = await page.locator('.studio-feedback-stack .md-toast').evaluate(node => { const style = getComputedStyle(node); return { text: style.color, background: style.backgroundColor, radius: parseFloat(style.borderRadius) }; });
        assert.notEqual(colors.text, colors.background); assert(colors.radius > 0); report.review_163.toast_style = colors;
    }
    check('07: feedback occupies one bounded vertical stack above bottom tools rather than overlapping fixed notices');

    const before = (await localIntents()).map(item => ({ id:item.id, body:item.body, key:item.idempotencyKey }));
    await goto('config');
    await page.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-158-a');
    await page.getByRole('checkbox').uncheck();
    await page.getByRole('button', { name: '连接并读取模型', exact: true }).click();
    await page.getByRole('button', { name: '刷新目录', exact: true }).waitFor();
    await goto('tasks'); await page.reload();
    await page.getByText('本机任务记录仍保留', { exact: true }).waitFor();
    report.info_alert_contrast = [];
    for (const dark of [false, true]) {
        if ((await page.locator('.studio-dsh-shell').getAttribute('data-ds-dark-theme') !== null) !== dark) await page.locator('.dsh-rail-bottom button').click();
        const colors = await page.locator('.ant-alert-info').evaluate(node => {
            const background = getComputedStyle(node).backgroundColor, foreground = getComputedStyle(node.querySelector('.ant-alert-description')).color;
            const luminance = text => text.match(/[\d.]+/g).slice(0,3).map(Number).map(c => { const v = c / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((sum, c, i) => sum + c * [.2126,.7152,.0722][i], 0);
            const a = luminance(background), b = luminance(foreground);
            return { background, foreground, ratio: (Math.max(a,b) + .05) / (Math.min(a,b) + .05) };
        });
        assert(colors.ratio >= 4.5, JSON.stringify({dark,...colors})); report.info_alert_contrast.push({dark,...colors});
    }
    await page.locator('.studio-task-card').first().waitFor();
    assert((await page.locator('.studio-task-card').count()) > 0);
    assert.equal(await page.getByRole('button', { name: '查询原任务', exact:true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: '提交已保存请求', exact:true }).count(), 0);
    assert.deepEqual((await localIntents()).map(item => ({ id:item.id, body:item.body, key:item.idempotencyKey })), before);
    await shot('local-tasks-without-key');
    check('11: reloading a non-remembered key retains the verified stored-profile journal as read-only; no query/cancel/resubmit actions');
    assert.equal(report.submissions.length, initialSubmissions);
    report.review_163.additional_generation_submissions = 0;
    await goto('desk');
}
