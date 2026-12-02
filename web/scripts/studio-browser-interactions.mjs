import assert from 'node:assert/strict';

export async function closeStudioDrawers(page) {
    while (await page.locator('.ant-drawer-open .ant-drawer-close').count()) {
        const drawer = await page.locator('.ant-drawer-open').last().elementHandle();
        assert(drawer, 'The visible drawer must still exist before closing');
        try {
            const close = await drawer.$('.ant-drawer-close');
            assert(close, 'A visible drawer needs its ordinary close control');
            await close.click();
            // A force-rendered drawer keeps an empty, full-screen root after
            // closing. Observe its own open state and finite exit animations.
            await page.waitForFunction(node => !node.isConnected || !node.classList.contains('ant-drawer-open'), drawer);
            await drawer.evaluate(async node => {
                if (!node.isConnected) return;
                await new Promise(requestAnimationFrame);
                await Promise.all(node.getAnimations({ subtree: true }).filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
            });
        } finally { await drawer.dispose(); }
    }
}
