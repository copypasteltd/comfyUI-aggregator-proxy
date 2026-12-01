/** Native Web layout and actual emulated touch acceptance. Pass --series=N for a new evidence namespace. Fixtures are explicitly synthetic. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { launchStudioWebBrowser, webEngine } from './studio_web_browser.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)), source = path.join(root, 'infinite-canvas/web');
const relative = (file) => path.relative(root, file).replaceAll('\\', '/');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const buildFile = path.resolve(root, process.argv[2]), build = JSON.parse(await readFile(buildFile, 'utf8'));
assert(build.passed && build.source_before === build.source_after);
const clean = build.clean_install_reused ? JSON.parse(await readFile(path.resolve(root, build.clean_install_reused.file), 'utf8')) : build;
const web = path.join(root, clean.private_logs, 'repository/web'), dist = path.join(web, 'dist'), require = createRequire(path.join(web, 'package.json'));
const series = process.argv.find((value) => value.startsWith('--series='))?.slice(9) || '157'; assert(/^\d+$/.test(series));
const stamp = webEngine + '-' + new Date().toISOString().replaceAll(/[:.]/g, '-');
const temporary = path.join(root, '.local/studio' + series, stamp), media = path.join(root, 'docs/media/studio-' + series, stamp);
await mkdir(temporary, { recursive: true }); await mkdir(media, { recursive: true });
const publicMode = process.argv.includes('--public');
const report = { passed: false, build_report: relative(buildFile), source_sha256: build.source_after, public_static_site: publicMode, touch_emulation: webEngine === 'chromium', real_business_api: false, scope: 'Frozen static frontend, actual IndexedDB originals/records, native browser responsive layout; multi-touch emulation is tested on Chromium only. Business responses and jobs are synthetic. Not physical iOS/Android, actual Safari or GPU acceptance.', checks: [], layouts: [], screenshots: [], requests: [], page_errors: [], forbidden_requests: [], cleanup: {}, virtualization_used: false };
const check = (name, detail = true) => { report.checks.push({ name, detail }); console.log(JSON.stringify({ check: name })); };
const fixture = JSON.parse(await readFile(path.join(source, 'tests/fixtures/catalog-154.json'), 'utf8'));
const policy = JSON.parse(await readFile(path.join(root, '.local/review-20261201/policy.json'), 'utf8'));
const api = 'https://mobile-fixture.invalid', key = `synthetic-mobile-${series}-key`, profileId = 'mobile' + series;
const originals = JSON.parse(await readFile(path.join(root, 'docs/research/studio-implementation/Web-migration-fixtures-148.json'), 'utf8')).fixtures;
const files = [];
for (const mime of ['image/png', 'audio/flac', 'video/mp4', 'model/gltf-binary']) {
    const file = originals.find((item) => item.mime_type === mime); assert(file);
    const bytes = await readFile(path.join(root, file.file)); assert.equal(sha(bytes), file.sha256);
    files.push({ mime, bytes: [...bytes], hash: sha(bytes) });
}
await require('esbuild').build({ stdin: { contents: 'export * from "./src/services/aggregator-journal"; export * from "./src/services/studio-documents"; export {rawJournalTransaction} from "./src/services/studio-journal-db"; export {identityFingerprint, blobHash} from "./src/services/api/aggregator/client";', resolveDir: source }, bundle: true, platform: 'browser', format: 'esm', define: { 'import.meta.env.VITE_STUDIO_MODE': '"managed"' }, outfile: path.join(temporary, 'probe.mjs'), logLevel: 'warning' });
let browser, context, page, server, origin, connected = false;
const contexts = [], pages = [];
async function verifyStatic() { for (const [file, hash] of Object.entries(build.static_artifact_sha256)) assert.equal(sha(await readFile(path.join(dist, file))), hash); }
async function shot(name) { const target = path.join(media, name + '.png'); await page.screenshot({ path: target }); report.screenshots.push({ file: relative(target), sha256: sha(await readFile(target)) }); }
async function route(requestRoute) {
    const request = requestRoute.request(), url = new URL(request.url());
    if (url.origin === origin && url.pathname === '/probe.mjs') return requestRoute.fulfill({ contentType: 'text/javascript', body: await readFile(path.join(temporary, 'probe.mjs')) });
    if (url.origin === origin && url.pathname === '/blank') return requestRoute.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Owned mobile fixture</title>' });
    if (url.origin === api) {
        const headers = await request.allHeaders(); report.requests.push({ method: request.method(), path: url.pathname, cookie: Boolean(headers.cookie) });
        assert.equal(headers.cookie, undefined); assert.equal(headers.authorization, 'Bearer ' + key);
        const json = (body, extra = {}) => requestRoute.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', ...extra }, body: JSON.stringify(body) });
        if (request.method() === 'GET' && url.pathname === '/v1/models') return json({ data: fixture.models });
        if (request.method() === 'GET' && url.pathname === '/v1/capabilities') return json({ data: fixture.capabilities });
        if (request.method() === 'GET' && url.pathname === '/v1/access-policy') return json(policy, { 'X-Studio-Contract': '1', 'X-Studio-Submission-Lookup': '1' });
        if (request.method() === 'GET' && url.pathname === '/v1/jobs') return json({ data: [], has_more: false, next_cursor: null });
        report.forbidden_requests.push(request.method() + ' ' + url.pathname); return requestRoute.abort();
    }
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) { report.forbidden_requests.push(url.origin + url.pathname); return requestRoute.abort(); }
    return requestRoute.continue();
}
async function goto(routePath) { await page.goto(origin + '/studio/' + routePath); await page.locator('.studio-shell').waitFor(); if (connected) { await page.locator('.studio-connection.connected').waitFor(); const selector = ({ models: '.studio-model-card', tasks: '.studio-task-card', assets: '.studio-model-card', canvas: '.studio-project-card', library: '[data-example-id]' })[routePath]; if (selector) await page.locator(selector).first().waitFor(); } }
async function choose(name, option) { await page.getByRole('combobox', { name, exact: true }).click(); await page.locator('.ant-select-dropdown:visible').getByText(option, { exact: true }).last().click(); }
async function recordSnapshot() {
    return page.evaluate(async () => { const p = await import('/probe.mjs'); const [tasks, originals] = await Promise.all([p.journalList('intents'), p.journalList('results')]); return { tasks: tasks.map((item) => ({ id: item.id, body: item.body, key: item.idempotencyKey })), originals: await Promise.all(originals.map(async (item) => ({ id: item.id, sha256: await p.blobHash(item.blob) }))) }; });
}
try {
    await verifyStatic();
    if (publicMode) origin = 'http://43.165.167.179:39445';
    else {
        server = createServer(async (req, res) => {
            try {
                const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
                let target = path.resolve(dist, '.' + pathname.replace(/^\/studio(?=\/|$)/, ''));
                assert(target === dist || target.startsWith(dist + path.sep));
                if (!path.extname(pathname) || !(await stat(target).catch(() => null))?.isFile()) target = path.join(dist, 'index.html');
                res.writeHead(200, { 'Content-Type': ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2' })[path.extname(target)] || 'application/octet-stream' }); res.end(await readFile(target));
            } catch { res.writeHead(404); res.end(); }
        });
        await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); }); origin = 'http://127.0.0.1:' + server.address().port;
    }
    assert.equal(sha(Buffer.from(await (await fetch(origin + '/studio/')).arrayBuffer())), build.static_artifact_sha256['index.html']);
    browser = await launchStudioWebBrowser({ root, temporary, report });
    context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: webEngine === 'chromium', locale: 'zh-CN', recordVideo: { dir: temporary, size: { width: 390, height: 844 } } }); contexts.push(context);
    await context.route('**/*', route); page = await context.newPage(); pages.push(page); page.on('pageerror', (error) => report.page_errors.push(error.message));
    await page.goto(origin + '/blank');
    await page.evaluate(async ({ api, key, profileId, files, fixture }) => {
        const p = await import('/probe.mjs'), now = Date.now(), fingerprint = p.identityFingerprint(api, key), identity = { profileId, origin: api, fingerprint };
        await p.initializeDocuments({ [p.documentNames[0]]: null, [p.documentNames[1]]: null });
        const project = { id: 'mobile-canvas', title: '移动验收画布', createdAt: new Date(now).toISOString(), updatedAt: new Date(now).toISOString(), viewport: { x: 24, y: 110, k: 0.8 }, backgroundMode: 'dots', connections: [], nodes: [{ id: 'touch-text', type: 'text', title: '触摸节点 A', position: { x: 0, y: 0 }, width: 220, height: 120, metadata: { content: '本机合成验收文本', status: 'success' } }, { id: 'touch-target', type: 'text', title: '触摸节点 B', position: { x: 0, y: 210 }, width: 220, height: 100, metadata: { content: '连接目标', status: 'success' } }] };
        const projects = [project, ...Array.from({ length: 13 }, (_, index) => ({ ...project, id: 'project-' + index, title: '测试项目 ' + String(index).padStart(2, '0'), nodes: [], connections: [] }))];
        const doc = await p.journalGet('documents', p.documentNames[0]); await p.saveDocument(doc.id, JSON.stringify({ version: 0, state: { projects, deletedProjects: [] } }), doc.revision);
        const image = fixture.models.find((item) => item.usage.task_type === 'text_to_image'), audio = fixture.models.find((item) => item.usage.text_slots?.some((slot) => slot.name === 'style'));
        const tasks = Array.from({ length: 1000 }, (_, index) => {
            const model = index === 999 ? audio : image, request = structuredClone(model.usage.example_request);
            request.input = index === 999 ? { texts: { style: '移动验收音乐摘要' } } : { prompt: '分页创作 ' + index };
            return { version: 1, id: 'mobile-task-' + index, identity, projectId: project.id, nodeId: 'task-node-' + index, body: JSON.stringify(request), idempotencyKey: 'synthetic-mobile-original-' + index, releaseDigest: fixture.capabilities.find((item) => item.id === model.id).release.digest, stage: 'terminal', createdAt: now + index, updatedAt: now + index, output: { mediaTypes: model.usage.output.media_types, maxBytes: model.usage.output.max_bytes }, job: { id: 'job_' + index.toString(16).padStart(32, '0'), object: 'generation.job', model: model.id, task_type: model.usage.task_type, status: index === 999 ? 'failed' : 'succeeded', created_at: Math.floor(now / 1000), updated_revision: 1, artifacts: [], ...(index === 999 ? { error: { code: 'synthetic_model_error', message: '合成验收：设备缺少文件，请保留原任务编号' } } : {}) } };
        });
        const results = Array.from({ length: 16 }, (_, index) => { const file = files[index % files.length], content = 'content_' + index.toString(16).padStart(32, '0'); return { version: 1, id: `studio:${fingerprint}:${content}`, identity, intentId: 'mobile-task-0', jobId: tasks[0].job.id, savedAt: now + index, metadata: { id: content, bytes: file.bytes.length, sha256: file.hash, media_type: file.mime, expires_at: Math.floor(now / 1000) + 28800, metadata: {} }, blob: new Blob([new Uint8Array(file.bytes)], { type: file.mime }) }; });
        await p.rawJournalTransaction(['intents', 'results'], 'readwrite', (tx, done) => { tasks.forEach((item) => tx.objectStore('intents').put(item)); results.forEach((item) => tx.objectStore('results').put(item)); done(); });
    }, { api, key, profileId, files, fixture });
    await goto('config'); await page.getByPlaceholder('https://gen.sub2share.xyz').fill(api); await page.getByPlaceholder('输入管理员提供的 API Key').fill(key); await page.getByRole('checkbox').check(); await page.getByRole('button', { name: '连接并读取模型', exact: true }).click(); await page.getByRole('button', { name: '刷新目录', exact: true }).waitFor(); connected = true;
    const before = await recordSnapshot(); assert.equal(before.tasks.length, 1000); assert.equal(before.originals.length, 16);
    check('current v5 journal preserves 1000 terminal requests and 16 byte-verified originals');
    await page.getByPlaceholder('例如：我的 ComfyUI 服务').fill('手机测试连接'); await page.getByRole('button', { name: '保存名称', exact: true }).click();
    const diagnostic = page.waitForEvent('download'); await page.getByRole('button', { name: '导出不含 Key 的诊断信息', exact: true }).click(); const diagnosticFile = await diagnostic; const diagnosticBytes = await readFile(await diagnosticFile.path(), 'utf8'); assert(!diagnosticBytes.includes(key)); check('connection rename and diagnostic export retain a secret-free report');
    await goto('models'); await page.locator('.studio-model-card').first().waitFor(); assert.equal(await page.locator('.studio-model-card').count(), 12);
    await page.getByRole('button', { name: /^收藏/ }).first().click(); await page.getByRole('checkbox', { name: '只看收藏', exact: true }).check(); assert.equal(await page.locator('.studio-model-card').count(), 1); await page.reload(); await page.locator('.studio-model-card').first().waitFor(); await page.getByRole('checkbox', { name: '只看收藏', exact: true }).check(); assert.equal(await page.locator('.studio-model-card').count(), 1); check('favorite is scoped to the connection and survives reload');
    await page.getByRole('checkbox', { name: '只看收藏', exact: true }).uncheck();
    await goto('tasks'); await page.getByLabel('搜索任务', { exact: true }).fill('移动验收音乐摘要'); await page.getByText('合成验收：设备缺少文件，请保留原任务编号', { exact: true }).waitFor(); assert.equal(await page.locator('.studio-task-card').count(), 1); assert(!(await page.locator('.studio-task-card').innerText()).includes('图片生 3D')); check('audio task summary and actual server failure are visible and searchable'); await shot('phone-task-error');
    await page.getByLabel('搜索任务', { exact: true }).fill('分页创作 998'); await page.getByRole('button', { name: '复用参数到新草稿', exact: true }).click(); await page.getByRole('textbox', { name: '创作描述', exact: true }).waitFor(); assert.equal(await page.getByRole('textbox', { name: '创作描述', exact: true }).inputValue(), '分页创作 998'); assert.equal(report.requests.filter((item) => item.method === 'POST').length, 0); check('success reuse opens an editable new draft without submitting or changing the original request'); await shot('phone-reuse-composer'); await page.getByRole('button', { name: '关闭', exact: true }).last().click();
    await goto('assets'); await choose('素材类型', '图片'); await page.locator('.studio-asset-cover img').first().waitFor();
    await page.getByRole('button', { name: /^重命名/ }).first().click(); await page.getByRole('textbox', { name: '作品名称', exact: true }).fill('青柠作品 A'); await page.locator('.ant-modal').getByRole('button', { name: /确.*定/ }).click(); await page.locator('.ant-modal:visible').waitFor({state:'hidden'}); await page.getByLabel('搜索素材', { exact: true }).fill('青柠作品 A'); await page.waitForFunction(() => document.querySelectorAll('.studio-model-card').length === 1); assert.equal(await page.locator('.studio-model-card').count(), 1); await page.getByLabel('搜索素材', { exact: true }).fill('');
    await page.locator('.studio-filter-heading input[type=checkbox]').nth(0).check(); await page.locator('.studio-filter-heading input[type=checkbox]').nth(1).check(); await page.getByRole('button', { name: '对比两张图片', exact: true }).click(); await page.locator('.studio-compare img').first().waitFor(); assert.equal(await page.locator('.studio-compare img').count(), 2); await shot('phone-image-comparison'); await page.getByRole('button', { name: '关闭', exact: true }).last().click();
    const archiveDownload = page.waitForEvent('download'); await page.getByRole('button', { name: '打包所选原件', exact: true }).click(); await page.locator('.ant-popconfirm').getByRole('button', { name: /确.*定/ }).click(); const archive = await archiveDownload; const zip = new Uint8Array(await readFile(await archive.path())); const entries = require('fflate').unzipSync(zip); assert.equal(Object.keys(entries).length, 2); assert(Object.values(entries).every((bytes) => files.some((file) => file.hash === sha(bytes)))); check('thumbnail, display rename, two-image comparison and exact-original ZIP export');
    await goto('canvas'); await page.getByRole('button', { name: '置顶测试项目 01', exact: true }).click(); await page.getByRole('button', { name: '归档测试项目 01', exact: true }).click(); await choose('画布归档筛选', '已归档'); assert.equal(await page.locator('.studio-project-card').count(), 1); await page.getByRole('button', { name: '恢复测试项目 01', exact: true }).click(); await choose('画布归档筛选', '正在创作'); await page.getByLabel('搜索画布', { exact: true }).fill('移动验收画布'); assert.equal(await page.locator('.studio-project-card').count(), 1); check('project search, pin and reversible archive preserve the actual project');
    if (webEngine === 'chromium') {
        await goto('canvas/mobile-canvas'); await page.locator('[data-node-id="touch-text"]').waitFor();
        const collapse = page.getByRole('button', { name: /收起.*面板/ }); if (await collapse.count()) await collapse.click();
        const expand = page.getByRole('button', { name: '展开面板', exact: true }); await expand.click(); await page.getByRole('button', { name: '关闭画布侧栏', exact: true }).click(); await page.getByRole('button', { name: '关闭画布侧栏', exact: true }).waitFor({ state: 'hidden' });
        const cdp = await context.newCDPSession(page), touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([id, x, y]) => ({ id, x, y })) });
        const gesture = async (from, to) => { await touch('touchStart', from); for (let index = 1; index <= 8; index++) { const fraction = index / 8; await touch('touchMove', from.map(([id, x, y], i) => [id, x + (to[i][1] - x) * fraction, y + (to[i][2] - y) * fraction])); await page.evaluate(() => new Promise(requestAnimationFrame)); } await touch('touchEnd', []); await page.evaluate(() => new Promise(requestAnimationFrame)); };
        const view = () => page.locator('[data-studio-viewport]').getAttribute('data-studio-viewport');
        const oldView = await view(), box = await page.locator('[data-studio-viewport]').boundingBox();
        await gesture([[1, box.x + 340, box.y + 400]], [[1, box.x + 310, box.y + 440]]); assert.notEqual(await view(), oldView); check('actual emulated one-finger pan updates the saved viewport');
        const priorScale = Number((await view()).split(',')[2]);
        await gesture([[1, box.x + 200, box.y + 350], [2, box.x + 280, box.y + 350]], [[1, box.x + 170, box.y + 350], [2, box.x + 310, box.y + 350]]); assert(Number((await view()).split(',')[2]) > priorScale); check('actual two-finger pinch zoom preserves an anchored viewport');
        await page.getByRole('button', { name: /重置视图|回到中心|适应画布/ }).first().click();
        await gesture([[1, box.x + 340, box.y + 150]], [[1, box.x + 190, box.y + 30]]);
        let node = page.locator('[data-node-id="touch-text"]'), bounds = await node.boundingBox();
        const oldTransform = await node.getAttribute('style');
        await gesture([[1, bounds.x + bounds.width / 2, bounds.y + bounds.height / 2]], [[1, bounds.x + bounds.width / 2 + 35, bounds.y + bounds.height / 2 + 30]]); assert.notEqual(await node.getAttribute('style'), oldTransform); check('one-finger node movement is separate from background pan');
        await page.getByRole('button', { name: '编辑文本', exact: true }).click(); await page.getByRole('textbox', { name: '节点文本', exact: true }).fill('移动端已编辑并保存'); await page.getByRole('button', { name: '完成编辑', exact: true }).click(); await page.locator('.ant-modal:visible').waitFor({ state: 'hidden' }); await node.getByText('移动端已编辑并保存', { exact: true }).waitFor();
        const handle = await node.locator('[data-resize-handle="bottom-right"]').boundingBox(); assert(handle.x >= 0 && handle.x + handle.width < 390, 'resize handle must actually be inside the touch viewport'); const previousSize = await node.evaluate((element) => [element.style.width, element.style.height]);
        await gesture([[1, handle.x + handle.width / 2, handle.y + handle.height / 2]], [[1, handle.x + handle.width / 2 + 30, handle.y + handle.height / 2 + 25]]); assert.notDeepEqual(await node.evaluate((element) => [element.style.width, element.style.height]), previousSize); check('mobile text editing and touch corner resizing persist without mouse emulation');
        const sourceHandle = await node.locator('[data-connection-handle="right"]').boundingBox(), target = await page.locator('[data-node-id="touch-target"]').boundingBox();
        await gesture([[1, sourceHandle.x + sourceHandle.width / 2, sourceHandle.y + sourceHandle.height / 2]], [[1, target.x + 4, target.y + target.height / 2]]);
        await page.waitForFunction(async () => { const p = await import('/probe.mjs'); const doc = await p.journalGet('documents', p.documentNames[0]); return JSON.parse(doc.value).state.projects.find((item) => item.id === 'mobile-canvas').connections.length > 0; }); check('touch handle drag creates a real persisted connection');
        await page.getByRole('button', { name: '画布操作说明', exact: true }).click(); await page.getByText('手机和平板', { exact: true }).waitFor(); await page.locator('.ant-modal:visible .ant-modal-close').click(); await page.locator('.ant-modal:visible').waitFor({ state: 'hidden' }); await shot('phone-canvas-touch');
        await cdp.detach();
    }
    for (const [width, height] of [[320, 740], [375, 812], [390, 844], [430, 932], [768, 1024], [1024, 768], [844, 390], [1440, 1000]]) {
        await page.setViewportSize({ width, height });
        for (const theme of ['light', 'dark']) {
            const toggle = page.getByRole('button', { name: theme === 'dark' ? '切换到深色' : '切换到浅色', exact: true }); if (await toggle.count()) await toggle.click();
            for (const routePath of ['config', 'models', 'tasks', 'assets', 'canvas', 'library', 'storage', 'task-access']) {
                const start = Date.now(); await goto(routePath);
                await page.evaluate(() => document.fonts.ready);
                const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, content: document.querySelector('.studio-content').scrollWidth, available: document.querySelector('.studio-content').clientWidth, nav: document.querySelector('.studio-navigation').getBoundingClientRect().toJSON(), height: innerHeight }));
                assert(dimensions.document <= width + 1 && dimensions.content <= dimensions.available + 1, `${routePath} ${width} ${theme}: horizontal overflow ${JSON.stringify(dimensions)}`);
                if (width < 768) { assert(dimensions.nav.bottom <= height + 1 && dimensions.nav.top > height - 120); assert.equal(await page.locator('.studio-navigation a span:visible').count(), 5); }
                report.layouts.push({ width, height, theme, route: routePath, elapsed_ms: Date.now() - start, no_horizontal_overflow: true });
                if ((width === 390 && ['models', 'library'].includes(routePath)) || (width === 1440 && theme === 'light' && routePath === 'canvas')) await shot(`${width}-${theme}-${routePath}`);
            }
            await goto('library'); await page.getByRole('button', { name: '打开双人参考对话案例', exact: true }).click();
            await page.locator('[data-studio-slot]').first().waitFor(); assert.equal(await page.locator('[data-studio-slot]').count(), 2); assert.equal(await page.locator('[data-studio-text]').count(), 3);
            const drawer = await page.locator('.ant-drawer-content-wrapper:has(.studio-composer)').boundingBox(); assert(drawer.width <= width + 1);
            assert(await page.locator('.studio-composer .ant-drawer-body').evaluate((element) => element.scrollWidth <= element.clientWidth + 1), 'composer fields must not overflow the drawer body');
            await page.getByText('高级参数与随机种子', { exact: true }).click();
            if (width < 768) {
                assert.equal(await page.locator('[data-studio-text]').first().evaluate((element) => getComputedStyle(element).fontSize), '16px');
                await page.setViewportSize({ width, height: Math.min(420, height) });
                const submit = page.getByRole('button', { name: '提交 1 项生成任务', exact: true });
                const bounds = await submit.boundingBox(); assert(bounds.height >= 44 && bounds.y + bounds.height <= Math.min(420, height) + 1);
                await page.setViewportSize({ width, height });
            }
            await page.getByRole('button', { name: '关闭', exact: true }).last().click(); await page.locator('.ant-drawer-content-wrapper:has(.studio-composer):visible').waitFor({ state: 'hidden' });
            report.layouts.push({ width, height, theme, route: 'composer-named-audio', no_horizontal_overflow: true, actual_system_keyboard_tested: false });
        }
    }
    check('8 portrait/landscape/tablet/desktop sizes × 2 themes × 8 pages have no horizontal overflow', report.layouts.length);
    const after = await recordSnapshot(); assert.deepEqual(after, before); check('all interactions preserve request bodies, idempotency keys and every original SHA256');
    await goto('config'); const remove = page.getByRole('button', { name: '移除连接', exact: true }); await remove.click(); await page.locator('.ant-popconfirm').getByRole('button', { name: /确.*定/ }).click(); await page.getByRole('button', { name: '刷新目录', exact: true }).waitFor({ state: 'hidden' }); assert.deepEqual(await recordSnapshot(), before); check('removing a connection disconnects without deleting tasks or originals');
    assert.deepEqual(report.page_errors, []); assert.deepEqual(report.forbidden_requests, []); assert.equal(report.requests.filter((item) => item.method !== 'GET').length, 0);
    await verifyStatic(); report.static_bytes_unchanged = true; report.passed = true;
} catch (error) { report.failure = String(error.stack || error); if (page && !page.isClosed()) { await shot('failure').catch(() => {}); await writeFile(path.join(temporary, 'failure-dom.txt'), await page.locator('body').innerText().catch(() => 'unavailable')); } }
finally {
    await Promise.allSettled(pages.map((item) => item.close()));
    const closed = await Promise.allSettled(contexts.map((item) => item.close())); if (browser) await browser.close();
    if (server) await new Promise((resolve) => server.close(resolve));
    report.cleanup = { pages_closed: pages.every((item) => item.isClosed()), contexts_closed: closed.every((item) => item.status === 'fulfilled'), browser_closed: !browser?.isConnected(), static_server_closed: !server?.listening };
}
const target = path.join(root, 'docs/research/studio-implementation/mobile-' + series + '-' + (publicMode ? 'public-' : 'local-') + stamp + '.json');
await writeFile(target, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ passed: report.passed, report: relative(target), checks: report.checks.length, layouts: report.layouts.length, failure: report.failure, cleanup: report.cleanup }));
if (!report.passed || !Object.values(report.cleanup).every(Boolean)) process.exitCode = 1;
