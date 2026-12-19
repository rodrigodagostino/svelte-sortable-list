import { expect, test, type Page } from '@playwright/test';

async function callbacks(page: Page) {
	return page.evaluate(() => {
		const { events } = (window as unknown as { __ssl: { events: { type: string }[] } }).__ssl;
		return events
			.map(({ type }) => type)
			.filter((type) => type !== 'keydown' && type !== 'pointerup');
	});
}

for (const duration of [0, 320]) {
	test(`keyboard drop and cancellation each finish once (${duration}ms)`, async ({ page }) => {
		await page.goto(`/benchmarking?count=3&duration=${duration}`);
		await page.waitForFunction(() => '__ssl' in window);
		const list = page.locator('.ssl-root');
		const items = list.locator('.ssl-item');
		const first = items.first();
		const id = await first.getAttribute('data-item-id');
		await first.focus();
		await page.keyboard.press('Space');
		await page.keyboard.press('End');
		await page.keyboard.press('Space');
		// With a transition, this key interrupts the drop and must act on the moved item.
		await page.keyboard.press('Space');
		await expect(items.last()).toHaveAttribute('data-drag-state', 'kbd-drag-starting');
		await page.keyboard.press('Home');
		await page.keyboard.press('Escape');
		await expect(list).toHaveAttribute('data-drag-state', 'idle');
		await expect(items.last()).toHaveAttribute('data-item-id', id!);
		await expect(items.last()).toBeFocused();
		const sequence = ['dragstart', 'drag', 'drop', 'dragend'];
		expect(await callbacks(page)).toEqual([...sequence, ...sequence]);
	});
}
