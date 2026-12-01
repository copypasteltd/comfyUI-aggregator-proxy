/** Owned native browser sessions. No virtualization and no user profiles. */
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';

export const browserArgument = name => process.argv.find(value => value.startsWith('--' + name + '='))?.slice(name.length + 3);
export async function createStudioBrowser({ web, temporary, report, engine = browserArgument('browser') || 'chromium', args = [], existingProfile }) {
    assert(['chromium', 'firefox', 'webkit'].includes(engine));
    const require = createRequire(path.join(web, 'package.json'));
    const sdk = browserArgument('sdk') || process.env.STUDIO_PLAYWRIGHT_ROOT;
    const packageFile = sdk ? require.resolve(path.join(sdk, 'package.json')) : require.resolve('playwright-core/package.json');
    const sdkRoot = path.dirname(packageFile), playwright = require(sdkRoot), metadataBytes = await readFile(path.join(sdkRoot, 'browsers.json'));
    const metadata = JSON.parse(metadataBytes).browsers.find(item => item.name === engine);
    const executablePath = browserArgument('browser-executable') || process.env.STUDIO_BROWSER_EXECUTABLE || playwright[engine].executablePath();
    assert(executablePath.replaceAll('\\', '/').includes('/' + engine + '-' + metadata.revision + '/'), 'SDK and native browser revisions differ');
    const actual = await realpath(temporary), supplied = browserArgument('runtime-root') || process.env.STUDIO_TEST_RUNTIME, runtime = supplied ? await realpath(supplied) : actual;
    assert.equal(runtime, actual, 'Runtime alias must resolve to the exact owned output directory');
    const launchRoot = supplied || actual;
    if (existingProfile) assert.equal(path.dirname(await realpath(existingProfile)), actual, 'Only an owned profile from this output may be resumed');
    const contexts = [], browsers = [], previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
    process.env.TEMP = process.env.TMP = launchRoot;
    report.browser_engine = engine;
    report.native_browser = { engine, node: process.versions.node, sdk_version: JSON.parse(await readFile(packageFile)).version, sdk_metadata_sha256: createHash('sha256').update(metadataBytes).digest('hex'), native_revision: metadata.revision, executable: executablePath, isolated_profiles: 0, runtime_alias_verified: Boolean(supplied), test_observation_timeout_ms: 20000, product_timeouts_changed: false };
    return {
        async newContext(options) {
            assert(!existingProfile || !contexts.length);
            const profile = existingProfile ? path.join(launchRoot, path.basename(existingProfile)) : path.join(launchRoot, 'profile-' + randomUUID());
            if (!existingProfile) await mkdir(profile);
            const context = await playwright[engine].launchPersistentContext(profile, { executablePath, headless: true, ...options, ...(engine === 'chromium' ? { args } : {}) });
            contexts.push(context); const browser = context.browser(); if (browser) browsers.push(browser);
            report.browser_version = browser?.version(); report.native_browser.isolated_profiles++;
            context.setDefaultTimeout(20000); context.setDefaultNavigationTimeout(20000);
            const initial = context.pages(), open = context.newPage.bind(context);
            context.newPage = async (...parameters) => { const page = await open(...parameters); for (const blank of initial) if (!blank.isClosed()) await blank.close(); return page; };
            return context;
        },
        async close() {
            try { const closed = await Promise.allSettled(contexts.map(context => context.close())), stopped = await Promise.allSettled(browsers.map(browser => browser.close())); report.resource_close_errors = [...closed, ...stopped].filter(item => item.status === 'rejected').map(item => item.reason.message); }
            finally { for (const name of ['TEMP', 'TMP']) if (previous[name] === undefined) delete process.env[name]; else process.env[name] = previous[name]; }
        },
        isConnected() { return browsers.some(browser => browser.isConnected()); },
    };
}
