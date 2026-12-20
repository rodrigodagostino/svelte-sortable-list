import { test, expect, type Locator, type Page } from '@playwright/test';

async function getLayout(root: Locator) {
	return root.evaluate(async (list) => {
		// Wait for scroll events to update the drag target and for animations to finish
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		await Promise.all(list.getAnimations({ subtree: true }).map((animation) => animation.finished));

		// Use the placeholder to measure the dragged item's destination
		const slots = list.querySelectorAll<HTMLElement>(
			'.ssl-item[data-drag-state="idle"], .ssl-placeholder'
		);
		return Object.fromEntries(
			Array.from(slots, (slot) => {
				const { x, y, width, height } = slot.getBoundingClientRect();
				return [slot.dataset.itemId!, { x, y, width, height }];
			})
		);
	});
}

async function getAnimatedItems(root: Locator) {
	return root.evaluate((list) =>
		Array.from(list.children)
			.filter((item) => item.getAnimations().length)
			.map((item) => (item.classList.contains('ssl-placeholder') ? 'placeholder' : item.id))
	);
}

async function startDrag(page: Page, id: number, height?: number) {
	if (height) await page.setViewportSize({ width: 1280, height });

	// Get the initial layout and the bounding box of the dragged item
	const root = page.locator('.ssl-root');
	const initial = await getLayout(root);
	const item = `list-item-${id}`;
	const source = initial[item];

	// Move the mouse to the center of the target item
	function moveTo(box: typeof source, steps = 1) {
		return page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps });
	}

	async function drop(preview: typeof initial, index: number) {
		// Release the mouse and wait for the drag operation to complete
		await page.mouse.up();
		await expect(root).toHaveAttribute('data-drag-state', 'idle');

		// Verify the final item position and compare the entire layout with the preview
		await expect(root.locator('.ssl-item').nth(index)).toHaveId(item);
		expect(await getLayout(root)).toEqual(preview);
	}

	// Start dragging from the center of the item
	await moveTo(source);
	await page.mouse.down();
	await expect(root).toHaveAttribute('data-drag-state', 'ptr-drag-starting');
	return { root, initial, moveTo, drop };
}

async function disableTransitions(page: Page) {
	// Set the transition duration to zero using the page controls
	await page.getByRole('button', { name: 'Show controls' }).click();
	await page.locator('#transition').fill('{"duration":0}');
	await page.getByRole('button', { name: 'Hide controls' }).click();
}

