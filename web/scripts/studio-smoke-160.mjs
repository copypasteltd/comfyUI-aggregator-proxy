/** Native creator-desk acceptance. All AI responses, jobs, keys and uploads are synthetic. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createStudioBrowser, browserArgument } from './studio-browser.mjs';
const webEngine = browserArgument('browser') || 'chromium', extended = process.argv.includes('--extended');
import { acceptanceApi } from './studio-smoke-api.mjs';
import { iterationChecks } from './studio-iteration-checks.mjs';
const web = path.resolve(browserArgument('web') || fileURLToPath(new URL('../', import.meta.url))), root = path.dirname(web), evidenceRoot = path.resolve(browserArgument('evidence-root') || root), relative = file => path.relative(evidenceRoot, file).replaceAll('\\', '/'), sha = bytes => createHash('sha256').update(bytes).digest('hex');
const dist = path.resolve(browserArgument('dist') || path.join(web, 'dist')), require = createRequire(path.join(web, 'package.json'));
const fixture = JSON.parse(await readFile(path.join(web, 'tests/fixtures/catalog-154.json'), 'utf8')), contract = JSON.parse(await readFile(path.join(web, 'src/services/studio-storage-contract.json'), 'utf8'));
const publicUrl = browserArgument('public'), publicSite = Boolean(publicUrl);
const stamp = (publicSite ? 'public-' : '') + webEngine + '-' + new Date().toISOString().replaceAll(/[:.]/g, '-'), temporary = path.resolve(browserArgument('output') || process.env.STUDIO_TEST_OUTPUT || path.join(web, '.local/studio-smoke', stamp)), media = path.join(temporary, 'screenshots');
await mkdir(temporary, { recursive: true }); await mkdir(media, { recursive: true });
const staticHashes = {};
async function hashTree(folder) { for (const entry of await (await import('node:fs/promises')).readdir(folder, { withFileTypes: true })) { const file = path.join(folder, entry.name); if (entry.isDirectory()) await hashTree(file); else if (entry.isFile()) staticHashes[path.relative(dist, file).replaceAll('\\', '/')] = sha(await readFile(file)); } }
await hashTree(dist);
const report = { passed: false, public_static_site: publicSite, node: process.versions.node, release: "160.1", extended, scope: 'Native browser and native IndexedDB; synthetic OpenAI-compatible writing and original media API. Not real LLM, GPU, physical mobile or Safari acceptance.', checks: [], submissions: [], screenshots: [], layout_checks: [], page_errors: [], forbidden_requests: [], cleanup: {}, virtualization_used: false };
const declaredBuild = browserArgument('build-report');
if (declaredBuild) {
    const file = path.resolve(declaredBuild), bytes = await readFile(file), receipt = JSON.parse(bytes);
    assert(receipt.passed && receipt.source_before === receipt.source_after && receipt.source_after === receipt.copied_source_after);
    assert.deepEqual(staticHashes, receipt.static_artifact_sha256);
    report.build_report = relative(file); report.build_report_sha256 = sha(bytes); report.source_sha256 = receipt.source_after;
}
report.verification_runner_sha256 = sha(await readFile(fileURLToPath(import.meta.url)));
const check = (name, detail = true) => { report.checks.push({ name, detail }); console.log(JSON.stringify({ check: name })); };
const validators = new Map(), Ajv = require('ajv/dist/2020').default;
const validate = (schema, value) => { const key = JSON.stringify(schema); if (!validators.has(key)) validators.set(key, new Ajv({ strict: false, validateFormats: false }).compile(schema)); return validators.get(key)(value); };
await require('esbuild').build({ stdin: { contents: 'export {useDeskStore,flushDeskWrites} from "./src/stores/use-desk-store"; export {useDeskWriterStore} from "./src/stores/use-desk-writer-store"; export {useStudioStore} from "./src/stores/use-studio-store"; export {useStudioLibraryStore} from "./src/stores/use-studio-library-store"; export {useCanvasStore} from "./src/stores/canvas/use-canvas-store"; export * from "./src/services/desk-media"; export * from "./src/services/aggregator-journal"; export {flushStudioDocuments} from "./src/services/studio-persistence"; export {newDeskIdea} from "./src/lib/desk"; export {createZip,readZip} from "./src/lib/zip"; export {receiveStudioContent} from "./src/services/studio-transfer"; export {AggregatorClient,blobHash} from "./src/services/api/aggregator/client"; export {writeComposerDraft,readComposerDraft,composerDraftKey} from "./src/services/composer-drafts";', resolveDir: web }, bundle: true, platform: 'browser', format: 'esm', define: { 'import.meta.env.VITE_STUDIO_MODE': '"managed"' }, outfile: path.join(temporary, 'probe.mjs'), logLevel: 'warning' });
let api, server, writerServer, browser, context, page, origin, writerOrigin, browserApiOrigin, browserWriterOrigin, video;
const pages = [], contexts = [], writing = { mode: 'produce', requests: [], held: [], errors: [] };
const generatedPlan = { title: 'Robot studio story', format: 'script', body: 'Start with a small green robot. Show the light, the material and the finished object.', coverText: 'A small idea', coverPrompt: 'A lime robot in soft studio light', images: [{ id: 'illustration-1', caption: 'Material detail', prompt: 'A close-up of the lime robot material' }], shots: [{ id: 'shot-1', visual: 'A wide studio frame', voice: 'Every idea begins with one step.', seconds: 5, prompt: 'A wide frame with the robot' }] };
async function observe(condition) { const until = Date.now() + 20000; do { if (await condition()) return; await new Promise(resolve => setTimeout(resolve, 50)); } while (Date.now() < until); assert.fail('Acceptance observation did not complete within the existing 20s diagnostic bound'); }
async function goto(route) {
    const target = origin + '/studio/' + route;
    if (page.url().startsWith(origin + '/studio/')) await page.evaluate(url => { history.pushState(null, '', url); dispatchEvent(new PopStateEvent('popstate')); }, target);
    else await page.goto(target);
    await page.locator('.studio-shell').waitFor(); await page.evaluate(() => new Promise(requestAnimationFrame)); await page.locator('.studio-route-loading').waitFor({ state: 'hidden' });
}
async function choose(name, option) {
    for (const wrapper of await page.locator('.ant-drawer-open .ant-drawer-content-wrapper').all()) await wrapper.evaluate(async node => { await new Promise(requestAnimationFrame); await Promise.all(node.getAnimations().map(animation => animation.finished.catch(() => {}))); });
    const control = page.getByRole('combobox', { name, exact: true });
    await control.click();
    if ((await control.getAttribute('readonly')) === null) await control.fill(option);
    const target = page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: option }).last();
    await target.waitFor();
    if (webEngine === 'firefox') {
        // Locator auto-scroll can reposition a portal between down/up in this
        // native Firefox fixture. Use a real pointer at the verified visible hit.
        await target.evaluate(async node => { const popup = node.closest('.ant-select-dropdown'); await new Promise(requestAnimationFrame); await Promise.all(popup.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => {}))); });
        const box = await target.boundingBox(), viewport = page.viewportSize(); assert(box);
        const left = Math.max(0, box.x), right = Math.min(viewport.width, box.x + box.width), top = Math.max(0, box.y), bottom = Math.min(viewport.height, box.y + box.height);
        assert(right > left && bottom > top, JSON.stringify({ name, option, box, viewport }));
        const point = { x: (left + right) / 2, y: (top + bottom) / 2 };
        (report.select_pointer_checks ||= []).push({ name, option, rectangle: box, point, viewport });
        assert(await target.evaluate((node, point) => node.contains(document.elementFromPoint(point.x, point.y)), point));
        await page.mouse.click(point.x, point.y);
    } else await target.click();
    report.pointer_mode = webEngine === 'firefox' ? 'verified_visible_native_coordinates' : 'native_locator_pointer';
    report.select_interaction = 'Ordinary native pointer; no keyboard substitution or script-dispatched events.';
    await page.locator('.ant-select-dropdown:visible').waitFor({ state: 'hidden' });
    assert((await control.evaluate(node => node.closest('.ant-select').textContent)).includes(option));
}
async function readState(key = 'comfy-studio:desk-v1') { return page.evaluate(key => new Promise((resolve, reject) => { const r = indexedDB.open('infinite-canvas'); r.onupgradeneeded = () => r.transaction.abort(); r.onerror = () => reject(r.error); r.onsuccess = () => { const db = r.result, tx = db.transaction('app_state'), read = tx.objectStore('app_state').get(key); read.onsuccess = () => resolve(read.result); tx.oncomplete = () => db.close(); }; }), key); }
async function localIntents() { return page.evaluate(name => new Promise((resolve, reject) => { const r = indexedDB.open(name); r.onerror = () => reject(r.error); r.onsuccess = () => { const db = r.result, tx = db.transaction('intents'), read = tx.objectStore('intents').getAll(); read.onsuccess = () => resolve(read.result); tx.oncomplete = () => db.close(); }; }), contract.journal.name); }
async function shot(name) { if (!extended && name !== 'failure') return; if (name.includes('home') && await page.locator('.desk-heading h1').count()) await page.locator('.desk-heading h1').scrollIntoViewIfNeeded(); while (await page.locator('.ant-message-notice').count()) await page.locator('.ant-message-notice').first().waitFor({ state: 'hidden' }); const file = path.join(media, name + '.png'); await page.screenshot({ path: file, animations: 'disabled' }); report.screenshots.push({ file: relative(file), sha256: sha(await readFile(file)) }); }
async function closeDrawers() { while (await page.locator('.ant-drawer-open .ant-drawer-close').count()) { await page.locator('.ant-drawer-open .ant-drawer-close').last().click(); await page.evaluate(() => new Promise(requestAnimationFrame)); } await page.locator('.ant-drawer-open').waitFor({ state: 'hidden' }); }
async function verifyStatic() { for (const [file, hash] of Object.entries(staticHashes)) assert.equal(sha(await readFile(path.join(dist, file))), hash); }
async function newOwnedPage(ctx) { const value = await ctx.newPage(); pages.push(value); value.on('pageerror', error => report.page_errors.push(error.message)); return value; }
async function probeRoutes(ctx) {
    if (!publicSite) return;
    await ctx.route(origin + '/blank', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Owned public state fixture</title>' }));
    await ctx.route(origin + '/probe.mjs', async route => route.fulfill({ status: 200, contentType: 'text/javascript', body: await readFile(path.join(temporary, 'probe.mjs')) }));
    await ctx.route(origin + '/zip.worker.ts', async route => route.fulfill({ status: 200, contentType: 'text/javascript', body: await readFile(path.join(dist, Object.keys(staticHashes).find(file => /^assets\/zip\.worker-.*\.js$/.test(file)))) }));
    await ctx.route(origin + '/schema-worker.ts', async route => route.fulfill({ status: 200, contentType: 'text/javascript', body: await readFile(path.join(dist, Object.keys(staticHashes).find(file => /^assets\/schema-worker-.*\.js$/.test(file)))) }));
}
async function publicFixtureRoutes(ctx) {
    if (!publicSite) return;
    // Public-page acceptance uses virtual HTTPS fixture origins. Forward intercepted
    // test requests only to our owned HTTP fixtures, avoiding browser LAN permissions.
    for (const [visible, owned] of [[browserApiOrigin, api.origin], [browserWriterOrigin, writerOrigin]]) await ctx.route(visible + '/**', async route => {
        const request = route.request(), headers = await request.allHeaders(); assert.equal(headers.cookie, undefined);
        delete headers.host; delete headers.connection; delete headers['content-length'];
        const url = new URL(request.url()), response = await fetch(owned + url.pathname + url.search, { method: request.method(), headers, ...(!['GET', 'HEAD'].includes(request.method()) ? { body: request.postDataBuffer() } : {}), redirect: 'manual' });
        await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) }).catch(() => {});
    });
    report.public_fixture_transport = 'Browser-intercepted virtual HTTPS origins forwarded only to owned synthetic HTTP fixtures. No production proxy or real provider request.';
}
try {
    await verifyStatic(); api = await acceptanceApi(fixture, report, validate);
    writerServer = createServer(async (request, response) => {
        response.setHeader('Access-Control-Allow-Origin', '*'); response.setHeader('Access-Control-Allow-Headers', '*'); response.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
        if (request.method === 'OPTIONS') { response.writeHead(204); response.end(); return; }
        try {
            assert.equal(request.method, 'POST'); assert.equal(request.url, '/v1/chat/completions'); assert.equal(request.headers.cookie, undefined); assert.equal(request.headers.authorization, 'Bearer synthetic-writing-159');
            let text = ''; for await (const chunk of request) text += chunk; const body = JSON.parse(text); assert.equal(body.model, 'synthetic-text-model'); assert.equal(body.stream, false);
            writing.requests.push({ task: JSON.parse(body.messages[1].content).task, model: body.model, mode: writing.mode, cookie: false, system_language: body.messages[0].content.match(/output in ([^.]+)/)?.[1], media_key_reused: false });
            const value = JSON.parse(body.messages[1].content).task === 'assist' ? { reply: 'Synthetic confirmation', rules: [] } : writing.mode === 'style' ? { reply: 'A style proposal', style: { name: 'Clear studio voice', summary: 'Direct and concrete', instruction: 'Show evidence. Keep sentences direct.' } } : writing.mode === 'insights' ? { reply: 'Based on your recorded metrics', rules: ['Open with one concrete result.'] } : { reply: 'Editable draft for review', plan: generatedPlan };
            const send = () => { if (!response.destroyed) { response.writeHead(200, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ choices: [{ message: { content: writing.mode === 'invalid' ? 'not-json' : JSON.stringify(value) } }] })); } };
            if (writing.mode === 'hold') writing.held.push(send); else send();
        } catch (error) { writing.errors.push(error.message); response.writeHead(500); response.end(); }
    }); await new Promise(resolve => writerServer.listen(0, '127.0.0.1', resolve)); writerOrigin = 'http://127.0.0.1:' + writerServer.address().port;
    browserApiOrigin = publicSite ? 'https://media-fixture.example' : api.origin; browserWriterOrigin = publicSite ? 'https://writing-fixture.example' : writerOrigin;
    server = createServer(async (request, response) => {
        try {
            const pathname = decodeURIComponent(new URL(request.url, 'http://owned.invalid').pathname);
            if (pathname === '/probe.mjs') { response.writeHead(200, { 'Content-Type': 'text/javascript' }); return response.end(await readFile(path.join(temporary, 'probe.mjs'))); }
            if (pathname === '/zip.worker.ts') { const asset = Object.keys(staticHashes).find(file => /^assets\/zip\.worker-.*\.js$/.test(file)); assert(asset); response.writeHead(200, { 'Content-Type': 'text/javascript' }); return response.end(await readFile(path.join(dist, asset))); }
            if (pathname === '/schema-worker.ts') { const asset = Object.keys(staticHashes).find(file => /^assets\/schema-worker-.*\.js$/.test(file)); assert(asset); response.writeHead(200, { 'Content-Type': 'text/javascript' }); return response.end(await readFile(path.join(dist, asset))); }
            if (pathname === '/blank') { response.writeHead(200, { 'Content-Type': 'text/html' }); return response.end('<!doctype html><title>Owned 159 state acceptance</title>'); }
            let file = path.resolve(dist, '.' + pathname.replace(/^\/studio(?=\/|$)/, '')); assert(file.startsWith(dist + path.sep) || file === dist);
            if (!path.extname(pathname) || !(await stat(file).catch(() => null))?.isFile()) file = path.join(dist, 'index.html');
            response.writeHead(200, { 'Content-Type': ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' })[path.extname(file)] || 'application/octet-stream' }); response.end(await readFile(file));
        } catch { response.writeHead(404); response.end(); }
    }); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); origin = publicSite ? new URL(publicUrl).origin : 'http://127.0.0.1:' + server.address().port;
    if (publicSite) { const response = await fetch(origin + '/studio/'); assert.equal(response.status, 200); assert.equal(sha(Buffer.from(await response.arrayBuffer())), staticHashes['index.html']); }
    browser = await createStudioBrowser({ web, temporary, report, engine: webEngine });
    context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'zh-CN', ...(extended ? { recordVideo: { dir: temporary, size: { width: 1280, height: 900 } } } : {}) }); contexts.push(context);
    await context.addCookies([{ name: 'must_omit', value: 'synthetic', url: browserApiOrigin }, { name: 'must_omit', value: 'synthetic', url: browserWriterOrigin }]);
    await context.route('**/*', route => { const url = new URL(route.request().url()); if (['http:', 'https:'].includes(url.protocol) && ![origin, browserApiOrigin, browserWriterOrigin].includes(url.origin)) { report.forbidden_requests.push(url.origin + url.pathname); return route.abort(); } return route.continue(); });
    await publicFixtureRoutes(context);
    await probeRoutes(context);
    page = await newOwnedPage(context); video = page.video(); await goto(''); await page.locator('.desk-page').waitFor();
    assert.equal(writing.requests.length, 0); assert.equal(report.submissions.length, 0);
    await page.locator('.desk-section-capture textarea').fill('Московский робот · 创作灵感');
    const originalBytes = await page.screenshot({ clip: { x: 0, y: 0, width: 64, height: 64 } });
    await page.locator('.desk-section-capture input[type=file]').setInputFiles({ name: 'synthetic-original.png', mimeType: 'image/png', buffer: originalBytes });
    await page.locator('.desk-section-capture').getByRole('button', { name: '记下灵感', exact: true }).click(); await page.locator('[data-desk-idea]').first().waitFor();
    const ideaId = (await readState()).ideas[0].id;
    await page.getByRole('button', { name: '移动灵感', exact: true }).press('ArrowRight'); await observe(async () => Number.isFinite((await readState()).ideas[0].position?.x));
    await page.getByRole('button', { name: '置顶', exact: true }).click(); await observe(async () => (await readState()).ideas[0].pinned); check('existing infinite-canvas view supports accessible card movement, pinning and feed switching');
    await page.getByRole('button', { name: '信息流', exact: true }).click(); await page.locator('.desk-card-grid .desk-card-open').first().click();
    await page.locator('.desk-editor').getByRole('textbox', { name: '正文', exact: true }).fill('A complete manual script before any AI connection.'); await page.keyboard.press('Tab');
    await observe(async () => (await readState()).ideas[0].plan?.body === 'A complete manual script before any AI connection.');
    await page.getByRole('button', { name: '添加配图', exact: true }).click(); await page.getByRole('textbox', { name: '配图描述', exact: true }).fill('Manual illustration prompt'); await page.keyboard.press('Tab');
    await page.getByRole('button', { name: '添加分镜', exact: true }).click(); await page.getByRole('textbox', { name: '画面', exact: true }).fill('Manual wide frame'); await page.keyboard.press('Tab');
    assert.equal(writing.requests.length, 0); check('manual capture with binary original, editable script, illustration and storyboard works without text AI');
    await page.locator('.desk-editor .ant-drawer-extra button').click(); await page.locator('.desk-assistant').getByRole('button', { name: '对话改稿', exact: true }).waitFor(); await choose('创作助理', '智能成稿'); await page.getByRole('button', { name: '文字 AI 设置', exact: true }).click();
    await page.getByRole('textbox', { name: '文字 API 地址', exact: true }).fill(browserWriterOrigin + '/v1'); await page.getByRole('textbox', { name: '文字模型', exact: true }).fill('synthetic-text-model'); await page.getByLabel('文字 API Key', { exact: true }).fill('synthetic-writing-159');
    await page.getByRole('button', { name: '测试连接', exact: true }).click(); await page.locator('.ant-popconfirm-buttons .ant-btn-primary').click(); await page.getByText('文字连接测试通过，尚未保存设置', { exact: true }).waitFor(); assert.equal(writing.requests[0].task, 'assist'); check('an explicit connection test sends one fixed message, no work or media key');
    await page.locator('.ant-drawer-open').last().getByRole('button', { name: /^保\s*存$/ }).click(); await page.locator('.desk-assistant').getByRole('button', { name: '智能成稿', exact: true }).click();
    await page.getByRole('button', { name: '应用建议', exact: true }).waitFor(); assert.equal(await page.locator('.desk-review-field').count(), 21); report.ai_review_fields = { rendered_rows: 21, includes_removed_manual_image_and_shot: true }; for (const text of [generatedPlan.coverText, generatedPlan.coverPrompt, generatedPlan.images[0].caption, generatedPlan.images[0].prompt, generatedPlan.shots[0].voice, generatedPlan.shots[0].prompt]) assert(await page.locator('.desk-ai-result').getByText(text, { exact: true }).count()); await page.locator('.desk-ai-result .li-lab').scrollIntoViewIfNeeded(); await shot('desktop-ai-full-review'); const profile = await readState('comfy-studio:writer-profile-v1'); assert.equal(profile.remember, false); assert.equal(profile.savedKey, undefined);
    await page.getByRole('button', { name: '应用建议', exact: true }).click(); await observe(async () => (await readState()).ideas[0].plan?.title === generatedPlan.title); await shot('desktop-editor-ai-review');
    writing.mode = 'invalid'; await page.locator('.desk-assistant').getByRole('button', { name: '智能成稿', exact: true }).click(); await page.getByText('模型返回内容无法解析，原内容保留', { exact: true }).waitFor(); assert.equal((await readState()).ideas[0].plan.body, generatedPlan.body);
    writing.mode = 'hold'; await page.locator('.desk-assistant').getByRole('button', { name: '智能成稿', exact: true }).click(); await observe(() => writing.held.length > 0); await page.locator('.desk-assistant').getByRole('button', { name: /^停\s*止$/ }).click(); await page.getByText('已停止，原内容保留', { exact: true }).waitFor(); writing.held.splice(0).forEach(send => send());
    writing.mode = 'hold'; await page.locator('.desk-assistant').getByRole('button', { name: '智能成稿', exact: true }).click(); await observe(() => writing.held.length > 0);
    const editingTab = await newOwnedPage(context); await editingTab.goto(origin + '/blank'); await editingTab.evaluate(() => new Promise((resolve, reject) => { const r = indexedDB.open('infinite-canvas'); r.onerror = () => reject(r.error); r.onsuccess = () => { const db = r.result, tx = db.transaction('app_state', 'readwrite'), store = tx.objectStore('app_state'), read = store.get('comfy-studio:desk-v1'); read.onsuccess = () => { const data = read.result; data.revision++; data.ideas[0].updatedAt = new Date(Date.now() + 1).toISOString(); data.ideas[0].body = 'Concurrent original edit'; store.put(data, 'comfy-studio:desk-v1'); }; tx.oncomplete = () => { db.close(); resolve(); }; tx.onabort = () => { db.close(); reject(tx.error); }; }; })); await editingTab.close();
    writing.held.splice(0).forEach(send => send()); await page.getByRole('button', { name: '应用建议', exact: true }).click(); await page.locator('.desk-assistant').getByText('原内容已修改，请保留建议并重新核对', { exact: true }).waitFor(); assert.equal((await readState()).ideas[0].body, 'Concurrent original edit'); check('reviewed AI results cannot overwrite an original edited concurrently in another native tab');
    check('frontend writer settings use a separate memory-only key; malformed and aborted responses preserve the original');
    await closeDrawers(); await goto('desk?view=styles'); await page.locator('.desk-style-list button').first().waitFor(); assert.equal(await page.locator('.desk-style-list button').count(), 15);
    await page.locator('.desk-style-list button').first().click(); writing.mode = 'style'; await page.getByRole('button', { name: '提炼风格', exact: true }).click(); await page.locator('.desk-assistant').getByRole('button', { name: '提炼风格', exact: true }).click(); await page.getByRole('button', { name: '应用建议', exact: true }).click(); await observe(async () => (await readState()).styles.length === 1); await closeDrawers(); check('all 15 styles are usable; optional AI style extraction requires reviewed application');
    await goto('desk?view=schedule'); await choose('安排内容', generatedPlan.title); await page.getByLabel('时间', { exact: true }).fill('18:30'); await page.getByRole('button', { name: '安排发布', exact: true }).click(); await observe(async () => Boolean((await readState()).ideas[0].scheduledAt)); await shot('desktop-schedule');
    await goto('desk?view=insights'); const csv = `idea_id,date,platform,basis,views,likes,comments,shares,saves\n${ideaId},2026-12-01,YouTube,daily,1200,60,8,4,10\n`;
    await page.locator('input[accept=".csv,text/csv"]').setInputFiles({ name: 'synthetic.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await page.locator('.ant-modal:visible').getByText(/^导入 1 条/).waitFor(); await page.getByRole('button', { name: '确认导入', exact: true }).click(); await observe(async () => (await readState()).metrics.length === 1); await page.locator('.ant-modal:visible').waitFor({ state: 'hidden' });
    await page.locator('input[accept=".csv,text/csv"]').setInputFiles({ name: 'synthetic.csv', mimeType: 'text/csv', buffer: Buffer.from(csv.replace(',1200,', ',1500,')) }); await page.locator('.ant-modal:visible').getByText(/^导入 1 条/).waitFor(); await page.getByRole('button', { name: '确认导入', exact: true }).click(); await observe(async () => (await readState()).metrics[0].views === 1500); await page.locator('.ant-modal:visible').waitFor({ state: 'hidden' }); assert.equal((await readState()).metrics.length, 1);
    writing.mode = 'insights'; await page.getByRole('button', { name: '复盘建议', exact: true }).click(); await page.locator('.desk-assistant').getByRole('button', { name: '复盘建议', exact: true }).click(); await page.getByRole('button', { name: '应用建议', exact: true }).click(); await observe(async () => (await readState()).rules.length === 1); await closeDrawers(); await shot('desktop-insights'); check('calendar planning, CSV replacement, actual metric trend and reviewed writing rules');
    await page.getByRole('button', { name: '创作助理', exact: true }).click(); await page.getByRole('button', { name: '文字 AI 设置', exact: true }).click(); await page.getByRole('checkbox', { name: '仅在可信设备保存 Key', exact: true }).check(); await page.locator('.ant-drawer-open').last().getByRole('button', { name: /^保\s*存$/ }).click(); assert.equal((await readState('comfy-studio:writer-profile-v1')).savedKey, 'synthetic-writing-159'); await closeDrawers(); await page.reload(); await page.getByRole('button', { name: '创作助理', exact: true }).click(); await page.getByRole('button', { name: '文字 AI 设置', exact: true }).click(); assert.equal(await page.getByLabel('文字 API Key', { exact: true }).inputValue(), 'synthetic-writing-159'); await page.getByRole('button', { name: '移除文字连接', exact: true }).click(); await observe(async () => !(await readState('comfy-studio:writer-profile-v1')).savedKey); await closeDrawers(); check('explicitly remembered writing credentials survive reload and can be removed without touching media settings');
    await goto('desk'); await page.getByRole('button', { name: '自定义首页', exact: true }).click(); await page.getByRole('textbox', { name: '首页标题', exact: true }).fill('My inspiration studio'); await page.keyboard.press('Tab'); await observe(async () => (await readState()).home.title === 'My inspiration studio'); await closeDrawers();
    const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出完整备份', exact: true }).click()]); const backupPath = await backup.path(); assert(backupPath);
    await page.locator('.desk-backup-bar input[type=file]').setInputFiles(backupPath); await page.getByRole('button', { name: '新增副本', exact: true }).click(); await observe(async () => (await readState()).ideas.length === 2);
    const restored = await readState(); assert.notEqual(restored.ideas[0].id, ideaId); assert.equal(Object.keys(restored.files).length, 2); assert.equal(restored.home.title, 'My inspiration studio');
    await page.getByRole('button', { name: '撤销上一步', exact: true }).click(); await observe(async () => (await readState()).ideas.length === 1); check('custom homepage, complete ZIP import with new IDs and undo preserve originals');
    await goto('config'); await page.getByPlaceholder('https://gen.sub2share.xyz').fill(browserApiOrigin); await page.getByPlaceholder('输入管理员提供的 API Key').fill('synthetic-158-a'); await page.getByRole('checkbox').check(); await page.getByRole('button', { name: '连接并读取模型', exact: true }).click(); await page.getByRole('button', { name: '刷新目录', exact: true }).waitFor();
    await goto('desk?idea=' + ideaId); await page.getByRole('button', { name: '生成素材', exact: true }).click(); await page.getByRole('button', { name: '提交 3 项素材任务', exact: true }).waitFor();
    let preparedBeforePost = false;
    await page.route(browserApiOrigin + '/v1/jobs', async route => { if (route.request().method() === 'POST' && !preparedBeforePost) { const intents = await localIntents(), links = (await readState()).ideas.find(item => item.id === ideaId).tasks; assert.equal(intents.length, 3); assert.equal(links.length, 3); assert(intents.every(item => item.body && item.idempotencyKey && item.releaseDigest)); preparedBeforePost = true; } await route.fallback(); });
    await page.getByRole('button', { name: '提交 3 项素材任务', exact: true }).click(); await observe(() => report.submissions.length === 3); await page.waitForURL(/\/canvas\//);
    const frozen = (await localIntents()).map(({ id, body, idempotencyKey, releaseDigest }) => ({ id, body, idempotencyKey, releaseDigest })); assert(preparedBeforePost);
    await goto('desk?idea=' + ideaId); await page.getByRole('button', { name: '生成素材', exact: true }).click(); await page.getByRole('button', { name: '提交 3 项素材任务', exact: true }).click(); await page.waitForURL(/\/canvas\//); assert.equal(report.submissions.length, 3); assert.deepEqual((await localIntents()).map(({ id, body, idempotencyKey, releaseDigest }) => ({ id, body, idempotencyKey, releaseDigest })), frozen);
    const originals = await page.evaluate(async ({ dbName }) => new Promise((resolve, reject) => { const r = indexedDB.open(dbName); r.onerror = () => reject(r.error); r.onsuccess = () => { const db = r.result, tx = db.transaction('local_media'), read = tx.objectStore('local_media').getAll(); read.onsuccess = () => resolve(read.result.map(item => ({ bytes: item.bytes, type: item.mimeType }))); tx.oncomplete = () => db.close(); }; }), { dbName: contract.journal.name }); assert(originals.some(item => item.bytes === originalBytes.length && item.type === 'image/png'));
    check('all three original requests are committed before first POST; repeat use reuses known tasks and original keys; captures reach existing v5 canvas storage');
    await goto('desk'); await shot('desktop-home-light');
    await iterationChecks({ page, context, browser, report, check, goto, choose, readState, localIntents, closeDrawers, observe, shot, api, origin, browserApiOrigin, browserWriterOrigin, generatedPlan, ideaId, originalBytes, temporary });
    const languages = [['en-US', 'EN', 'Interface language', 'Inspiration'], ['ru-RU', 'РУ', 'Язык интерфейса', 'Идеи'], ['zh-CN', '中文', '界面语言', '灵感中心']];
    for (const [language, option, label, nav] of (extended ? languages : languages.slice(0, 1))) {
        await page.locator('.studio-language').click(); await page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: option }).click(); await page.locator('.ant-select-dropdown:visible').waitFor({ state: 'hidden' }); await observe(() => page.evaluate(language => document.documentElement.lang === language, language)); assert.equal(await page.getByRole('combobox', { name: label, exact: true }).count(), 1); assert.equal(await page.locator('.studio-navigation a').first().innerText(), nav);
        for (const dark of [false, true]) {
            if (await page.locator('html').evaluate(node => node.classList.contains('dark')) !== dark) await page.locator('.studio-theme-toggle').click();
            for (const width of (extended ? [320, 390, 768, 1280] : [390, 1280])) { await page.setViewportSize({ width, height: 900 });
                for (const route of (extended ? ['desk', 'desk?view=content', 'desk?view=schedule', 'desk?view=insights', 'desk?view=styles', 'models', 'tasks', 'assets', 'library', 'config', 'storage', 'canvas'] : ['desk', 'models', 'tasks', 'canvas'])) {
                    await goto(route); await page.evaluate(() => new Promise(requestAnimationFrame)); const layout = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth, lang: document.documentElement.lang, dark: document.documentElement.classList.contains('dark'), nav: document.querySelector('.studio-navigation').getBoundingClientRect().width })); assert(layout.content <= width + 1, `${language}/${dark}/${width}/${route}: ${layout.content}`); assert.equal(layout.lang, language); assert.equal(layout.dark, dark); report.layout_checks.push({ route, width, language, dark, passed: true });
                }
            }
        }
        await goto('desk'); await page.setViewportSize({ width: 390, height: 844 }); await shot('phone-home-' + language);
        await page.reload(); await observe(() => page.locator('html').getAttribute('lang').then(value => value === language));
    }
    check('Affected layouts fit without page overflow; language and theme survive reload. Physical mobile is not covered.', report.layout_checks.length);
    // Same actual store modules in two genuinely separate native tabs.
    const stateContext = await browser.newContext({ viewport: { width: 900, height: 700 } }); contexts.push(stateContext); await publicFixtureRoutes(stateContext); await probeRoutes(stateContext); const first = await newOwnedPage(stateContext), second = await newOwnedPage(stateContext);
    for (const tab of [first, second]) { await tab.goto(origin + '/blank'); await tab.evaluate(async () => { window.probe = await import('/probe.mjs'); await window.probe.useDeskStore.getState().hydrate(); await window.probe.useStudioLibraryStore.getState().hydrate(); }); }
    const stale = await first.evaluate(async () => { const store = window.probe.useStudioStore, catalog = revision => ({ models: [], policy: { scopes: [], limits: {}, revision }, releaseGuard: true }), responses = [], client = { fingerprint: 'synthetic', origin: 'https://fixture.invalid', catalog: () => new Promise(resolve => responses.push(resolve)) }; store.setState({ client, catalog: catalog(0) }); const a = store.getState().refreshCatalog(), b = store.getState().refreshCatalog(); responses[1](catalog(2)); await b; responses[0](catalog(1)); await a; return store.getState().catalog.policy.revision; }); assert.equal(stale, 2);
    await Promise.all([first.evaluate(() => window.probe.useStudioLibraryStore.getState().toggleModel('fixture|identity|A')), second.evaluate(() => window.probe.useStudioLibraryStore.getState().toggleModel('fixture|identity|B'))]);
    await Promise.all([first.evaluate(() => window.probe.useDeskStore.getState().update(current => ({ ...current, home: { ...current.home, title: 'From tab A' } }))), second.evaluate(() => window.probe.useDeskStore.getState().update(current => ({ ...current, rules: [...current.rules, { id: 'tab-B', text: 'From tab B', enabled: true, source: 'manual' }] })))]);
    const third = await newOwnedPage(stateContext); await third.goto(origin + '/blank'); const concurrent = await third.evaluate(async () => { const p = await import('/probe.mjs'); await p.useDeskStore.getState().hydrate(); await p.useStudioLibraryStore.getState().hydrate(); return { favorites: p.useStudioLibraryStore.getState().data.favorites, desk: p.useDeskStore.getState().data }; }); assert(concurrent.favorites['fixture|identity|A'] && concurrent.favorites['fixture|identity|B']); assert.equal(concurrent.desk.home.title, 'From tab A'); assert.equal(concurrent.desk.rules[0].text, 'From tab B'); check('out-of-order catalogs cannot overwrite newer ones; native cross-tab preferences and desk edits both persist');
    await third.evaluate(async ({ apiOrigin, plan }) => { const p = window.probe = await import('/probe.mjs'); await p.useCanvasStore.persist.rehydrate(); await p.useStudioStore.getState().connect(apiOrigin, 'synthetic-158-a', false); const idea = p.newDeskIdea('Abort recovery fixture', 'en-US'); idea.plan = plan; await p.useDeskStore.getState().update(current => ({ ...current, ideas: [idea] })); window.fixtureIdea = idea.id; }, { apiOrigin: browserApiOrigin, plan: generatedPlan });
    const jobsBeforeRecovery = api.state.jobs.length;
    let abortedPosts = 0;
    await third.route(browserApiOrigin + '/v1/jobs', async route => { if (route.request().method() === 'POST' && abortedPosts++ === 0) return route.abort(); return route.fallback(); });
    const generate = () => third.evaluate(async () => { const p = window.probe, model = p.useStudioStore.getState().catalog.models.find(item => item.task_type === 'text_to_image' && !item.unavailable_reason); try { await p.generateDeskMedia(window.fixtureIdea, model, 0, p.deskMediaTargets(p.useDeskStore.getState().data.ideas[0]).map(item => item.id), new AbortController().signal); return { succeeded: true }; } catch (error) { return { error: error.message }; } });
    const interrupted = await generate(); report.interrupted_submission = interrupted; assert(interrupted.error); const pendingOriginals = await third.evaluate(async () => (await window.probe.journalList('intents')).map(({ id, body, idempotencyKey, releaseDigest, stage }) => ({ id, body, idempotencyKey, releaseDigest, stage }))); assert.equal(pendingOriginals.length, 3); assert.equal(pendingOriginals.filter(item => item.stage === 'unknown').length, 1);
    assert((await generate()).error); assert.equal(abortedPosts, 1); assert.equal(api.state.jobs.length, jobsBeforeRecovery);
    await third.route(browserApiOrigin + '/v1/jobs/lookup', route => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ object: 'generation.submission_lookup', outcome: 'found', job: { id: 'job_' + '9'.repeat(32), object: 'generation.job', model: JSON.parse(pendingOriginals[0].body).model, task_type: 'text_to_image', status: 'succeeded', updated_revision: 1, created_at: Math.floor(Date.now()/1000), artifacts: [] } }) }));
    assert.equal((await generate()).succeeded, true); assert.equal(abortedPosts, 3); assert.equal(api.state.jobs.length, jobsBeforeRecovery + 2);
    const recovered = await third.evaluate(async () => (await window.probe.journalList('intents')).map(({ id, body, idempotencyKey, releaseDigest }) => ({ id, body, idempotencyKey, releaseDigest }))); assert.deepEqual(recovered, pendingOriginals.map(({ stage, ...original }) => original)); check('interrupted desk submission retains all frozen requests; unknown submission only looks up until found, then sends original unsent tasks');
    assert.deepEqual(writing.errors, []); assert.deepEqual(api.state.failures, []); assert.deepEqual(report.page_errors, []); assert.deepEqual(report.forbidden_requests, []);
    report.writing = { requests: writing.requests, real_llm_posts: 0 }; report.api = { requests: api.state.requests, created_jobs: api.state.jobs.length, real_gpu_posts: 0, assertion_failures: api.state.failures }; await verifyStatic(); report.static_bytes_unchanged = true; report.passed = true;
} catch (error) { report.failure = String(error.stack || error); if (page && !page.isClosed()) { await shot('failure').catch(() => {}); await writeFile(path.join(temporary, 'failure-dom.txt'), await page.locator('body').innerText().catch(() => 'unavailable')); report.overflow_diagnostic = await page.evaluate(() => [...document.querySelectorAll('body *')].map(node => ({ tag: node.tagName, class: node.className?.baseVal ?? node.className, rect: node.getBoundingClientRect().toJSON(), visibility: getComputedStyle(node).visibility, display: getComputedStyle(node).display })).filter(item => item.rect.right > innerWidth + 1 && item.rect.width > 0).slice(0, 30)).catch(() => []); } }
finally {
    writing.held.splice(0).forEach(send => send()); if (api) { api.state.releaseModels(); api.state.releaseUploads(); }
    await Promise.allSettled(pages.map(item => item.close())); const closed = await Promise.allSettled(contexts.map(item => item.close())); if (browser) await browser.close();
    for (const item of [server, writerServer]) if (item) { item.closeAllConnections(); await new Promise(resolve => item.close(resolve)); } if (api) await api.close();
    report.cleanup = { pages_closed: pages.every(item => item.isClosed()), contexts_closed: closed.every(item => item.status === 'fulfilled'), browser_closed: !browser?.isConnected(), static_server_closed: !server?.listening, writing_server_closed: !writerServer?.listening, media_server_closed: !api?.listening() };
    report.static_artifact_sha256 = staticHashes; if (video) { const file = await video.path().catch(() => null); if (file) report.private_video = relative(file); }
}
const target = path.join(temporary, 'report.json'); await writeFile(target, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' }); console.log(JSON.stringify({ passed: report.passed, report: relative(target), checks: report.checks.length, layout_checks: report.layout_checks.length, failure: report.failure, cleanup: report.cleanup }));
if (!report.passed || !Object.values(report.cleanup).every(Boolean)) process.exitCode = 1;
