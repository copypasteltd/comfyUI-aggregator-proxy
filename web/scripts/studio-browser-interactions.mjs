import assert from 'node:assert/strict';

export async function closeStudioDrawers(page) {
    while (await page.locator('.ant-drawer-open .ant-drawer-close').count()) {
        const drawer = await page.locator('.ant-drawer-open').last().elementHandle();
        assert(drawer, 'The visible drawer must still exist before closing');
        try {
            const close = await drawer.$('.ant-drawer-close');
            assert(close, 'A visible drawer needs its ordinary close control');
            await close.click();
            await drawer.waitForElementState('hidden');
        } finally { await drawer.dispose(); }
    }
}
