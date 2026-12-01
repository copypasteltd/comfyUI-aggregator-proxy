/** Reproducible native samples, not product limits or an absolute memory peak claim. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createStudioBrowser, browserArgument } from './studio-browser.mjs';

if (browserArgument('download-module')) {
    const { AggregatorClient } = await import(pathToFileURL(browserArgument('download-module')).href), chunkBytes = 1024 * 1024, count = 64, hash = createHash('sha256');
    for (let i = 0; i < count; i++) hash.update(Buffer.alloc(chunkBytes, 0x58));
    const metadata = { id: 'content_' + '8'.repeat(32), bytes: count * chunkBytes, sha256: hash.digest('hex'), media_type: 'audio/wav', expires_at: 9999999999, metadata: {} };
    globalThis.gc?.(); const baseline = process.memoryUsage(), peaks = { ...baseline }; let delivered = 0;
    const client = new AggregatorClient('https://owned-sample.invalid', 'synthetic-memory-only', async () => new Response(new ReadableStream({ pull(controller) { if (delivered++ === count) controller.close(); else controller.enqueue(new Uint8Array(chunkBytes).fill(0x58)); } }), { headers: { 'Content-Type': metadata.media_type, 'Content-Length': String(metadata.bytes) } }));
    const started = performance.now(), original = await client.download(metadata, undefined, () => { const next = process.memoryUsage(); for (const key of Object.keys(peaks)) peaks[key] = Math.max(peaks[key], next[key]); });
    const milliseconds = performance.now() - started, afterBlob = process.memoryUsage();
    assert.equal(original.size, metadata.bytes); assert.equal(createHash('sha256').update(Buffer.from(await original.arrayBuffer())).digest('hex'), metadata.sha256);
    console.log(JSON.stringify({ bytes: metadata.bytes, sha256: metadata.sha256, milliseconds, memory_baseline: baseline, memory_after_verified_blob: afterBlob, sampled_memory_maximum: peaks, process: process.versions.node, observation: 'Node process snapshots at stream progress callbacks and after verified Blob construction; not an absolute native peak or browser memory measurement. Extra hash verification allocation is excluded.' }));
} else {
    const web = path.resolve(browserArgument('web') || fileURLToPath(new URL('../', import.meta.url))), repo = path.dirname(web), require = createRequire(path.join(web, 'package.json'));
    const ref = browserArgument('baseline-ref') || '20b2069311a41414d62f4193c3df47697f615488';
    assert(/^[A-Za-z0-9._/-]+$/.test(ref));
    const output = path.resolve(browserArgument('output') || path.join(web, '.local/benchmark-' + new Date().toISOString().replaceAll(/[:.]/g, '-')));
    await mkdir(output, { recursive: true });
    const report = { passed: false, baseline_ref: ref, node: process.versions.node, scope: 'Owned synthetic 64 MiB transfers/ZIP and 1,000 local editorial records, native Node and Chromium. Measurements are individual samples, not product caps, fleet capacity or absolute peaks.', sources: {}, downloads: {}, stores: {}, zip: {}, routes: {}, cleanup: {} };
    const sha = bytes => createHash('sha256').update(bytes).digest('hex');
    const source = (ref, name) => execFileSync('git', ['show', ref + ':web/src/' + name], { cwd: repo, encoding: 'utf8', windowsHide: true });
    const bundles = {};
    for (const phase of ['before', 'after']) {
        bundles[phase] = {};
        for (const [name, relative, exports] of [['client', 'services/api/aggregator/client.ts', ''], ['zip', 'lib/zip.ts', ''], ['store', 'stores/use-desk-store.ts', ';export {emptyDesk,newDeskIdea,assertDesk} from "@/lib/desk";export {readAppState} from "@/services/studio-app-state";']]) {
            const contents = phase === 'before' ? source(ref, relative) : await readFile(path.join(web, 'src', relative), 'utf8'); report.sources[phase + ':' + name] = sha(contents);
            const target = path.join(output, phase + '-' + name + '.mjs'); bundles[phase][name] = target;
            await require('esbuild').build({ stdin: { contents: contents + exports, resolveDir: path.dirname(path.join(web, 'src', relative)), loader: 'ts' }, tsconfig: path.join(web, 'tsconfig.json'), bundle: true, platform: name === 'client' ? 'node' : 'browser', format: 'esm', define: { 'import.meta.env': '{}' }, outfile: target, logLevel: 'warning' });
        }
    }
    async function download(phase) {
        const child = spawn(process.execPath, ['--expose-gc', fileURLToPath(import.meta.url), '--download-module=' + bundles[phase].client], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }); let stdout = '', stderr = '';
        child.stdout.on('data', bytes => { stdout += bytes; }); child.stderr.on('data', bytes => { stderr += bytes; });
        const code = await new Promise((resolve, reject) => { child.on('error', reject); child.on('close', resolve); }); assert.equal(code, 0, stderr); return JSON.parse(stdout);
    }
    const dist = path.resolve(browserArgument('dist') || path.join(web, 'dist')), baselineDist = browserArgument('baseline-dist');
    let browser; const servers = [], contexts = [];
    try {
        for (const phase of ['before', 'after']) report.downloads[phase] = await download(phase);
        const worker = (await readdir(path.join(dist, 'assets'))).find(name => /^zip\.worker-.*\.js$/.test(name)); assert(worker);
        async function serverFor(folder) {
            const server = createServer(async (request, response) => {
                try {
                    const pathname = decodeURIComponent(new URL(request.url, 'http://owned.invalid').pathname);
                    if (pathname === '/blank') { response.writeHead(200, { 'Content-Type': 'text/html' }); response.end('<!doctype html><title>Owned measurement</title>'); return; }
                    if (pathname === '/zip.worker.ts') { response.writeHead(200, { 'Content-Type': 'text/javascript' }); response.end(await readFile(path.join(dist, 'assets', worker))); return; }
                    const match = pathname.match(/^\/(before|after)-(client|store|zip)\.mjs$/);
                    let file = match ? bundles[match[1]][match[2]] : path.resolve(folder, '.' + pathname.replace(/^\/studio(?=\/|$)/, ''));
                    if (!match) { assert(file === folder || file.startsWith(folder + path.sep)); if (!path.extname(pathname)) file = path.join(folder, 'index.html'); else assert((await stat(file)).isFile()); }
                    response.writeHead(200, { 'Content-Type': ({ '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream' }); response.end(await readFile(file));
                } catch { response.writeHead(404); response.end(); }
            }); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); servers.push(server); return 'http://127.0.0.1:' + server.address().port;
        }
        const origin = await serverFor(dist), previousOrigin = baselineDist ? await serverFor(path.resolve(baselineDist)) : origin;
        browser = await createStudioBrowser({ web, temporary: output, report, engine: 'chromium' });
        for (const phase of ['before', 'after']) {
            const context = await browser.newContext({ viewport: { width: 1280, height: 900 } }); contexts.push(context); const page = await context.newPage();
            try {
                const site = phase === 'before' ? previousOrigin : origin;
                await page.goto(site + '/blank');
                report.stores[phase] = await page.evaluate(async phase => {
                    const p = await import('/' + phase + '-store.mjs'); await p.useDeskStore.getState().hydrate();
                    const data = p.emptyDesk(); for (let i = 0; i < 1000; i++) data.ideas.push(p.newDeskIdea('Synthetic ' + i, 'en-US', 'x'.repeat(4096) + (i === 999 ? ' needle-last-only' : '')));
                    await p.useDeskStore.getState().update(() => data, false);
                    const validationStart = performance.now(); p.assertDesk(p.useDeskStore.getState().data); const validationMs = performance.now() - validationStart;
                    const serializationStart = performance.now(), json = JSON.stringify(data), serializationMs = performance.now() - serializationStart;
                    const samples = [], heap = []; for (let i = 0; i < 20; i++) { const start = performance.now(); await p.useDeskStore.getState().update(current => { current.ideas[0].body += String(i); return current; }); samples.push(performance.now() - start); if (performance.memory) heap.push(performance.memory.usedJSHeapSize); }
                    const beforeUndo = p.useDeskStore.getState().data.ideas[0].body, start = performance.now(); await p.useDeskStore.getState().undo(); const undoMs = performance.now() - start;
                    if (p.useDeskStore.getState().data.ideas[0].body === beforeUndo) throw new Error('Undo did not restore the prior record');
                    return { records: 1000, saved_edits: 20, write_transaction_and_history_ms: samples, sampled_js_heap: heap, validation_ms: validationMs, serialized_document_bytes: new TextEncoder().encode(json).length, json_serialization_ms: serializationMs, undo_ms: undoMs, saved_revision: (await p.readAppState('comfy-studio:desk-v1')).revision };
                }, phase);
                const opened = performance.now(); await page.goto(site + '/studio/desk'); await page.locator('.desk-page').waitFor(); await page.locator('[data-desk-idea]').first().waitFor();
                const wall = { initial_dom_cards: await page.locator('[data-desk-idea]').count(), opening_ms: performance.now() - opened };
                await page.getByRole('button', { name: '信息流', exact: true }).click(); await page.locator('.desk-card-grid').waitFor();
                wall.feed_dom_cards = await page.locator('[data-desk-idea]').count();
                if (phase === 'after') { await page.locator('.desk-ideas .ant-pagination-item').last().click(); await page.waitForFunction(() => document.querySelectorAll('[data-desk-idea]').length === 4); wall.last_page_records = 4; }
                await page.getByRole('textbox', { name: '搜索灵感、标签或正文', exact: true }).fill('needle-last-only'); await page.waitForFunction(() => document.querySelectorAll('[data-desk-idea]').length === 1); wall.matching_records = 1;
                report.stores[phase].list = wall;
                await page.goto(site + '/blank');
                report.zip[phase] = await page.evaluate(async phase => {
                    const p = await import('/' + phase + '-zip.mjs'), chunk = new Uint8Array(1024 * 1024).fill(0x58), original = new Blob(Array.from({ length: 64 }, () => chunk));
                    const frames = []; let running = true; const watch = now => { frames.push(now); if (running) requestAnimationFrame(watch); }; requestAnimationFrame(watch); await new Promise(requestAnimationFrame);
                    const start = performance.now(), zip = await p.createZip([{ name: 'original.bin', data: original }]); const milliseconds = performance.now() - start;
                    await new Promise(requestAnimationFrame); running = false;
                    const unpacked = await p.readZip(zip), restored = unpacked.get('original.bin'); if (restored?.size !== original.size) throw new Error('ZIP original length changed');
                    const hash = async blob => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(byte => byte.toString(16).padStart(2, '0')).join('');
                    const expected = await hash(original), actual = await hash(restored); if (expected !== actual) throw new Error('ZIP original SHA changed');
                    return { input_bytes: original.size, archive_bytes: zip.size, original_sha256: actual, milliseconds, animation_frames_during_pack: frames.length, largest_observed_frame_gap_ms: Math.max(0, ...frames.slice(1).map((time, index) => time - frames[index])), background_worker: phase === 'after' };
                }, phase);
            } finally { await context.close(); }
        }
        for (const [phase, folder] of [['before', baselineDist], ['after', dist]]) {
            if (!folder) continue; const site = await serverFor(path.resolve(folder)); report.routes[phase] = [];
            for (const route of ['desk', 'canvas', 'models', 'assets']) {
                const context = await browser.newContext({ viewport: { width: 1280, height: 900 } }); contexts.push(context); const page = await context.newPage();
                try {
                    await context.route('**/*', route => new URL(route.request().url()).origin === site ? route.continue() : route.abort());
                    await page.goto(site + '/studio/' + route); await page.locator('.studio-shell').waitFor(); await page.locator('.studio-route-loading').waitFor({ state: 'hidden' }); if (route === 'desk') await page.locator('.desk-page').waitFor();
                    await page.evaluate(() => document.fonts.ready);
                    const data = await page.evaluate(() => { const navigation = performance.getEntriesByType('navigation')[0]; return { resources: performance.getEntriesByType('resource').map(item => ({ path: new URL(item.name).pathname, initiator: item.initiatorType, transfer_bytes: item.transferSize, encoded_bytes: item.encodedBodySize, decoded_bytes: item.decodedBodySize, milliseconds: item.duration })), dom_content_loaded_ms: navigation.domContentLoadedEventEnd, load_ms: navigation.loadEventEnd }; });
                    report.routes[phase].push({ route, ...data });
                } finally { await context.close(); }
            }
        }
        report.passed = true;
    } catch (error) { report.failure = String(error.stack || error); }
    finally { await Promise.allSettled(contexts.map(context => context.close())); await browser?.close(); for (const server of servers) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); } report.cleanup = { browser_closed: !browser?.isConnected(), servers_closed: servers.every(server => !server.listening) }; }
    const target = path.join(output, 'report.json'); await writeFile(target, JSON.stringify(report, null, 2) + '\n'); console.log(JSON.stringify({ passed: report.passed, report: target, failure: report.failure, cleanup: report.cleanup })); if (!report.passed) process.exitCode = 1;
}
