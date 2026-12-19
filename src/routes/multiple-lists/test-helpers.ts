import { expect, type Page } from '@playwright/test';

export const listItemTexts: Record<string, string[]> = {
	'to-do': ['To Do Item 1', 'To Do Item 2', 'To Do Item 3', 'To Do Item 4', 'To Do Item 5'],
	doing: ['Doing Item 1', 'Doing Item 2', 'Doing Item 3'],
	done: ['Done Item 1', 'Done Item 2', 'Done Item 3', 'Done Item 4'],
};

export async function emptyDoingList(page: Page) {
	const doingList = page.locator('[data-list-id="doing"]');
	const toDoList = page.locator('[data-list-id="to-do"]');
	for (let i = 0; i < listItemTexts['doing'].length; i++) {
		const draggedItem = doingList.locator('.ssl-item:not(.ssl-placeholder)').first();
		const targetItem = toDoList.locator('.ssl-item:not(.ssl-placeholder)').first();

		// Scroll both items into view before reading their bounding boxes
		await draggedItem.scrollIntoViewIfNeeded();
		await targetItem.scrollIntoViewIfNeeded();

		const draggedBox = await draggedItem.boundingBox();
		const targetBox = await targetItem.boundingBox();
		if (!draggedBox || !targetBox)
			throw new Error('Could not get Doing or To Do item bounding box');

		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);
		await page.mouse.down();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');
		await page.mouse.move(
			targetBox.x + targetBox.width / 2,
			targetBox.y + targetBox.height / 2,
			{ steps: 40 } // Smooth movement
		);

		// Wait a frame to flush any pending throttled update from the glide, then re-issue a single
		// move at the exact target coordinates and wait one more frame for it to be processed
		await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
		await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2);
		await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));

		await page.mouse.up();
		await expect(doingList.locator('.ssl-item')).toHaveCount(listItemTexts['doing'].length - i - 1);
	}
}