test.describe('Sortable List - Wrapping with Varying Sizes', () => {
	test.beforeEach(async ({ page }) => {
		// Navigate to the Wrapping with Varying Sizes page
		await page.goto('/wrapping-varying-sizes');

		// Wait for the root element to be loaded
		await page.locator('.ssl-root').waitFor();
	});

	test('should preview the full layout before dropping List Item 1 using the mouse', async ({
		page,
	}) => {
		// Drag List Item 1 to the center of List Item 7
		const { root, initial, moveTo, drop } = await startDrag(page, 1);
		await moveTo(initial['list-item-7']);
		await expect(root).toHaveAttribute('data-drag-state', 'ptr-dragging');

		// Verify the placeholder has moved before releasing the mouse
		const preview = await getLayout(root);
		expect(preview['list-item-1']).not.toEqual(initial['list-item-1']);

		// Drop List Item 1 in the seventh position and verify the preview matches the final layout
		await drop(preview, 6);
	});

	test('should animate a right-to-left drop to the previewed position', async ({ page }) => {
		await page.locator('.ssl-root').evaluate((list) => {
			list.setAttribute('dir', 'rtl');
			list.style.justifyContent = 'space-between';
			list.style.alignItems = 'flex-end';
		});
		const { root, initial, moveTo } = await startDrag(page, 7, 840);
		await moveTo(initial['list-item-2']);
		const preview = await getLayout(root);
		await page.mouse.up();
		await expect(root).toHaveAttribute('data-drag-state', 'ptr-dropping');

		// Finish the transform before the consumer reorders the items.
		const landing = await root.locator('#list-item-7').evaluate((item) => {
			for (const animation of item.getAnimations()) animation.finish();
			const { x, y, width, height } = item.getBoundingClientRect();
			return { x, y, width, height };
		});
		expect(landing).toEqual(preview['list-item-7']);
		await expect(root).toHaveAttribute('data-drag-state', 'idle');
		await expect(root.locator('.ssl-item').nth(1)).toHaveId('list-item-7');
		expect(await getLayout(root)).toEqual(preview);
	});

	test('should target List Item 9 after it moves up into the second row', async ({ page }) => {
		// Drag List Item 1 over List Item 6 to make the items wrap
		const { root, initial, moveTo, drop } = await startDrag(page, 1, 840);
		await moveTo(initial['list-item-6'], 15);

		// Verify List Item 9 moved up to the same row as the placeholder
		const reflow = await getLayout(root);
		const ninth = reflow['list-item-9'];
		const slot = reflow['list-item-1'];
		expect(ninth.y).toBeLessThan(initial['list-item-9'].y);
		expect(ninth.y + ninth.height / 2).toBe(slot.y + slot.height / 2);

		// Move to the new center of List Item 9
		await moveTo(ninth, 35);

		// Verify List Item 1 will be dropped after List Item 9
		const preview = await getLayout(root);
		expect(preview['list-item-1'].x).toBeGreaterThan(preview['list-item-9'].x);
		await drop(preview, 8);
	});

	test('should keep the item order stable when List Item 5 wraps under the pointer', async ({
		page,
	}) => {
		// Drag List Item 6 over List Item 5
		const { root, initial, moveTo, drop } = await startDrag(page, 6, 840);
		const fifth = initial['list-item-5'];
		await moveTo(fifth);

		// Verify List Item 5 wraps to the row below the placeholder
		const reflow = await getLayout(root);
		expect(reflow['list-item-6'].y).toBeLessThan(reflow['list-item-5'].y);

		// Move the mouse one pixel and verify the items stay in place
		await moveTo({ ...fifth, x: fifth.x + 1 });
		expect(await getLayout(root)).toEqual(reflow);

		// Move to List Item 7 and verify List Item 6 can still be dropped after it
		await moveTo(reflow['list-item-7']);
		const preview = await getLayout(root);
		expect(preview['list-item-6'].x).toBeGreaterThan(preview['list-item-7'].x);
		await drop(preview, 6);
	});

	test('should drag back across shifted items without transitions', async ({ page }) => {
		// Disable transitions and drag List Item 1 over List Item 9
		await disableTransitions(page);
		const { root, initial, moveTo, drop } = await startDrag(page, 1, 840);
		await moveTo(initial['list-item-9']);

		// Verify List Item 8 shifted to the left
		const reflow = await getLayout(root);
		expect(reflow['list-item-8'].x).toBeLessThan(initial['list-item-8'].x);

		// Drag back to the new position of List Item 8
		await moveTo(reflow['list-item-8']);

		// Verify List Item 1 will be dropped before List Item 8
		const preview = await getLayout(root);
		expect(preview['list-item-1'].x).toBeLessThan(preview['list-item-8'].x);
		await drop(preview, 6);
	});

	test('should keep the placeholder aligned with the pointer when scrolling', async ({ page }) => {
		// Use a short viewport and drag List Item 1 over List Item 6
		const { root, initial, moveTo, drop } = await startDrag(page, 1, 420);
		await moveTo(initial['list-item-6']);
		const before = await getLayout(root);

		// Scroll down without moving the mouse
		await page.evaluate(() => window.scrollBy(0, 90));

		// Verify List Item 9 moved up by the scroll distance and the placeholder is below it
		const after = await getLayout(root);
		const ninth = after['list-item-9'];
		expect(ninth.y).toBe(before['list-item-9'].y - 90);
		expect(after['list-item-1'].y).toBeGreaterThan(ninth.y);

		// Move to the new position of List Item 9 and verify the placeholder appears before it
		await moveTo(ninth);
		const preview = await getLayout(root);
		expect(preview['list-item-1'].x).toBeLessThan(preview['list-item-9'].x);
		await drop(preview, 7);
	});

	test('should move List Item 7 with its placeholder and restore the layout on keyboard drag cancellation', async ({
		page,
	}) => {
		// Get the initial layout before starting the keyboard drag
		const root = page.locator('.ssl-root');
		const initial = await getLayout(root);

		// Focus List Item 7 and press Space to start dragging
		const item = root.locator('#list-item-7');
		await item.focus();
		await page.keyboard.press('Space');

		// Move to the first position and then one position to the right
		await page.keyboard.press('Home');
		await page.keyboard.press('ArrowRight');
		await expect(root).toHaveAttribute('data-drag-state', 'kbd-dragging');

		// Verify List Item 7 follows its placeholder
		const preview = await getLayout(root);
		expect(preview['list-item-7']).not.toEqual(initial['list-item-7']);
		expect(await item.boundingBox()).toEqual(preview['list-item-7']);

		// Cancel the drag and verify the original layout is restored
		await page.keyboard.press('Escape');
		await expect(root).toHaveAttribute('data-drag-state', 'idle');
		expect(await getLayout(root)).toEqual(initial);
	});

	test('should animate only the rows near the viewport when dragging List Item 1 with the keyboard', async ({
		page,
	}) => {
		// Show the first row and leave the second row just below the viewport
		await page.setViewportSize({ width: 1280, height: 165 });
		const root = page.locator('.ssl-root');
		const initial = await getLayout(root);
		const item = root.locator('#list-item-1');

		// Focus List Item 1 and move it to the last position
		await item.focus();
		await page.keyboard.press('Space');
		await expect(item).toHaveAttribute('data-drag-state', 'kbd-drag-starting');
		await page.keyboard.press('End');
		await expect(item).toHaveAttribute('data-drag-state', 'kbd-dragging');

		// Verify the placeholder, visible items and items entering the next row animate
		const animated = await getAnimatedItems(root);
		expect(animated).toContain('placeholder');
		expect(animated).toContain('list-item-2');
		expect(animated).toContain('list-item-7');
		expect(animated).toContain('list-item-10');
		expect(animated).not.toContain('list-item-15');

		// Verify List Item 15 moved even though it skipped the animation
		const preview = await getLayout(root);
		expect(preview['list-item-15']).not.toEqual(initial['list-item-15']);

		// Drop List Item 1 and verify the final layout matches the preview
		await page.keyboard.press('Space');
		await expect(root).toHaveAttribute('data-drag-state', 'idle');
		await expect(root.locator('.ssl-item').last()).toHaveId('list-item-1');
		expect(await getLayout(root)).toEqual(preview);
	});

	test('should update the animated rows after scrolling a container during a keyboard drag', async ({
		page,
	}) => {
		// Keep the whole list inside the viewport and limit the container to the first row
		await page.setViewportSize({ width: 1280, height: 840 });
		const root = page.locator('.ssl-root');
		const container = page.locator('.app-main .container');
		await container.evaluate((element) => {
			element.style.height = '120px';
			element.style.overflow = 'auto';
		});

		// Move List Item 1 to the end and verify only the rows near the top animate
		const item = root.locator('#list-item-1');
		await item.focus();
		await page.keyboard.press('Space');
		await expect(item).toHaveAttribute('data-drag-state', 'kbd-drag-starting');
		await page.keyboard.press('End');
		await expect(item).toHaveAttribute('data-drag-state', 'kbd-dragging');
		const before = await getAnimatedItems(root);
		expect(before).toContain('list-item-2');
		expect(before).not.toContain('list-item-15');

		// Wait for the preview to settle and scroll to the last row
		await getLayout(root);
		await container.evaluate((element) => element.scrollTo(0, element.scrollHeight));

		// Move back to the first position and verify the animated rows follow the scroll
		await page.keyboard.press('Home');
		const after = await getAnimatedItems(root);
		expect(after).toContain('placeholder');
		expect(after).toContain('list-item-15');
		expect(after).not.toContain('list-item-2');

		// Cancel the drag and verify List Item 1 is back in its original position
		await page.keyboard.press('Escape');
		await expect(root).toHaveAttribute('data-drag-state', 'idle');
		await expect(root.locator('.ssl-item').first()).toHaveId('list-item-1');
	});

	test('should shrink a stretched item to fit its new row with transitions disabled', async ({
		page,
	}) => {
		// Disable transitions and stretch each item to the height of its row
		const root = page.locator('.ssl-root');
		await disableTransitions(page);
		await root.evaluate((list) => {
			list.style.alignItems = 'stretch';
			list.style.justifyContent = 'flex-end';
		});

		// Get the initial layout and drag List Item 2 to the end using the keyboard
		const initial = await getLayout(root);
		await root.locator('#list-item-2').focus();
		await page.keyboard.press('Space');
		await page.keyboard.press('End');
		await expect(root).toHaveAttribute('data-drag-state', 'kbd-dragging');

		// Verify List Item 2 shrinks to match the placeholder in the last row
		const preview = await getLayout(root);
		expect(preview['list-item-2'].height).toBeLessThan(initial['list-item-2'].height);
		expect(await root.locator('#list-item-2').boundingBox()).toEqual(preview['list-item-2']);

		// Drop List Item 2 and verify the final layout matches the preview
		await page.keyboard.press('Space');
		await expect(root).toHaveAttribute('data-drag-state', 'idle');
		await expect(root.locator('.ssl-item').last()).toHaveId('list-item-2');
		expect(await getLayout(root)).toEqual(preview);
	});
});
