import { test, expect } from '@playwright/test';
import { openListPage } from '../test-helpers.js';
import { emptyDoingList, listItemTexts } from './test-helpers.js';

test.describe('Sortable List - Multiple Lists - Keyboard', () => {
	test.beforeEach(async ({ page }) => openListPage(page, '/multiple-lists'));

	test('should move an item from one list to another list using keyboard', async ({ page }) => {
		// Find the «To Do» and «Doing» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Focus the «To Do» root and select its first item (To Do Item 1)
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		const draggedItem = page.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		await expect(draggedItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');

		// Verify the «To Do» list is flagged as the drag source, and «Doing» isn’t yet a target
		await expect(toDoList).toHaveAttribute('data-is-source', 'true');
		await expect(doingList).not.toHaveAttribute('data-is-target', 'true');

		// Move right — the axis perpendicular to a vertical list — to target the «Doing» peer list
		await page.keyboard.press('ArrowRight');

		// Verify «Doing» is now flagged as the target, and shows a placeholder for the incoming item
		await expect(doingList).toHaveAttribute('data-is-target', 'true');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-dragging');
		await expect(doingList.locator('.ssl-placeholder')).toBeVisible();

		// Drop the item with the Space key
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify To Do Item 1 was removed from the «To Do» list
		const toDoItemsAfterDrag = await toDoList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(toDoItemsAfterDrag).toEqual(listItemTexts['to-do'].slice(1));

		// Verify To Do Item 1 was inserted into the «Doing» list, and the original three items
		// kept their relative order
		const doingItemsAfterDrag = await doingList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(doingItemsAfterDrag).toHaveLength(4);
		expect(doingItemsAfterDrag).toContain('To Do Item 1');
		expect(doingItemsAfterDrag.filter((text) => text !== 'To Do Item 1')).toEqual(
			listItemTexts['doing']
		);

		// Verify the moved item retained focus after crossing into its new list
		await expect(draggedItem).toBeFocused();

		// Verify neither list is still flagged as source or target once the drag has ended
		await expect(toDoList).not.toHaveAttribute('data-is-source', 'true');
		await expect(doingList).not.toHaveAttribute('data-is-target', 'true');
	});

	test('should navigate focus across peer lists using arrow keys without dragging', async ({
		page,
	}) => {
		// Find the «To Do», «Doing» and «Done» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');
		const doneList = page.locator('[data-list-id="done"]');

		// Focus the «To Do» root and select its first item
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		await expect(toDoList.locator('[data-item-id="to-do-item-1"]')).toBeFocused();

		// Attempting to move left from the first list in the group should have no effect
		await page.keyboard.press('ArrowLeft');
		await expect(toDoList.locator('[data-item-id="to-do-item-1"]')).toBeFocused();

		// Move right to focus the closest item in the «Doing» peer list
		await page.keyboard.press('ArrowRight');
		await expect(doingList.locator('.ssl-item[aria-selected="true"]')).toBeFocused();

		// Move right again to focus the closest item in the «Done» peer list
		await page.keyboard.press('ArrowRight');
		await expect(doneList.locator('.ssl-item[aria-selected="true"]')).toBeFocused();

		// Attempting to move right from the last list in the group should have no effect
		await page.keyboard.press('ArrowRight');
		await expect(doneList.locator('.ssl-item[aria-selected="true"]')).toBeFocused();

		// Move left to go back to the «Doing» peer list
		await page.keyboard.press('ArrowLeft');
		await expect(doingList.locator('.ssl-item[aria-selected="true"]')).toBeFocused();
	});

	test('should skip an empty peer list when moving the focus across lists using keyboard', async ({
		page,
	}) => {
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doneList = page.locator('[data-list-id="done"]');

		await emptyDoingList(page);

		// Focus the «To Do» root and select its first item
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		await expect(toDoList.locator('.ssl-item').first()).toBeFocused();

		// Move right — the axis perpendicular to a vertical list — past the empty «Doing» list
		await page.keyboard.press('ArrowRight');

		// Verify the focus skipped the empty list and landed on the closest «Done» item
		await expect(doneList.locator('.ssl-item').first()).toBeFocused();

		// Move back to the left, over the empty list again
		await page.keyboard.press('ArrowLeft');

		// Verify the focus returned to the «To Do» list instead of stopping at the empty one
		await expect(toDoList.locator('.ssl-item').first()).toBeFocused();
	});

	test('should move an item into an empty peer list using keyboard', async ({ page }) => {
		// Find the «Doing» and «Done» list roots
		const doingList = page.locator('[data-list-id="doing"]');
		const doneList = page.locator('[data-list-id="done"]');

		await emptyDoingList(page);

		// Verify the «Doing» list is now empty
		await expect(doingList.locator('.ssl-item')).toHaveCount(0);

		// Focus the «Done» root and select its first item (Done Item 1)
		await doneList.focus();
		await page.keyboard.press('ArrowDown');
		const draggedItem = page.locator('[data-item-id="done-item-1"]:not(.ssl-placeholder)');
		await expect(draggedItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');

		// Move left once to reach the now empty «Doing» peer list
		await page.keyboard.press('ArrowLeft');
		await expect(doingList).toHaveAttribute('data-is-target', 'true');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-dragging');

		// Verify the «Doing» list still occupies space and shows a placeholder for the incoming item
		const doingBox = await doingList.boundingBox();
		if (!doingBox) throw new Error('Could not get the empty Doing list bounding box');
		expect(doingBox.height).toBeGreaterThan(0);
		await expect(doingList.locator('.ssl-placeholder')).toBeVisible();

		// Drop the item with the Space key
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify Done Item 1 was removed from the «Done» list
		const doneItemsAfterDrag = await doneList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(doneItemsAfterDrag).toEqual(listItemTexts['done'].slice(1));

		// Verify Done Item 1 is now the only item in the «Doing» list
		const doingItemsAfterDrag = await doingList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(doingItemsAfterDrag).toEqual(['Done Item 1']);
	});

	test('should target the closest item when moving into a shorter peer list using keyboard', async ({
		page,
	}) => {
		// Find the «To Do» and «Doing» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Focus the «To Do» root and jump to its last item (To Do Item 5) — «Doing» only has
		// three items, so the closest item to To Do Item 5’s position is Doing Item 3
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('End');
		const draggedItem = page.locator('[data-item-id="to-do-item-5"]:not(.ssl-placeholder)');
		await expect(draggedItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');

		// Move right to target the «Doing» peer list
		await page.keyboard.press('ArrowRight');
		await expect(doingList).toHaveAttribute('data-is-target', 'true');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-dragging');

		// Drop the item with the Space key
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify To Do Item 5 was removed from the «To Do» list
		const toDoItemsAfterDrag = await toDoList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(toDoItemsAfterDrag).toEqual(listItemTexts['to-do'].slice(0, 4));

		// Verify To Do Item 5 was inserted right before Doing Item 3, its closest item, rather
		// than being clamped to an out-of-range position
		const doingItemsAfterDrag = await doingList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(doingItemsAfterDrag).toEqual([
			'Doing Item 1',
			'Doing Item 2',
			'To Do Item 5',
			'Doing Item 3',
		]);
	});

	test('should read correct announcements when moving an item into a peer list using Home and End keys', async ({
		page,
	}) => {
		// Find the «To Do» and «Doing» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Find the ARIA live region of the «To Do» list (the source list does the announcing)
		const liveRegion = page.locator('.ssl-announcement').first();

		// Focus the «To Do» root and select its first item (To Do Item 1)
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		const draggedItem = toDoList.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		await expect(draggedItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move right — the axis perpendicular to a vertical list — to target the «Doing» peer list
		await page.keyboard.press('ArrowRight');
		await expect(doingList).toHaveAttribute('data-is-target', 'true');
		// Verify the announcer reads the position inside the «Doing» list
		await expect(liveRegion).toHaveText(
			'You have moved the item from position 1 in To Do list to position 1 in Doing list.'
		);

		// Move to the end of the «Doing» list (after its three items) with the End key
		await page.keyboard.press('End');
		// Verify the announcer reads the last position of the «Doing» list
		await expect(liveRegion).toHaveText(
			'You have moved the item from position 1 in To Do list to position 4 in Doing list.'
		);

		// Move back to the start of the «Doing» list with the Home key
		await page.keyboard.press('Home');
		// Verify the announcer reads the first position of the «Doing» list
		await expect(liveRegion).toHaveText(
			'You have moved the item from position 1 in To Do list to position 1 in Doing list.'
		);

		// Move to the end of the «Doing» list again and drop the item with the Space key
		await page.keyboard.press('End');
		await page.keyboard.press('Space');
		// Verify the announcer reads the dropped announcement with the position inside the «Doing» list
		await expect(liveRegion).toHaveText(
			'You have dropped the item. It has moved from position 1 in To Do list to position 4 in Doing list.'
		);

		// Verify To Do Item 1 was inserted at the end of the «Doing» list
		await expect(doingList.locator('.ssl-item .ssl-item-content__text')).toHaveText([
			...listItemTexts['doing'],
			'To Do Item 1',
		]);
	});

	test('should release the peer list when canceling a keyboard drag with the Escape key', async ({
		page,
	}) => {
		// Find the «To Do» and «Doing» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Get the initial order of the items to verify the starting state
		const initialToDoItems = await toDoList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		const initialDoingItems = await doingList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(initialToDoItems).toEqual(listItemTexts['to-do']);
		expect(initialDoingItems).toEqual(listItemTexts['doing']);

		// Focus the «To Do» root and select its first item (To Do Item 1)
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		const draggedItem = toDoList.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		await expect(draggedItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move right — the axis perpendicular to a vertical list — to target the «Doing» peer list
		await page.keyboard.press('ArrowRight');
		await expect(doingList).toHaveAttribute('data-is-target', 'true');
		await expect(doingList.locator('.ssl-placeholder')).toBeVisible();

		// Cancel the drag operation with the Escape key
		await page.keyboard.press('Escape');

		// Wait for cancel to start by checking the drag state changes to kbd-canceling
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-canceling');

		// Verify the «Doing» list was released right away, while the item is still returning home
		expect(await doingList.getAttribute('data-is-target')).toBe('false');

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the «Doing» placeholder is gone and both lists are unchanged
		await expect(doingList.locator('.ssl-placeholder')).toHaveCount(0);
		await expect(toDoList.locator('.ssl-item .ssl-item-content__text')).toHaveText(
			initialToDoItems
		);
		await expect(doingList.locator('.ssl-item .ssl-item-content__text')).toHaveText(
			initialDoingItems
		);

		// Verify To Do Item 1 kept the focus
		await expect(draggedItem).toBeFocused();
	});
});
