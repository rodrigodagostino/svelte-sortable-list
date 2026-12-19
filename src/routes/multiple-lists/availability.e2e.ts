import { test, expect } from '@playwright/test';
import { openListPage } from '../test-helpers.js';
import { listItemTexts } from './test-helpers.js';

test.describe('Sortable List - Multiple Lists - Availability', () => {
	test.beforeEach(async ({ page }) => openListPage(page, '/multiple-lists'));

	test('should clean up after itself when a list is destroyed during a drag', async ({ page }) => {
		// Collect the errors thrown by the page, e.g. by callbacks running after the lists are destroyed
		const pageErrors: string[] = [];
		page.on('pageerror', (error) => pageErrors.push(error.message));

		// Find the «To Do» and «Doing» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Find the dragged item (To Do Item 1) and the target item (Doing Item 2)
		const draggedItem = toDoList.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		const targetItem = doingList.locator('[data-item-id="doing-item-2"]:not(.ssl-placeholder)');

		// Get the bounding boxes for a precise drag operation
		const draggedBox = await draggedItem.boundingBox();
		const targetBox = await targetItem.boundingBox();
		if (!draggedBox || !targetBox)
			throw new Error('Could not get To Do Item 1 or Doing Item 2 bounding box');

		// Start the drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);

		// Press the mouse down to start dragging
		await page.mouse.down();

		// Wait for the drag operation to start by checking the drag state
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move to the target position (left side of Doing Item 2, clear of the auto-scroll zone on
		// narrow screens)
		await page.mouse.move(
			targetBox.x + 16,
			targetBox.y + targetBox.height / 2,
			{ steps: 40 } // Smooth movement
		);

		// Verify «Doing» is flagged as the target, and shows a placeholder for the incoming item
		await expect(doingList).toHaveAttribute('data-is-target', 'true');
		await expect(doingList.locator('.ssl-placeholder')).toBeVisible();

		// Navigate to another page while the drag is still in progress, destroying both lists
		// (a synthetic click on the menu link, since the mouse is still held down)
		await page
			.locator('a.link[href="/multiple-groups"]')
			.evaluate((link) => (link as HTMLElement).click());
		await expect(page.locator('[data-list-id="backlog"]')).toBeVisible();

		// Release the mouse
		await page.mouse.up();

		// Navigate back to the «Multiple lists» page
		await page
			.locator('a.link[href="/multiple-lists"]')
			.evaluate((link) => (link as HTMLElement).click());
		await expect(toDoList).toBeVisible();

		// Verify no list is still flagged as source or target, and no placeholder was left behind
		await expect(toDoList).toHaveAttribute('data-is-source', 'false');
		await expect(doingList).toHaveAttribute('data-is-target', 'false');
		await expect(page.locator('.ssl-placeholder')).toHaveCount(0);

		// Verify a new drag works as usual
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');
		await page.keyboard.press('Escape');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify nothing threw along the way
		expect(pageErrors).toEqual([]);
	});

	test('should not target a locked peer list when dragging over it using mouse', async ({
		page,
	}) => {
		// Find the «To Do» and «Doing» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Lock the «Doing» list through the demo controls
		await page.locator('.list:has([data-list-id="doing"]) select').selectOption('locked');
		await expect(doingList).toHaveAttribute('data-is-locked', 'true');

		// Find the dragged item (To Do Item 1) and the item to hover in the peer list (Doing Item 2)
		const draggedItem = page.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		const hoveredItem = doingList.locator('[data-item-id="doing-item-2"]:not(.ssl-placeholder)');

		// Scroll both items into view before reading their bounding boxes
		await draggedItem.scrollIntoViewIfNeeded();
		await hoveredItem.scrollIntoViewIfNeeded();

		// Get the bounding boxes for a precise drag operation
		const draggedBox = await draggedItem.boundingBox();
		const hoveredBox = await hoveredItem.boundingBox();
		if (!draggedBox || !hoveredBox)
			throw new Error('Could not get To Do Item 1 or Doing Item 2 bounding box');

		// Start the drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);
		await page.mouse.down();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move over the center of Doing Item 2, inside the locked peer list
		await page.mouse.move(
			hoveredBox.x + hoveredBox.width / 2,
			hoveredBox.y + hoveredBox.height / 2,
			{ steps: 40 } // Smooth movement
		);
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');

		// Give the list a couple of frames to react to the last pointer position
		await page.evaluate(
			() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
		);

		// Verify the locked list was never flagged as the target and shows no placeholder
		await expect(doingList).not.toHaveAttribute('data-is-target', 'true');
		await expect(doingList.locator('.ssl-placeholder')).toHaveCount(0);

		// Release the mouse to drop
		await page.mouse.up();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify both lists kept their items
		expect(await toDoList.locator('.ssl-item .ssl-item-content__text').allTextContents()).toEqual(
			listItemTexts['to-do']
		);
		expect(await doingList.locator('.ssl-item .ssl-item-content__text').allTextContents()).toEqual(
			listItemTexts['doing']
		);
	});

	test('should skip locked and disabled peer lists when moving an item across lists using keyboard', async ({
		page,
	}) => {
		// Find the «To Do», «Doing» and «Done» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');
		const doneList = page.locator('[data-list-id="done"]');

		// Disable the «Doing» list through the demo controls
		await page.locator('.list:has([data-list-id="doing"]) select').selectOption('disabled');
		await expect(doingList).toHaveAttribute('data-is-disabled', 'true');

		// Focus the «To Do» root, select its first item and start dragging with the Space key
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		const draggedItem = page.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		await expect(draggedItem).toBeFocused();
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');

		// Move right and verify the disabled «Doing» list was skipped in favor of «Done»
		await page.keyboard.press('ArrowRight');
		await expect(doneList).toHaveAttribute('data-is-target', 'true');
		await expect(doneList.locator('.ssl-placeholder')).toBeVisible();
		await expect(doingList).not.toHaveAttribute('data-is-target', 'true');
		await expect(doingList.locator('.ssl-placeholder')).toHaveCount(0);

		// Move left and verify the item went straight back to its own list
		await page.keyboard.press('ArrowLeft');
		await expect(doneList).not.toHaveAttribute('data-is-target', 'true');
		await expect(doingList).not.toHaveAttribute('data-is-target', 'true');
		await expect(toDoList).toHaveAttribute('data-is-source', 'true');

		// Cancel the drag operation with the Escape key
		await page.keyboard.press('Escape');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Lock the «Done» list too, leaving no peer list able to receive items
		await page.locator('.list:has([data-list-id="done"]) select').selectOption('locked');
		await expect(doneList).toHaveAttribute('data-is-locked', 'true');

		// Start a new keyboard drag from To Do Item 1
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		await expect(draggedItem).toBeFocused();
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');

		// Move right and verify nothing happened
		await page.keyboard.press('ArrowRight');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');
		await expect(doingList).not.toHaveAttribute('data-is-target', 'true');
		await expect(doneList).not.toHaveAttribute('data-is-target', 'true');
		await expect(doingList.locator('.ssl-placeholder')).toHaveCount(0);
		await expect(doneList.locator('.ssl-placeholder')).toHaveCount(0);

		// Cancel the drag operation with the Escape key
		await page.keyboard.press('Escape');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify all lists kept their items
		expect(await toDoList.locator('.ssl-item .ssl-item-content__text').allTextContents()).toEqual(
			listItemTexts['to-do']
		);
		expect(await doingList.locator('.ssl-item .ssl-item-content__text').allTextContents()).toEqual(
			listItemTexts['doing']
		);
		expect(await doneList.locator('.ssl-item .ssl-item-content__text').allTextContents()).toEqual(
			listItemTexts['done']
		);
	});
});
