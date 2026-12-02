import assert from 'node:assert/strict';

// Check the persistent product frame and route tools, not an imitation DOM.
export async function verifyWorkspace({ page, goto, shot, report, layouts, check, context, newOwnedPage, origin }) {
    await goto('canvas');
    await page.getByRole('button', { name: '新建画布', exact: true }).first().click();
    await page.locator('.studio-canvas-topbar').waitFor();
    const project = new URL(page.url()).pathname.split('/').at(-1);
    assert(project && project !== 'canvas');
    await page.locator('[data-canvas-title] button').dblclick();
    await page.locator('[data-canvas-title] input').fill('Workspace integration');
    await page.locator('[data-canvas-title] input').press('Enter');
    await page.locator('[data-canvas-title] button').filter({ hasText: 'Workspace integration' }).waitFor();
    const rail = await page.locator('.dsh-rail').elementHandle();
    const routes = ['canvas', 'models', 'tasks', 'assets', 'library', 'config', 'config?tab=writing', 'config?tab=appearance', 'config?tab=data', 'storage', 'task-access', 'canvas/' + project];
    report.workspace_checks = [];
    for (const [width, height] of layouts) for (const locale of ['zh-CN', 'en-US', 'ru-RU']) for (const dark of [false, true]) {
        await page.setViewportSize({ width, height });
        await page.locator('.dsh-rail-language').selectOption(locale);
        const active = await page.locator('.studio-dsh-shell').getAttribute('data-ds-dark-theme') !== null;
        if (dark !== active) await page.locator('.dsh-rail-bottom button').click();
        for (const route of routes) {
            await goto(route);
            if (route.startsWith('canvas/')) await page.locator('.studio-canvas-topbar').waitFor();
            if (route === 'config?tab=writing') await page.locator('.workspace-settings-card input[type="password"]').waitFor();
            assert(await rail.evaluate(node => node.isConnected), 'Route replaced the primary sidebar: ' + route);
            assert.equal(await page.locator('.dsh-rail').count(), 1);
            assert.equal(await page.locator('.md-topbar').count(), 1);
            assert.equal(await page.locator('.studio-header,.studio-footer').count(), 0);
            const state = await page.evaluate(() => {
                const frame = document.querySelector('.studio-workspace'), bar = document.querySelector('.studio-workspace-topbar'), body = document.querySelector('#studio-content');
                const style = getComputedStyle(frame), bounds = bar.getBoundingClientRect();
                return { scroll: document.documentElement.scrollWidth, background: style.backgroundColor, font: style.fontFamily, service: bar.querySelector('.workspace-service')?.getBoundingClientRect().toJSON(), railLeft: document.querySelector('.dsh-rail').getBoundingClientRect().left, header: bounds.toJSON(), body: body.getBoundingClientRect().toJSON(), canvasToolsInHeader: !document.querySelector('.studio-canvas-topbar') || bar.contains(document.querySelector('.studio-canvas-topbar')) };
            });
            assert(state.scroll <= width + 1, JSON.stringify({ route, width, locale, dark, state }));
            assert.equal(state.background, dark ? 'rgb(21, 21, 23)' : 'rgb(255, 255, 255)');
            assert(!/Manrope|Anton/.test(state.font));
            assert.equal(state.railLeft, 0); assert(state.header.right <= width + 1); assert(state.body.width > 0 && state.body.height > 0); assert(state.canvasToolsInHeader);
            if (state.service) { assert(state.service.right <= width + 1 && state.service.left >= state.railLeft, JSON.stringify({ route, width, locale, service: state.service })); }
            report.workspace_checks.push({ route, width, height, locale, dark, ...state });
            if (locale === 'zh-CN' && ((width === 1280 && !dark) || (width === 390 && dark))) await shot(`workspace-${route.replaceAll(/[^a-z0-9]/gi, '-')}-${width}-${dark ? 'dark' : 'light'}`);
        }
    }
    const maintenance = await newOwnedPage(context);
    report.maintenance_checks = [];
    try {
        await maintenance.goto(origin + '/studio/maintenance.html');
        await maintenance.locator('.studio-workspace-topbar').waitFor();
        for (const [width, height] of layouts) for (const locale of ['zh-CN', 'en-US', 'ru-RU']) for (const dark of [false, true]) {
            await maintenance.setViewportSize({ width, height });
            await maintenance.locator('.dsh-rail-language').selectOption(locale);
            const active = await maintenance.evaluate(() => document.body.hasAttribute('data-ds-dark-theme'));
            if (dark !== active) await maintenance.locator('.dsh-rail-bottom button').click();
            await maintenance.evaluate(() => new Promise(requestAnimationFrame));
            assert.equal(await maintenance.locator('.dsh-rail nav a').count(), 6);
            assert.equal(await maintenance.locator('.md-topbar').count(), 1);
            const state = await maintenance.evaluate(() => ({ scroll: document.documentElement.scrollWidth, background: getComputedStyle(document.querySelector('.studio-workspace')).backgroundColor, locales: document.documentElement.lang }));
            assert(state.scroll <= width + 1); assert.equal(state.locales, locale);
            assert.equal(state.background, dark ? 'rgb(21, 21, 23)' : 'rgb(255, 255, 255)');
            report.maintenance_checks.push({ width, height, locale, dark, ...state });
        }
        await maintenance.locator('.dsh-rail nav a[href$="/models"]').click();
        await maintenance.waitForURL('**/studio/models');
        await maintenance.locator('.studio-workspace-topbar').waitFor();
        assert.equal(await maintenance.locator('.dsh-rail nav a').count(), 6);
        check('independent maintenance document reuses the full sidebar, themes and locales; real navigation returns to the application', { cases: report.maintenance_checks.length });
    } finally { await maintenance.close(); }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.locator('.dsh-rail-language').selectOption('zh-CN');
    if (await page.locator('.studio-dsh-shell').getAttribute('data-ds-dark-theme') !== null) await page.locator('.dsh-rail-bottom button').click();
    await goto('desk');
    await rail.dispose();
    check('all media routes, canvas tools and four settings views use the persistent source sidebar and shared header in three languages and both themes', { cases: report.workspace_checks.length, physical_mobile: false });
}
