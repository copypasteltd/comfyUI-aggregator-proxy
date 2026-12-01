/** Actual isolated cleanup document screenshots; never clicks a cleanup action. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const root = process.cwd(), web = path.join(root, '.local/studio-isolated-builds/2026-12-01T15-36-37-790Z/repository/web');
const dist = path.join(web, 'dist'), temporary = path.join(root, '.local/studio1622/maintenance-gallery');
const receipt = JSON.parse(await readFile(path.join(root, 'docs/research/studio-implementation/delivery-1622-chromium.json')));
assert(receipt.passed && Object.values(receipt.cleanup).every(Boolean));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
for (const [name, hash] of Object.entries(receipt.static_artifact_sha256)) assert.equal(sha(await readFile(path.join(dist, name))), hash);
await mkdir(temporary, { recursive: true });
const { createStudioBrowser } = await import(pathToFileURL(path.join(web, 'scripts/studio-browser.mjs')));
const report = { passed: false, source_sha256: receipt.source_sha256, scope: 'Actual isolated cleanup document, empty native browser stores, no deletion or provider calls. Not physical mobile acceptance.', files: [], errors: [], forbidden_requests: [], cleanup: {} };
let server, browser, context, page;
try {
    server = createServer(async (req, res) => {
        try {
            const url = decodeURIComponent(new URL(req.url, 'http://owned.invalid').pathname);
            const file = path.resolve(dist, '.' + url.replace(/^\/studio(?=\/|$)/, ''));
            assert(file.startsWith(dist + path.sep) && (await stat(file)).isFile());
            res.writeHead(200, { 'Content-Type': ({ '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' })[path.extname(file)] || 'application/octet-stream' });
            res.end(await readFile(file));
        } catch { res.writeHead(404); res.end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = await createStudioBrowser({ web, temporary, report, engine: 'chromium' });
    context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) { report.forbidden_requests.push(url.origin); return route.abort(); }
        return route.continue();
    });
    page = await context.newPage(); page.on('pageerror', error => report.errors.push(error.message));
    await page.goto(origin + '/studio/maintenance.html');
    await page.locator('.dsh-rail nav a').first().waitFor();
    for (const [name, width, height, dark] of [['maintenance-desktop-light', 1280, 900, false], ['maintenance-mobile-dark', 390, 844, true]]) {
        await page.setViewportSize({ width, height });
        await page.locator('.dsh-rail-language').selectOption('zh-CN');
        if ((await page.evaluate(() => document.body.hasAttribute('data-ds-dark-theme'))) !== dark) await page.locator('.dsh-rail-bottom button').click();
        await page.evaluate(() => new Promise(requestAnimationFrame));
        assert.equal(await page.locator('.dsh-rail nav a').count(), 6);
        const file = path.join(root, 'docs/media/studio-1622', name + '.png');
        await page.screenshot({ path: file, animations: 'disabled' });
        report.files.push({ file: path.relative(root, file).replaceAll('\\', '/'), sha256: sha(await readFile(file)) });
    }
    assert.deepEqual(report.errors, []); assert.deepEqual(report.forbidden_requests, []); report.passed = true;
} finally {
    await page?.close(); await context?.close(); await browser?.close();
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    report.cleanup = { page_closed: !page || page.isClosed(), browser_closed: !browser || !browser.isConnected(), server_closed: !server || !server.listening };
    await writeFile(path.join(root, 'docs/research/studio-implementation/maintenance-gallery-1622.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify({ passed: report.passed, files: report.files.length, cleanup: report.cleanup }));
