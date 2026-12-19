import { test, expect } from '@playwright/test';
import { openListPage } from '../test-helpers.js';
import { sortItems } from '../../lib/utils/exposed.ts';
import { listItemTexts } from './test-helpers.js';

test.describe('Sortable List - Multiple Lists - Interruptions', () => {
	test.beforeEach(async ({ page }) => openListPage(page, '/multiple-lists'));

	test('should end an in-flight peer drop transition when starting a new drag on another list using pointer', async ({
		page,
	}) => {
		// Find the «To Do», «Doing» and «Done» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Drag To Do Item 1 into the «Doing» list. Flush the last pointer move before release.
		const draggedItem1 = page.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		const targetItem = doingList.locator('[data-item-id="doing-item-1"]:not(.ssl-placeholder)');
		const draggedBox = await draggedItem1.boundingBox();
		const targetBox = await targetItem.boundingBox();
		if (!draggedBox || !targetBox)
			throw new Error('Could not get To Do Item 1 or Doing Item 1 bounding box');

		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);
		await page.mouse.down();
		await expect(draggedItem1).toHaveAttribute('data-drag-state', 'ptr-drag-starting');
		await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, {
			steps: 40,
		});
		await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
		await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2);
		await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
		await page.mouse.up();

		// Verify the drop transition is under way — still mid-flight, not yet idle
		await expect(draggedItem1).toHaveAttribute('data-drag-state', 'ptr-dropping');

		// Without waiting for the 320ms transition to finish, immediately start a new drag on
		// the «Done» list — a peer that wasn’t involved in the first move
		const draggedItem2 = doingList.locator('[data-item-id="doing-item-1"]:not(.ssl-placeholder)');
		const draggedBox2 = await draggedItem2.boundingBox();
		if (!draggedBox2) throw new Error('Could not get Doing Item 1 bounding box');

		const startTime = Date.now();
		await page.mouse.move(
			draggedBox2.x + draggedBox2.width / 2,
			draggedBox2.y + draggedBox2.height / 2
		);
		await page.mouse.down();

		// Verify the interrupted peer transition settles to idle well before its 320ms duration
		await expect(draggedItem1).toHaveAttribute('data-drag-state', 'idle');
		expect(Date.now() - startTime).toBeLessThan(240);

		// Verify the first move completed correctly in spite of the interruption
		await expect(toDoList.locator('[data-item-id="to-do-item-1"]')).toHaveCount(0);
		await expect(doingList.locator('[data-item-id="to-do-item-1"]')).toBeVisible();

		// Verify the new drag on «Done» started normally
		await expect(draggedItem2).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Drop it back in place to leave the page in a clean state
		await page.mouse.up();
		await expect(draggedItem2).toHaveAttribute('data-drag-state', 'idle');
	});

	test('should end an in-flight peer drop transition when starting a new drag on another list using keyboard', async ({
		page,
	}) => {
		// Find the «To Do», «Doing» and «Done» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');
		const doneList = page.locator('[data-list-id="done"]');

		// Drag To Do Item 1 into the «Doing» list using the keyboard
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		const draggedItem = page.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');
		await page.keyboard.press('ArrowRight');
		await expect(doingList).toHaveAttribute('data-is-target', 'true');
		await page.keyboard.press('Space');

		// Verify the drop transition is under way — still mid-flight, not yet idle
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-dropping');

		// Without waiting for the 320ms transition to finish, immediately focus the «Done» list —
		// a peer that wasn’t involved in the first move. `interruptDropTransition()` runs on every
		// keydown, so this first ArrowDown is what interrupts the pending transition.
		await doneList.focus();
		const startTime = Date.now();
		await page.keyboard.press('ArrowDown');

		// Verify the interrupted peer transition settles to idle well before its 320ms duration
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');
		expect(Date.now() - startTime).toBeLessThan(240);

		// Verify the first move completed correctly in spite of the interruption
		await expect(toDoList.locator('[data-item-id="to-do-item-1"]')).toHaveCount(0);
		await expect(doingList.locator('[data-item-id="to-do-item-1"]')).toBeVisible();

		// Verify «Done» received focus normally and can now start its own drag
		const doneDraggedItem = doneList.locator('[data-item-id="done-item-1"]:not(.ssl-placeholder)');
		await expect(doneDraggedItem).toBeFocused();
		await page.keyboard.press('Space');
		await expect(doneDraggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');

		// Drop it back in place to leave the page in a clean state
		await page.keyboard.press('Space');
		await expect(doneDraggedItem).toHaveAttribute('data-drag-state', 'idle');
	});

	test('should navigate from the dropped item’s new position when pressing an arrow key before the peer drop transition finishes', async ({
		page,
	}) => {
		// Find the «To Do» and «Doing» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Focus the «To Do» root and select its third item (To Do Item 3)
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		const draggedItem = page.locator('[data-item-id="to-do-item-3"]:not(.ssl-placeholder)');
		await expect(draggedItem).toBeFocused();

		// Start dragging with the Space key and move right to target the «Doing» peer list
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');
		await page.keyboard.press('ArrowRight');
		await expect(doingList).toHaveAttribute('data-is-target', 'true');

		// Drop the item with the Space key
		await page.keyboard.press('Space');

		// Verify the drop transition is under way — still mid-flight, not yet idle
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-dropping');

		// Without waiting for the 320ms transition to finish, press ArrowDown while the dropped item
		// still has focus. This interrupts the transition, and the item crosses into «Doing» at once.
		await page.keyboard.press('ArrowDown');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify To Do Item 3 landed in the «Doing» list right after Doing Item 2
		const doingItemsAfterDrag = await doingList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(doingItemsAfterDrag).toEqual([
			'Doing Item 1',
			'Doing Item 2',
			'To Do Item 3',
			'Doing Item 3',
		]);

		// Verify focus moved to the item below To Do Item 3 in its new list, not to an item in «To Do»
		await expect(doingList.locator('[data-item-id="doing-item-3"]')).toBeFocused();

		// Verify only the focused item is selected, and «To Do» no longer points at the item it lost
		await expect(page.locator('.ssl-item[aria-selected="true"]')).toHaveCount(1);
		await expect(toDoList).not.toHaveAttribute('aria-activedescendant');
		await expect(doingList).toHaveAttribute('aria-activedescendant', 'doing-item-3');
	});

	test('should not let a keyboard drag start on a peer list while a pointer drag is in progress', async ({
		page,
	}) => {
		// Find the «To Do» and «Doing» list roots
		const toDoList = page.locator('[data-list-id="to-do"]');
		const doingList = page.locator('[data-list-id="doing"]');

		// Get the initial order of the items to verify the starting state
		const initialToDoItems = await toDoList
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(initialToDoItems).toEqual(listItemTexts['to-do']);

		// Find the dragged item (To Do Item 1) and the target item (To Do Item 3)
		const draggedItem = toDoList.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		const targetItem = toDoList.locator('[data-item-id="to-do-item-3"]:not(.ssl-placeholder)');
		const draggedBox = await draggedItem.boundingBox();
		const targetBox = await targetItem.boundingBox();
		if (!draggedBox || !targetBox)
			throw new Error('Could not get To Do Item 1 or To Do Item 3 bounding box');

		// Start dragging To Do Item 1 with the mouse and hold it
		await page.mouse.move(draggedBox.x + 16, draggedBox.y + draggedBox.height / 2);
		await page.mouse.down();
		await page.mouse.move(draggedBox.x + 16, draggedBox.y + draggedBox.height, { steps: 10 });
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');
		await expect(toDoList).toHaveAttribute('data-is-source', 'true');

		// Focus the «Doing» root and select its first item (Doing Item 1)
		await doingList.focus();
		await page.keyboard.press('ArrowDown');
		const peerItem = doingList.locator('[data-item-id="doing-item-1"]:not(.ssl-placeholder)');
		await expect(peerItem).toBeFocused();

		// Try to start a second drag with the Space key while the pointer drag is still in progress
		await page.keyboard.press('Space');

		// Verify the peer list did not start a drag and did not take the source list over
		await expect(peerItem).toHaveAttribute('data-drag-state', 'idle');
		await expect(doingList).toHaveAttribute('data-is-source', 'false');
		await expect(toDoList).toHaveAttribute('data-is-source', 'true');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');

		// Move the mouse to the target position (To Do Item 3) and release it
		await page.mouse.move(draggedBox.x + 16, targetBox.y + targetBox.height / 2, { steps: 40 });
		await page.mouse.up();

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify To Do Item 1 moved to the To Do Item 3 position and the «Doing» list is untouched
		await expect(toDoList.locator('.ssl-item .ssl-item-content__text')).toHaveText(
			sortItems(initialToDoItems, 0, 2)
		);
		await expect(doingList.locator('.ssl-item .ssl-item-content__text')).toHaveText(
			listItemTexts['doing']
		);
	});

	test('should take over a keyboard drag in one list with a pointer click/tap on a peer list', async ({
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

		// Get the bounding box of Doing Item 2 before anything moves
		const doingItem2Box = await doingList
			.locator('[data-item-id="doing-item-2"]:not(.ssl-placeholder)')
			.boundingBox();
		if (!doingItem2Box) throw new Error('Could not get Doing Item 2 bounding box');

		// Focus the «To Do» root and select its first item (To Do Item 1)
		await toDoList.focus();
		await page.keyboard.press('ArrowDown');
		const keyboardItem = toDoList.locator('[data-item-id="to-do-item-1"]:not(.ssl-placeholder)');
		await expect(keyboardItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move right — the axis perpendicular to a vertical list — to target the «Doing» peer list
		await page.keyboard.press('ArrowRight');
		await expect(keyboardItem).toHaveAttribute('data-drag-state', 'kbd-dragging');
		await expect(doingList).toHaveAttribute('data-is-target', 'true');

		// Wait for Doing Item 1 to finish shifting down one slot (to the Doing Item 2 position) to make
		// room for To Do Item 1, otherwise the press below could land on To Do Item 1 instead
		const pointerItem = doingList.locator('[data-item-id="doing-item-1"]:not(.ssl-placeholder)');
		await expect
			.poll(async () => (await pointerItem.boundingBox())?.y)
			.toBeCloseTo(doingItem2Box.y, 0);

		// Get the bounding box of Doing Item 1 for a precise press
		const pointerBox = await pointerItem.boundingBox();
		if (!pointerBox) throw new Error('Could not get Doing Item 1 bounding box');

		// Press the mouse down near the left edge of Doing Item 1 while To Do Item 1 is still being
		// dragged with the keyboard (its center falls inside the auto-scroll zone on narrow screens)
		const pressX = pointerBox.x + 16;
		const pressY = pointerBox.y + pointerBox.height / 2;
		await page.mouse.move(pressX, pressY);
		await page.mouse.down();

		// Verify the keyboard drag was canceled and To Do Item 1 lost focus
		await expect(keyboardItem).toHaveAttribute('data-drag-state', 'idle');
		await expect(keyboardItem).not.toBeFocused();

		// Verify «Doing» is no longer flagged as the target, and its placeholder for To Do Item 1 is gone
		await expect(doingList).toHaveAttribute('data-is-target', 'false');
		await expect(doingList.locator('.ssl-placeholder[data-item-id="to-do-item-1"]')).toHaveCount(0);

		// Wait for the pointer drag to start on this same press by checking the drag state
		await expect(pointerItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Find the target item (Doing Item 3) and wait for it to settle back after the canceled hover
		const targetItem = doingList.locator('[data-item-id="doing-item-3"]:not(.ssl-placeholder)');
		await expect
			.poll(() => targetItem.evaluate((item) => getComputedStyle(item).transform))
			.toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);

		// Get the bounding boxes for a precise drag operation
		const settledPointerBox = await pointerItem.boundingBox();
		const targetBox = await targetItem.boundingBox();
		if (!settledPointerBox || !targetBox)
			throw new Error('Could not get Doing Item 1 or Doing Item 3 bounding box');

		// Move by the distance between Doing Item 1 and Doing Item 3 to reach the target position
		await page.mouse.move(
			pressX + (targetBox.x - settledPointerBox.x),
			pressY + (targetBox.y - settledPointerBox.y),
			{ steps: 40 } // Smooth movement
		);

		// Release the mouse to drop
		await page.mouse.up();

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(pointerItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the «To Do» list remains unaffected
		await expect(toDoList.locator('.ssl-item .ssl-item-content__text')).toHaveText(
			initialToDoItems
		);

		// Verify the order within the «Doing» list after the drag
		await expect(doingList.locator('.ssl-item .ssl-item-content__text')).toHaveText(
			sortItems(initialDoingItems, 0, 2)
		);
	});
});
