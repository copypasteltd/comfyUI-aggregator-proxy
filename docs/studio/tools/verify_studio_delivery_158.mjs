/** Native 158 acceptance. All jobs, keys, uploads and streaming bytes are synthetic. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { launchStudioWebBrowser, webEngine } from './studio_web_browser.mjs';
import { acceptanceApi } from './studio_acceptance_api.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const relative = (file) => path.relative(root, file).replaceAll('\\', '/');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const buildFile = path.resolve(root, process.argv[2]), build = JSON.parse(await readFile(buildFile, 'utf8'));
assert(build.passed && build.source_before === build.source_after);
const clean = build.clean_install_reused ? JSON.parse(await readFile(path.resolve(root, build.clean_install_reused.file), 'utf8')) : build;
const web = path.join(root, clean.private_logs, 'repository/web'), dist = path.join(web, 'dist'), require = createRequire(path.join(web, 'package.json'));
const fixture = JSON.parse(await readFile(path.join(web, 'tests/fixtures/catalog-154.json'), 'utf8'));
const stamp = webEngine + '-' + new Date().toISOString().replaceAll(/[:.]/g, '-');
const temporary = path.join(root, '.local/studio158', stamp), media = path.join(root, 'docs/media/studio-158', stamp);
await mkdir(temporary, { recursive: true }); await mkdir(media, { recursive: true });
const report = { passed: false, build_report: relative(buildFile), source_sha256: build.source_after, scope: 'Native browser; synthetic HTTP API and jobs; actual v5 IndexedDB, uploads, cancellation and byte-verified streaming. Not GPU or physical-device acceptance.', checks: [], submissions: [], performance: [], screenshots: [], page_errors: [], forbidden_requests: [], cleanup: {}, virtualization_used: false };
const check = (name, detail = true) => { report.checks.push({ name, detail }); console.log(JSON.stringify({ check: name })); };
const validators = new Map(), Ajv = require('ajv/dist/2020').default;
const validate = (schema, value) => { const key = JSON.stringify(schema); if (!validators.has(key)) validators.set(key, new Ajv({ strict: false, validateFormats: false }).compile(schema)); return validators.get(key)(value); };
await require('esbuild').build({ stdin: { contents: 'export * from "./src/services/aggregator-journal"; export * from "./src/services/studio-documents"; export * from "./src/services/aggregator-engine"; export {rawJournalTransaction} from "./src/services/studio-journal-db"; export {useStudioStore} from "./src/stores/use-studio-store"; export {AggregatorClient,identityFingerprint,blobHash} from "./src/services/api/aggregator/client"; export {receiveStudioContent} from "./src/services/studio-transfer";', resolveDir: web }, bundle: true, platform: 'browser', format: 'esm', define: { 'import.meta.env.VITE_STUDIO_MODE': '"managed"' }, outfile: path.join(temporary, 'probe.mjs'), logLevel: 'warning' });
let api, server, browser, context, page, origin, video;
const pages = [], contexts = [];
const image = fixture.models.find((model) => model.usage.task_type === 'text_to_image' && model.usage.presets.length > 1);
const edit = fixture.models.find((model) => model.usage.task_type === 'image_to_image');
assert(image && edit);
async function verifyStatic() { for (const [file, hash] of Object.entries(build.static_artifact_sha256)) assert.equal(sha(await readFile(path.join(dist, file))), hash); }
async function shot(name) { const file = path.join(media, name + '.png'); await page.screenshot({ path: file, animations: 'disabled' }); report.screenshots.push({ file: relative(file), sha256: sha(await readFile(file)) }); }
async function observe(condition) { const until = Date.now() + 20000; do { if (await condition()) return; await new Promise((resolve) => setTimeout(resolve, 50)); } while (Date.now() < until); assert.fail('Acceptance observation did not complete within the existing 20s observation bound'); }
async function goto(route) { await page.goto(origin + '/studio/' + route); await page.locator('.studio-shell').waitFor(); }
async function choose(name, option) { const control = page.getByRole('combobox', { name, exact: true }); await control.click(); if ((await control.getAttribute('readonly')) === null) await control.fill(option); await page.locator('.ant-select-dropdown:visible').getByText(option, { exact: true }).last().click(); await page.locator('.ant-select-dropdown:visible').waitFor({ state: 'hidden' }); }
async function connect(key) { await goto('config'); await page.getByPlaceholder('https://gen.sub2share.xyz').fill(api.origin); await page.getByPlaceholder('输入管理员提供的 API Key').fill(key); await page.getByRole('checkbox').check(); await page.evaluate(() => new Promise(requestAnimationFrame)); await page.getByRole('button', { name: '连接并读取模型', exact: true }).click(); await page.getByRole('button', { name: '刷新目录', exact: true }).waitFor(); const stored = await page.evaluate(async () => new Promise((resolve, reject) => { const request = indexedDB.open('comfy-aggregator-studio'); request.onerror = () => reject(request.error); request.onsuccess = () => { const db = request.result, tx = db.transaction('profiles'), read = tx.objectStore('profiles').get('connections'); read.onsuccess = () => resolve(read.result.profiles.some((profile) => profile.id === read.result.activeProfileId && Boolean(profile.savedKey))); tx.oncomplete = () => db.close(); }; })); assert(stored, 'Explicit remember checkbox must persist the connected profile before navigation'); }
async function uploads() { return page.evaluate(async () => { const p = await import('/probe.mjs'); return Promise.all((await p.journalList('uploads')).map(async ({ blob, ...record }) => ({ ...record, blob_sha256: await p.blobHash(blob) }))); }); }
async function openDraft(model) { await goto('canvas/acceptance158?model=' + encodeURIComponent(model.id)); await page.getByRole('textbox', { name: '创作描述', exact: true }).waitFor(); await page.getByRole('textbox', { name: '创作描述', exact: true }).fill('原请求保留 · 合成验收 ' + model.usage.task_type); }
async function stageReference() {
    const list = JSON.parse(await readFile(path.join(root, 'docs/research/studio-implementation/Web-migration-fixtures-148.json'), 'utf8')).fixtures;
    const input = list.find((item) => item.mime_type === 'image/png'); const bytes = await readFile(path.join(root, input.file)); assert.equal(sha(bytes), input.sha256);
    const count = (await uploads()).length;
    await page.locator('.studio-composer input[type=file]').first().setInputFiles({ name: 'synthetic-reference.png', mimeType: 'image/png', buffer: bytes });
    await observe(async () => (await uploads()).length === count + 1); await page.getByRole('button', { name: /^提交 1 项生成任务$/ }).waitFor();
    await observe(async () => await page.getByRole('button', { name: /^提交 1 项生成任务$/ }).isEnabled());
}
const submitButton = () => page.getByRole('button', { name: /^提交 1 项生成任务$/ });
try {
    await verifyStatic(); api = await acceptanceApi(fixture, report, validate);
    server = createServer(async (req, res) => {
        try {
            const pathname = decodeURIComponent(new URL(req.url, 'http://owned.invalid').pathname);
            if (pathname === '/probe.mjs') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(await readFile(path.join(temporary, 'probe.mjs'))); }
            if (pathname === '/blank') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<!doctype html><title>Owned 158 acceptance</title>'); }
            let file = path.resolve(dist, '.' + pathname.replace(/^\/studio(?=\/|$)/, '')); assert(file === dist || file.startsWith(dist + path.sep));
            if (!path.extname(pathname) || !(await stat(file).catch(() => null))?.isFile()) file = path.join(dist, 'index.html');
            res.writeHead(200, { 'Content-Type': ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' })[path.extname(file)] || 'application/octet-stream' }); res.end(await readFile(file));
        } catch { res.writeHead(404); res.end(); }
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); }); origin = 'http://127.0.0.1:' + server.address().port;
    browser = await launchStudioWebBrowser({ root, temporary, report, args: webEngine === 'chromium' ? ['--enable-precise-memory-info'] : [] });
    context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: webEngine === 'chromium', locale: 'zh-CN', recordVideo: { dir: temporary, size: { width: 390, height: 844 } } }); contexts.push(context);
    await context.addCookies([{ name: 'synthetic_cookie_must_be_omitted', value: 'private', url: api.origin }]);
    await context.route('**/*', async (route) => { const url = new URL(route.request().url()); if (['http:', 'https:'].includes(url.protocol) && ![origin, api.origin].includes(url.origin)) { report.forbidden_requests.push(url.origin + url.pathname); return route.abort(); } return route.continue(); });
    page = await context.newPage(); pages.push(page); video = page.video(); page.on('pageerror', (error) => report.page_errors.push(error.message));
    await page.goto(origin + '/blank');
    await page.evaluate(async () => {
        const p = await import('/probe.mjs'); await p.initializeDocuments({ [p.documentNames[0]]: null, [p.documentNames[1]]: null });
        const doc = await p.journalGet('documents', p.documentNames[0]), now = new Date().toISOString();
        await p.saveDocument(doc.id, JSON.stringify({ version: 0, state: { projects: [{ id: 'acceptance158', title: '青柠创作 · 交付验收', createdAt: now, updatedAt: now, nodes: [], connections: [], viewport: { x: 0, y: 0, k: 1 }, backgroundMode: 'dots' }], deletedProjects: [] } }), doc.revision);
    });
    await connect('synthetic-158-a'); await goto('models'); await page.locator('.studio-model-card').first().waitFor();
    await page.getByRole('button', { name: /^收藏/ }).first().click(); await page.getByRole('checkbox', { name: '只看收藏', exact: true }).check(); await observe(async () => await page.locator('.studio-model-card').count() === 1);
    await connect('synthetic-158-b'); await goto('models'); await page.locator('.studio-model-card').first().waitFor(); await page.getByRole('checkbox', { name: '只看收藏', exact: true }).check(); await observe(async () => await page.locator('.studio-model-card').count() === 0);
    await connect('synthetic-158-a'); await goto('models'); await page.locator('.studio-model-card').first().waitFor(); await page.getByRole('checkbox', { name: '只看收藏', exact: true }).check(); await observe(async () => await page.locator('.studio-model-card').count() === 1); await page.getByRole('checkbox', { name: '只看收藏', exact: true }).uncheck();
    check('real UI favorite isolation: Key A → Key B → Key A on the same service');
    const filterModel = fixture.models[0]; await choose('任务类型', '音频 / 音乐'); await choose('模型参考类型', '不需媒体参考');
    const tag = filterModel.usage.tags[0]; if (tag) await choose('用途标签', tag);
    await page.getByLabel('搜索模型', { exact: true }).fill(filterModel.id); await observe(async () => await page.locator('.studio-model-card').count() === 1);
    await page.getByRole('combobox', { name: '筛选完整规格', exact: true }).click(); await page.locator('.ant-select-dropdown:visible .ant-select-item-option').nth(1).click(); assert.equal(await page.locator('.studio-model-card').count(), 1);
    check('combined task/reference/tag/search/exact-preset filters');
    await goto('models'); await page.locator('.studio-model-card').first().waitFor(); await page.getByRole('checkbox', { name: /^加入对比/ }).nth(0).check(); await page.getByRole('checkbox', { name: /^加入对比/ }).nth(1).check(); await page.getByRole('button', { name: '对比所选模型（2）', exact: true }).click(); await page.getByRole('region', { name: '模型能力对照表' }).waitFor();
    for (const width of [320, 390, 768]) { await page.setViewportSize({ width, height: 844 }); await observe(async () => { const box = await page.locator('.ant-drawer-content-wrapper:has(.studio-model-drawer):visible').boundingBox(); return box && box.x >= -1 && box.x + box.width <= width + 1; }); assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); assert.equal(await page.getByRole('region', { name: '模型能力对照表' }).locator('thead th').count(), 3); }
    await page.setViewportSize({ width: 390, height: 844 }); await shot('phone-model-comparison'); await page.locator('.ant-drawer:visible .ant-drawer-close').click(); await page.locator('.ant-drawer-content-wrapper:has(.studio-model-drawer):visible').waitFor({state:'hidden'}); await page.getByRole('button', { name:'切换到深色', exact:true }).click(); await page.getByRole('button', { name:'对比所选模型（2）', exact:true }).click(); await page.getByRole('region', { name:'模型能力对照表' }).waitFor(); await shot('phone-model-comparison-dark'); await page.locator('.ant-drawer:visible .ant-drawer-close').click(); await page.locator('.ant-drawer-content-wrapper:has(.studio-model-drawer):visible').waitFor({state:'hidden'}); await page.getByRole('button', { name:'切换到浅色', exact:true }).click();
    check('explicit two-model capability comparison remains contained at 320/390/768px');

    // Reachable race: refresh from model page, navigate through detail, edit a draft, then release refreshed catalog.
    await page.getByLabel('搜索模型', { exact: true }).fill(image.id); await observe(async () => await page.locator('.studio-model-card').count() === 1);
    api.state.holdModels = true; await page.getByRole('button', { name: /^刷\s*新$/ }).click(); await observe(() => api.state.pendingModels.length > 0);
    await page.locator('.studio-card-open').click(); await observe(async () => { const box = await page.locator('.ant-drawer-content-wrapper:has(.studio-model-drawer):visible').boundingBox(); return box && box.x >= -1 && box.x + box.width <= 391; }); await page.getByRole('button', { name: '用此模型新建画布', exact: true }).click();
    await page.getByRole('textbox', { name: '创作描述', exact: true }).fill('目录刷新不覆盖这段文字');
    const oldSpec = await page.getByRole('combobox', { name: '完整规格', exact: true }).evaluate((element) => element.closest('.ant-select').innerText);
    api.state.changeRelease(image.id, true); api.state.releaseModels(); await page.getByText('这个模型已更新，请核对后继续', { exact: true }).waitFor();
    assert.equal(await page.getByRole('textbox', { name: '创作描述', exact: true }).inputValue(), '目录刷新不覆盖这段文字');
    assert.equal(await page.getByRole('combobox', { name: '完整规格', exact: true }).evaluate((element) => element.closest('.ant-select').innerText), oldSpec); assert(await submitButton().isDisabled());
    await shot('phone-catalog-change'); await page.getByRole('button', { name: '确认使用当前模型', exact: true }).click(); assert(await submitButton().isEnabled());
    const updated = api.state.models.find((item) => item.id === image.id); updated.usage.presets = updated.usage.presets.filter((preset) => preset.size !== image.usage.presets[0].size); api.state.changeRelease(image.id);
    await page.getByRole('button', { name: '刷新模型目录', exact: true }).click(); await page.getByText('这个模型已更新，请核对后继续', { exact: true }).waitFor(); await page.getByRole('button', { name: '确认使用当前模型', exact: true }).click(); assert(await submitButton().isDisabled());
    await page.getByRole('combobox', { name: '完整规格', exact: true }).click(); await page.locator('.ant-select-dropdown:visible .ant-select-item-option').first().click(); assert(await submitButton().isEnabled());
    check('slow catalog refresh preserves complete preset value and prompt; explicit acknowledgement and removed-preset reselection required');

    await openDraft(edit); await stageReference(); const original = (await uploads()).at(-1);
    api.state.holdUploads = true; await submitButton().click(); await observe(() => api.state.uploads.length === 1); await page.getByRole('button', { name: '停止上传', exact: true }).click();
    await observe(async () => Boolean((await uploads()).find((item) => item.id === original.id)?.error)); assert.equal(api.state.jobs.length, 0);
    const stopped = (await uploads()).find((item) => item.id === original.id); for (const key of ['id', 'idempotencyKey', 'sha256', 'blob_sha256']) assert.equal(stopped[key], original[key]);
    await shot('phone-upload-stopped'); api.state.releaseUploads(); await observe(async () => await submitButton().isEnabled()); await submitButton().click(); await observe(() => api.state.jobs.length === 1);
    assert.equal(api.state.uploads[0].key_sha256, api.state.uploads[1].key_sha256); assert.equal(api.state.uploads[0].asset_id, api.state.uploads[1].asset_id); assert.equal((await uploads()).length, 1);
    check('stopped unknown upload keeps original record/blob/key; explicit resumption confirms same asset and creates exactly one job');

    await openDraft(edit); await stageReference();
    api.state.holdModels = true; await page.getByRole('button', { name: '刷新模型目录', exact: true }).click(); await observe(() => api.state.pendingModels.length > 0);
    api.state.holdUploads = true; await submitButton().click(); await observe(() => api.state.uploads.length === 3);
    api.state.changeRelease(edit.id); api.state.releaseModels(); await page.getByText('这个模型已更新，请核对后继续', { exact: true }).waitFor(); api.state.releaseUploads();
    await observe(async () => (await uploads()).filter((item) => item.asset).length === 2); await page.getByRole('button', { name: '确认使用当前模型', exact: true }).waitFor(); await observe(async () => await page.getByRole('button', { name: '确认使用当前模型', exact: true }).isEnabled());
    assert.equal(api.state.jobs.length, 1); await page.getByRole('button', { name: '确认使用当前模型', exact: true }).click(); await submitButton().click(); await observe(() => api.state.jobs.length === 2); assert.equal(api.state.uploads.length, 3);
    check('catalog changes during upload retain confirmed receipt, block new job, then explicit acknowledgement reuses asset');

    // Direct service calls verify the central guard independently of disabled UI controls.
    const guards = await page.evaluate(async ({ apiOrigin, fixture }) => {
        const p = await import('/probe.mjs'), client = new p.AggregatorClient(apiOrigin, 'synthetic-158-a'), identity = { profileId: 'native158', origin: client.origin, fingerprint: client.fingerprint };
        const catalog = { policy: { scopes: fixture.scopes, limits: {} }, releaseGuard: false, submissionLookup: true, models: fixture.models.map((model) => ({ ...fixture.capabilities.find((item) => item.id === model.id), usage: model.usage })) };
        p.useStudioStore.setState({ hydrated: true, activeProfileId: identity.profileId, client, catalog });
        const model = catalog.models[0], request = model.usage.example_request, now = Date.now();
        const original = { version: 1, id: 'guard-prepared', identity, projectId: 'acceptance158', nodeId: 'guard-prepared', body: JSON.stringify(request), idempotencyKey: 'synthetic-guard-original', releaseDigest: model.release.digest, stage: 'prepared', createdAt: now, updatedAt: now, output: { mediaTypes: model.usage.output.media_types, maxBytes: model.usage.output.max_bytes } };
        await p.journalPut('intents', original); let rejected = false; try { await p.submitIntent(original.id); } catch { rejected = true; }
        const after = await p.journalGet('intents', original.id);
        const known = { ...original, id: 'guard-known', stage: 'accepted', job: { id: 'job_' + 'd'.repeat(32), model: model.id, task_type: request.task_type, object: 'generation.job', status: 'queued', updated_revision: 1, created_at: Math.floor(now / 1000), artifacts: [] } }; await p.journalPut('intents', known); const refreshed = await p.refreshIntent(known.id);
        await p.journalPut('intents', { ...original, id: 'guard-unknown', stage: 'unknown' }); const unknown = await p.lookupIntent('guard-unknown');
        let newDraftRejected = false; try { await p.createIntentBatch('acceptance158', model, request, [{ nodeId: 'guard-new' }]); } catch { newDraftRejected = true; }
        return { rejected, unchanged: JSON.stringify(original) === JSON.stringify(after), known: refreshed.job.status, unknown: unknown.stage, newDraftRejected };
    }, { apiOrigin: api.origin, fixture });
    assert.deepEqual(guards, { rejected: true, unchanged: true, known: 'succeeded', unknown: 'unknown', newDraftRejected: true }); assert.equal(api.state.jobs.length, 2);
    check('service-level release guard prevents first POST without rewriting original; known-job refresh and read-only unknown lookup remain available');

    const originalUploads = await uploads();
    for (const count of [100, 1000, 5000]) {
        const sample = await page.evaluate(async ({ count, apiOrigin, model }) => {
            const p = await import('/probe.mjs'), now = Date.now(), identity = { profileId: 'native158', origin: apiOrigin, fingerprint: p.identityFingerprint(apiOrigin, 'synthetic-158-a') };
            const tasks = Array.from({ length: count }, (_, index) => { const body = JSON.stringify({ ...model.usage.example_request, input: { prompt: '性能创作 ' + (index < 26 ? Math.floor(index / 2) : index) } }); return { version: 1, id: 'perf-' + index, identity, projectId: 'acceptance158', nodeId: 'perf-node-' + index, body, idempotencyKey: 'synthetic-perf-original-' + index, releaseDigest: 'a'.repeat(64), stage: 'terminal', createdAt: now + index, updatedAt: now + index, output: { mediaTypes: model.usage.output.media_types, maxBytes: model.usage.output.max_bytes }, ...(index < 26 ? { batch: { id: 'perf-batch-' + Math.floor(index / 2), index: index % 2, total: 2 } } : {}), job: { id: 'job_' + (index + 100).toString(16).padStart(32, '0'), object: 'generation.job', model: model.id, task_type: model.usage.task_type, status: index % 2 ? 'succeeded' : 'failed', updated_revision: 1, created_at: Math.floor(now / 1000), artifacts: [] } }; });
            const start = performance.now(); await p.rawJournalTransaction(['intents'], 'readwrite', (tx, result) => { for (const task of tasks) tx.objectStore('intents').put(task); result(true); }); const seeded = performance.now();
            const loaded = (await p.journalList('intents')).filter((item) => item.id.startsWith('perf-')); const read = performance.now();
            const matches = loaded.filter((item) => JSON.parse(item.body).input.prompt.includes('性能创作 99')); const filtered = performance.now();
            return { count: loaded.length, seed_ms: seeded - start, read_ms: read - seeded, filter_ms: filtered - read, matches: matches.length };
        }, { count, apiOrigin: api.origin, model: image }); assert.equal(sample.count, count);
        const begin = Date.now(); await goto('tasks'); await page.getByRole('heading', { name: /批次概览 · 13 批/ }).waitFor(); sample.navigate_and_render_ms = Date.now() - begin;
        const batches = page.getByRole('region', { name: '批次概览', exact: true }); assert.equal(await batches.locator('article').count(), 12); await batches.locator('.ant-pagination-next button').click(); await observe(async () => await batches.locator('article').count() === 1);
        await choose('任务分组', '按状态分组'); await page.locator('.studio-task-group').first().waitFor(); const start = Date.now(); await page.mouse.wheel(0, 1400); await page.evaluate(() => new Promise(requestAnimationFrame)); sample.scroll_and_frame_ms = Date.now() - start;
        await page.getByLabel('搜索任务', { exact: true }).fill('性能创作 99'); await observe(async () => await page.locator('.studio-page > .studio-task-list article').count() <= 12); report.performance.push(sample);
    }
    check('100/1000/5000 records measured in actual v5 storage; 13 batch groups paginate 12+1; task grouping/search render bounded pages', report.performance);
    assert.deepEqual(await uploads(), originalUploads); check('long-record interactions preserve every uploaded original, receipt and idempotency key');
    await shot('phone-task-groups');

    // A genuine multi-chunk transfer. Sampling is JS heap/backing-store observation, not process RSS or a guaranteed peak.
    if (webEngine === 'chromium') {
        await page.evaluate(async ({ apiOrigin, metadata }) => {
            const p = await import('/probe.mjs'), client = new p.AggregatorClient(apiOrigin, 'synthetic-158-a'); window.__streamDone = false;
            window.__streamPromise = p.receiveStudioContent(client, metadata, undefined, async (blob) => { await p.journalPut('results', { version: 1, id: 'stream-original-158', identity: { profileId: 'native158', origin: client.origin, fingerprint: client.fingerprint }, intentId: 'synthetic-stream', metadata, blob, savedAt: Date.now() }); return { bytes: blob.size, hash: await p.blobHash(blob) }; }).then((value) => { window.__streamResult = value; }, (error) => { window.__streamError = error.message; }).finally(() => { window.__streamDone = true; });
        }, { apiOrigin: api.origin, metadata: api.state.streamMetadata });
        const cdp = await context.newCDPSession(page), samples = [];
        await observe(async () => { samples.push(await cdp.send('Runtime.getHeapUsage')); return await page.evaluate(() => window.__streamDone); });
        const streamed = await page.evaluate(() => ({ value: window.__streamResult, error: window.__streamError })); assert.equal(streamed.error, undefined); assert.equal(streamed.value.bytes, api.state.streamMetadata.bytes); assert.equal(streamed.value.hash, api.state.streamMetadata.sha256);
        report.streaming = { bytes: streamed.value.bytes, sha256: streamed.value.hash, samples: samples.length, max_observed_js_heap: Math.max(...samples.map((item) => item.usedSize)), max_observed_backing_storage: Math.max(...samples.map((item) => item.backingStorageSize || 0)), limitation: '50ms observation samples. Does not include whole-browser/process RSS; not a guaranteed peak or stream-to-disk implementation.' };
        check('64MiB native streaming SHA256, atomic IndexedDB original and sampled JS heap/backing storage', report.streaming); await cdp.detach();
    }

    await goto('config'); await page.getByRole('button', { name: '刷新目录', exact: true }).waitFor(); while (await page.getByRole('button', {name:'关闭提示',exact:true}).count()) await page.getByRole('button', {name:'关闭提示',exact:true}).first().click(); api.state.denied = true; await page.getByRole('button', { name: '刷新目录', exact: true }).click(); await page.getByText(/权限检查未完成.*403/).waitFor();
    const [downloaded] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出不含 Key 的诊断信息', exact: true }).click()]); const diagnosticText = await readFile(await downloaded.path(), 'utf8'), diagnostic = JSON.parse(diagnosticText);
    assert.equal(diagnostic.diagnostic.stage, 'permission'); assert.equal(diagnostic.diagnostic.status, 403); assert.equal(diagnostic.diagnostic.code, 'synthetic_denied'); assert.equal(diagnostic.diagnostic.requestId, 'req_synthetic_denied'); assert(!/synthetic-158-[ab]|private response content/.test(diagnosticText));
    await page.getByRole('button', { name: '退出连接', exact: true }).click(); await page.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-158-a'); await page.getByRole('button', { name: '连接并读取模型', exact: true }).click(); await page.getByText(/权限检查未完成.*403/).waitFor();
    const [failed] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出不含 Key 的诊断信息', exact: true }).click()]); const failedText = await readFile(await failed.path(), 'utf8'); assert.equal(JSON.parse(failedText).diagnostic.status, 403); assert(!/synthetic-158-[ab]|private response content/.test(failedText));
    check('failed-refresh and failed-connect diagnostic exports retain status/code/request ID without key or private error body');
    api.state.denied = false;
    assert.deepEqual(api.state.failures, []); assert.deepEqual(report.page_errors, []); assert.deepEqual(report.forbidden_requests, []); assert.equal(report.submissions.length, 2);
    report.api = { requests: api.state.requests, uploads: api.state.uploads, created_jobs: api.state.jobs.length, assertion_failures: api.state.failures };
    await verifyStatic(); report.static_bytes_unchanged = true; report.passed = true;
} catch (error) { report.failure = String(error.stack || error); if (page && !page.isClosed()) { await shot('failure').catch(() => {}); await writeFile(path.join(temporary, 'failure-dom.txt'), await page.locator('body').innerText().catch(() => 'unavailable')); } if (api) { report.api_failures = api.state.failures; report.observed_requests = api.state.requests; } }
finally {
    if (api) { api.state.releaseModels(); api.state.releaseUploads(); }
    await Promise.allSettled(pages.map((item) => item.close())); const closed = await Promise.allSettled(contexts.map((item) => item.close())); if (browser) await browser.close();
    if (server) await new Promise((resolve) => server.close(resolve)); if (api) await api.close();
    report.cleanup = { pages_closed: pages.every((item) => item.isClosed()), contexts_closed: closed.every((item) => item.status === 'fulfilled'), browser_closed: !browser?.isConnected(), static_server_closed: !server?.listening, synthetic_api_closed: !api?.listening() };
    if (video) { const file = await video.path().catch(() => null); if (file) report.private_video = relative(file); }
}
const target = path.join(root, 'docs/research/studio-implementation/delivery-158-' + stamp + '.json'); await writeFile(target, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ passed: report.passed, report: relative(target), checks: report.checks.length, failure: report.failure, cleanup: report.cleanup }));
if (!report.passed || !Object.values(report.cleanup).every(Boolean)) process.exitCode = 1;
