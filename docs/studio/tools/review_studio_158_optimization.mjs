/** Read-only product review: actual source modules, isolated browser stores, synthetic data. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { launchStudioWebBrowser } from './studio_web_browser.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)), source = path.join(root, 'infinite-canvas/web');
const relative = (value) => path.relative(root, value).replaceAll('\\', '/');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const stamp = new Date().toISOString().replaceAll(/[:.]/g, '-'), temporary = path.join(root, '.local/optimization-review-158', stamp);
await mkdir(temporary, { recursive: true });
const require = createRequire(path.join(root, '.local/studio-isolated-builds/2026-12-01T11-03-40-489Z/repository/web/package.json'));
const report = { completed: false, scope: 'Actual 158.1 source state actions in native Chromium with isolated IndexedDB and synthetic deferred responses. This intentionally reproduces defects; it is not a passing product acceptance or new generation run.', source_revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: path.join(root, 'infinite-canvas'), encoding: 'utf8' }).trim(), source_files: {}, observations: {}, page_errors: [], network_requests: [], cleanup: {}, product_code_modified: false, real_business_posts: 0, virtualization_used: false };
for (const name of ['src/stores/use-studio-store.ts', 'src/stores/use-studio-library-store.ts']) report.source_files[name] = sha(await readFile(path.join(source, name)));
await require('esbuild').build({ stdin: { contents: 'export {useStudioStore} from "./src/stores/use-studio-store"; export {useStudioLibraryStore} from "./src/stores/use-studio-library-store";', resolveDir: source }, bundle: true, platform: 'browser', format: 'esm', define: { 'import.meta.env.VITE_STUDIO_MODE': '"managed"' }, outfile: path.join(temporary, 'probe.mjs'), logLevel: 'warning' });
let server, browser, context;
const pages = [];
try {
    server = createServer(async (req, res) => {
        if (req.url === '/probe.mjs') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(await readFile(path.join(temporary, 'probe.mjs'))); }
        res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>Owned state review</title>');
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = await launchStudioWebBrowser({ root, temporary, report }); context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.route('**/*', (route) => { const url = new URL(route.request().url()); if (url.origin !== origin) { report.network_requests.push(url.origin + url.pathname); return route.abort(); } return route.continue(); });
    async function page() { const value = await context.newPage(); pages.push(value); value.on('pageerror', (error) => report.page_errors.push(error.message)); await value.goto(origin); await value.evaluate(async () => { window.review = await import('/probe.mjs'); }); return value; }
    const first = await page(), second = await page();
    report.observations.catalog_out_of_order = await first.evaluate(async () => {
        const store = window.review.useStudioStore;
        const catalog = (version) => ({ models: [], policy: { scopes: [], limits: {}, revision: version }, releaseGuard: true });
        const responses = [], client = { fingerprint: 'synthetic', origin: 'https://fixture.invalid', catalog: () => new Promise((resolve) => responses.push(resolve)) };
        store.setState({ client, catalog: catalog(0), activeProfileId: 'synthetic' });
        const a = store.getState().refreshCatalog(), b = store.getState().refreshCatalog();
        responses[1](catalog(2)); await b;
        const newer_visible = store.getState().catalog.policy.revision, loading_while_first_pending = store.getState().loading;
        responses[0](catalog(1)); await a;
        return { newer_visible, loading_while_first_pending, final_revision: store.getState().catalog.policy.revision, defect_reproduced: store.getState().catalog.policy.revision === 1 };
    });
    assert(report.observations.catalog_out_of_order.defect_reproduced);
    await Promise.all([first, second].map((value) => value.evaluate(() => window.review.useStudioLibraryStore.getState().hydrate())));
    await first.evaluate(() => window.review.useStudioLibraryStore.getState().toggleModel('synthetic-origin|same-key|model-A'));
    await second.evaluate(() => window.review.useStudioLibraryStore.getState().toggleModel('synthetic-origin|same-key|model-B'));
    const third = await page();
    report.observations.preference_lost_update = await third.evaluate(async () => {
        const store = window.review.useStudioLibraryStore; await store.getState().hydrate(); const favorites = store.getState().data.favorites;
        return { first_tab_favorite_preserved: favorites['synthetic-origin|same-key|model-A'] === true, second_tab_favorite_preserved: favorites['synthetic-origin|same-key|model-B'] === true, defect_reproduced: favorites['synthetic-origin|same-key|model-A'] !== true };
    });
    assert(report.observations.preference_lost_update.defect_reproduced);
    assert.equal(report.network_requests.length, 0); assert.equal(report.page_errors.length, 0);
    const build = JSON.parse(await readFile(path.join(root, 'docs/research/studio-implementation/clean-build-2026-12-01T11-17-09-076Z.json'), 'utf8'));
    const response = await fetch('http://43.165.167.179:39445/studio/', { redirect: 'error' }); assert.equal(response.status, 200);
    report.public_static = { status: response.status, html_sha256: sha(Buffer.from(await response.arrayBuffer())), expected_release: 'canvas-20261201.158.1' };
    assert.equal(report.public_static.html_sha256, build.static_artifact_sha256['index.html']);
    for (const [name, hash] of Object.entries(report.source_files)) assert.equal(sha(await readFile(path.join(source, name))), hash);
    report.completed = true;
} catch (error) { report.failure = String(error.stack || error); }
finally {
    await Promise.allSettled(pages.map((value) => value.close())); if (context) await context.close(); if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve));
    report.cleanup = { pages_closed: pages.every((value) => value.isClosed()), browser_closed: !browser?.isConnected(), server_closed: !server?.listening };
}
const target = path.join(root, 'docs/research/studio-implementation/optimization-review-158-' + stamp + '.json'); await writeFile(target, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ completed: report.completed, report: relative(target), observations: report.observations, cleanup: report.cleanup, failure: report.failure }));
if (!report.completed || !Object.values(report.cleanup).every(Boolean)) process.exitCode = 1;
