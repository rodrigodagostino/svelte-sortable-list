import { test, expect } from '@playwright/test';
import { announce, getDefaultAriaDescription, sortItems } from '../lib/utils/index.ts';
import { getDefaultItems } from '../routes/fixtures.js';

test.describe('Sortable List - Basic', () => {
	test.beforeEach(async ({ page }) => {
		// Navigate to the Basic page
		await page.goto('/');

		// Wait for the root element to be loaded
		await page.locator('.ssl-root').waitFor();
	});

	test('should drag List Item 1 to List Item 3 position and List Item 2 to List Item 4 position using mouse', async ({
		page,
	}) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of the items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(5).map((item) => item.text));

		// === FIRST DRAG OPERATION ===
		// Find the dragged item (List Item 1) and the target item (List Item 3)
		const draggedItem1 = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		const targetItem1 = root.locator('[data-item-id="list-item-3"]:not(.ssl-placeholder)');

		// Get the bounding boxes for a precise drag operation
		let draggedBox = await draggedItem1.boundingBox();
		let targetBox = await targetItem1.boundingBox();
		if (!draggedBox || !targetBox)
			throw new Error('Could not get List Item 1 or List Item 3 bounding box');

		// Start the drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);

		// Press the mouse down to start dragging
		await page.mouse.down();

		// Wait for the drag operation to start by checking the drag state
		await expect(draggedItem1).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move to the target position (center of List Item 3)
		await page.mouse.move(
			targetBox.x + targetBox.width / 2,
			targetBox.y + targetBox.height / 2,
			{ steps: 40 } // Smooth movement
		);

		// Release the mouse to drop
		await page.mouse.up();

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem1).toHaveAttribute('data-drag-state', 'idle');

		// Verify the order after first drag
		const itemsAfterFirstDrag = await root
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(itemsAfterFirstDrag).toEqual(sortItems(initialItems, 0, 2));

		// === SECOND DRAG OPERATION ===
		// Find the dragged item (List Item 2) and the target item (List Item 4)
		const draggedItem2 = root.locator('[data-item-id="list-item-2"]:not(.ssl-placeholder)');
		const targetItem2 = root.locator('[data-item-id="list-item-4"]:not(.ssl-placeholder)');

		// Get the bounding boxes for the second drag operation
		draggedBox = await draggedItem2.boundingBox();
		targetBox = await targetItem2.boundingBox();
		if (!draggedBox || !targetBox)
			throw new Error('Could not get List Item 2 or List Item 4 bounding box');

		// Start drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);

		// Press the mouse down to start dragging
		await page.mouse.down();

		// Wait for the drag operation to start by checking the drag state
		await expect(draggedItem2).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move to the target position (center of List Item 4)
		await page.mouse.move(
			targetBox.x + targetBox.width / 2,
			targetBox.y + targetBox.height / 2,
			{ steps: 40 } // Smooth movement
		);

		// Release the mouse to drop
		await page.mouse.up();

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem2).toHaveAttribute('data-drag-state', 'idle');

		// Verify the final order after both drags
		const finalItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		const expectedItems = sortItems(sortItems(initialItems, 0, 2), 0, 3);
		expect(finalItems).toEqual(expectedItems);
	});

	test('should switch through drag states when dragging using mouse', async ({ page }) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Find the dragged item (List Item 1), its content and the target item (List Item 3)
		const draggedItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		const targetItem = root.locator('[data-item-id="list-item-3"]:not(.ssl-placeholder)');

		// Get the bounding boxes for a precise drag operation
		const draggedBox = await draggedItem.boundingBox();
		const targetBox = await targetItem.boundingBox();
		if (!draggedBox || !targetBox)
			throw new Error('Could not get List Item 1 or List Item 3 bounding box');

		// Start drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);

		// Press the mouse down to start dragging
		await page.mouse.down();

		// Wait for the drag operation to start by checking the drag state
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move to the target position (center of List Item 3)
		await page.mouse.move(
			targetBox.x + targetBox.width / 2,
			targetBox.y + targetBox.height / 2,
			{ steps: 40 } // Smooth movement
		);

		// Wait for the dragged item to move by checking the drag state changes to ptr-dragging
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');

		// Release the mouse to drop
		await page.mouse.up();

		// Wait for the drop to start by checking the drag state changes to ptr-dropping
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dropping');

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');
	});

	test('should show correct appearance when dragging using mouse', async ({ page }) => {
		// Find the dragged item (List Item 1) and its content
		const root = page.locator('.ssl-root');
		const draggedItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		const draggedItemContent = draggedItem.locator('.ssl-item-content');

		// Find the placeholder element and its content
		const placeholder = page.locator('.ssl-placeholder');
		const placeholderItemContent = placeholder.locator('.ssl-item-content');

		// Verify the dragged item is visible
		await expect(draggedItem).toBeVisible();

		// Verify the placeholder element is hidden
		await expect(placeholder).toBeHidden();

		// Verify the cursor is the grab cursor
		await expect(draggedItem).toHaveCSS('cursor', 'grab');

		// When dragging, should show grabbing cursor
		const draggedBox = await draggedItem.boundingBox();
		if (!draggedBox) throw new Error('Could not get item bounding box');

		// Start drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);

		// Press the mouse down to start dragging
		await page.mouse.down();

		// Verify the placeholder element appears during drag
		await expect(placeholder).toHaveAttribute('data-drag-state', 'ptr-drag-starting');
		await expect(placeholder).toBeVisible();

		// Verify the placeholder item content has reduced opacity
		await expect(placeholderItemContent).toHaveCSS('opacity', '0.5');

		// Check cursor changes to grabbing during drag
		await expect(draggedItem).toHaveCSS('cursor', 'grabbing');

		// Verify the placeholder item content has reduced opacity
		await expect(placeholderItemContent).toHaveCSS('opacity', '0.5');

		// Verify the dragged item is now positioned as fixed, floating above the placeholder
		await expect(draggedItem).toHaveCSS('position', 'fixed');

		// Verify the placeholder item content has the correct box-shadow
		await expect(draggedItemContent).toHaveCSS(
			'box-shadow',
			'rgb(164, 166, 181) 0px 0px 0px 1px inset, rgba(54, 57, 90, 0.1) 0px 1px 1px 0px, rgba(54, 57, 90, 0.1) 0px 2px 2px 0px, rgba(54, 57, 90, 0.1) 0px 4px 4px 0px, rgba(54, 57, 90, 0.1) 0px 6px 8px 0px, rgba(54, 57, 90, 0.1) 0px 8px 16px 0px'
		);

		// Release the mouse to drop
		await page.mouse.up();

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the dragged item returns to the normal document flow
		await expect(draggedItem).toHaveCSS('position', 'relative');

		// Verify the placeholder element disappears after drag completes
		await expect(placeholder).toBeHidden();

		// Verify the placeholder item content has no outer box-shadow
		await expect(draggedItemContent).toHaveCSS(
			'box-shadow',
			'rgb(164, 166, 181) 0px 0px 0px 1px inset'
		);

		// Verify the placeholder element disappears after drag completes
		await expect(placeholder).toBeHidden();
	});

	test('should drag List Item 1 to List Item 3 position and List Item 2 to List Item 4 position using keyboard', async ({
		page,
	}) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(5).map((item) => item.text));

		// Focus the root element
		await root.focus();

		// === FIRST DRAG OPERATION ===
		// Navigate to the first item using the arrow keys
		await page.keyboard.press('ArrowDown');

		// Verify the List Item 1 is focused
		let focusedItem = root.locator('.ssl-item[aria-selected="true"]');
		await expect(focusedItem).toContainText('List Item 1');

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move down twice to reach the List Item 3 position
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');

		// Drop the item with Space key
		await page.keyboard.press('Space');

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the order after first drag
		const itemsAfterFirstDrag = await root
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(itemsAfterFirstDrag).toEqual(sortItems(initialItems, 0, 2));

		// === SECOND DRAG OPERATION ===
		// Navigate to List Item 2 (now at the first position after the previous drag)
		await page.keyboard.press('ArrowUp');
		await page.keyboard.press('ArrowUp');

		// Verify List Item 2 is focused
		focusedItem = root.locator('.ssl-item[aria-selected="true"]');
		await expect(focusedItem).toContainText('List Item 2');

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move down three times to reach the List Item 4 position
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');

		// Drop the item with Space key
		await page.keyboard.press('Space');

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the dragged item is still focused
		await expect(focusedItem).toBeFocused();

		// Verify the final order after both drags
		const finalItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		const expectedItems = sortItems(sortItems(initialItems, 0, 2), 0, 3);
		expect(finalItems).toEqual(expectedItems);
	});

	test('should show correct appearance when dragging using keyboard', async ({ page }) => {
		// Find the root element and the item to be dragged and its content (List Item 1)
		const root = page.locator('.ssl-root');
		const draggedItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		const draggedItemContent = draggedItem.locator('.ssl-item-content');

		// Find the placeholder element and its content
		const placeholder = page.locator('.ssl-placeholder');
		const placeholderItemContent = placeholder.locator('.ssl-item-content');

		// Verify the placeholder element is hidden and the dragged item sits in the normal
		// document flow before dragging starts
		await expect(placeholder).toBeHidden();
		await expect(draggedItem).toHaveCSS('position', 'relative');

		// Focus the root element and navigate to the first item
		await root.focus();
		await page.keyboard.press('ArrowDown');

		// Verify the dragged item has the correct outline
		await expect(draggedItem).toHaveCSS('outline', '2px solid rgb(57, 58, 73)');

		// Verify the dragged item content has no outer box-shadow
		await expect(draggedItemContent).toHaveCSS(
			'box-shadow',
			'rgb(164, 166, 181) 0px 0px 0px 1px inset'
		);

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Verify the placeholder element appears in the dragged item’s place
		await expect(placeholder).toHaveAttribute('data-drag-state', 'kbd-drag-starting');
		await expect(placeholder).toBeVisible();

		// Verify the placeholder item content has reduced opacity
		await expect(placeholderItemContent).toHaveCSS('opacity', '0.5');

		// Verify the dragged item is now positioned as fixed, floating above the placeholder
		await expect(draggedItem).toHaveCSS('position', 'fixed');

		// Verify the dragged item content has the correct box-shadow
		await expect(draggedItemContent).toHaveCSS(
			'box-shadow',
			'rgb(164, 166, 181) 0px 0px 0px 1px inset, rgba(54, 57, 90, 0.1) 0px 1px 1px 0px, rgba(54, 57, 90, 0.1) 0px 2px 2px 0px, rgba(54, 57, 90, 0.1) 0px 4px 4px 0px, rgba(54, 57, 90, 0.1) 0px 6px 8px 0px, rgba(54, 57, 90, 0.1) 0px 8px 16px 0px'
		);

		// Move down twice
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');

		// Verify the dragged item remains positioned as fixed while being moved around
		await expect(draggedItem).toHaveCSS('position', 'fixed');

		// Verify the dragged item content has the correct box-shadow
		await expect(draggedItemContent).toHaveCSS(
			'box-shadow',
			'rgb(164, 166, 181) 0px 0px 0px 1px inset, rgba(54, 57, 90, 0.1) 0px 1px 1px 0px, rgba(54, 57, 90, 0.1) 0px 2px 2px 0px, rgba(54, 57, 90, 0.1) 0px 4px 4px 0px, rgba(54, 57, 90, 0.1) 0px 6px 8px 0px, rgba(54, 57, 90, 0.1) 0px 8px 16px 0px'
		);

		// Drop the item with Space key
		await page.keyboard.press('Space');

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the dragged item returns to the normal document flow
		await expect(draggedItem).toHaveCSS('position', 'relative');

		// Verify the placeholder element disappears after drag completes
		await expect(placeholder).toBeHidden();

		// Verify the dragged item content has no outer box-shadow
		await expect(draggedItemContent).toHaveCSS(
			'box-shadow',
			'rgb(164, 166, 181) 0px 0px 0px 1px inset'
		);

		// Verify the dragged item is still focused
		await expect(draggedItem).toBeFocused();

		// Verify the dragged item has the correct outline
		await expect(draggedItem).toHaveCSS('outline', '2px solid rgb(57, 58, 73)');
	});

	test('should switch through drag states when dragging using keyboard', async ({ page }) => {
		// Find the root element and focus it
		const root = page.locator('.ssl-root');
		await root.focus();

		// Navigate to the first item using the arrow keys
		await page.keyboard.press('ArrowDown');

		// Get the focused item
		const focusedItem = root.locator('.ssl-item[aria-selected="true"]');

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Verify the drag state is active
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');

		// Move down twice
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');

		// Wait for the dragged item to move by checking the drag state changes to kbd-dragging
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'kbd-dragging');

		// Drop the item with Space key
		await page.keyboard.press('Space');

		// Wait for drop to start by checking the drag state changes to kbd-dropping
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'kbd-dropping');

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'idle');
	});

	test('should cancel keyboard drag with Escape key', async ({ page }) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of the items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(5).map((item) => item.text));

		// Focus the root and navigate to the first item
		await root.focus();
		await page.keyboard.press('ArrowDown');

		// Verify the List Item 1 is focused
		const focusedItem = root.locator('.ssl-item[aria-selected="true"]');
		await expect(focusedItem).toContainText('List Item 1');
		await expect(focusedItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move down twice to reach the List Item 3 position
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');

		// Cancel the drag operation with the Escape key
		await page.keyboard.press('Escape');

		// Wait for cancel to start by checking the drag state changes to kbd-canceling
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'kbd-canceling');

		// Verify original order is maintained
		const finalItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(finalItems).toEqual(initialItems);
	});

	test('should cancel pointer drag with Escape key while the list is focused', async ({ page }) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of the items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(5).map((item) => item.text));

		// Focus the root so keyboard events reach the list during the pointer drag
		await root.focus();
		await expect(root).toBeFocused();

		// Find the dragged item (List Item 1) and the target item (List Item 3)
		const draggedItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		const targetItem = root.locator('[data-item-id="list-item-3"]:not(.ssl-placeholder)');

		// Get the bounding boxes for a precise drag operation
		const draggedBox = await draggedItem.boundingBox();
		const targetBox = await targetItem.boundingBox();
		if (!draggedBox || !targetBox)
			throw new Error('Could not get List Item 1 or List Item 3 bounding box');

		// Start drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);
		await page.mouse.down();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move to the target position (center of List Item 3)
		await page.mouse.move(
			targetBox.x + targetBox.width / 2,
			targetBox.y + targetBox.height / 2,
			{ steps: 40 } // Smooth movement
		);
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');

		// Cancel the drag operation with the Escape key while the pointer is still down
		await page.keyboard.press('Escape');

		// Verify the cancelation goes through the pointer path, not the keyboard one
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-canceling');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Release the mouse after the cancelation has settled
		await page.mouse.up();

		// Verify the release does not start a second drop
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify original order is maintained
		const finalItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(finalItems).toEqual(initialItems);

		// Verify a new pointer drag works normally after the cancelation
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
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');
		await page.mouse.up();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the new drag sorted the items
		const sortedItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(sortedItems).toEqual(sortItems(getDefaultItems(5), 0, 2).map((item) => item.text));
	});

	test('should support keyboard navigation with Home and End keys', async ({ page }) => {
		// Find the root element and its items
		const root = page.locator('.ssl-root');
		const items = root.locator('.ssl-item');

		// Focus on the root element
		await root.focus();

		// Navigate to the first item using the arrow keys
		await page.keyboard.press('ArrowDown');

		// Press End to go to the last item
		await page.keyboard.press('End');
		await expect(items.nth(4)).toBeFocused();

		// Press Home to go to the first item
		await page.keyboard.press('Home');
		await expect(items.nth(0)).toBeFocused();
	});

	test('should support keyboard drag with Home and End keys', async ({ page }) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of the items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(5).map((item) => item.text));

		// Focus on the root element
		await root.focus();

		// Navigate to the first item using the arrow keys
		await page.keyboard.press('ArrowDown');

		// Verify the List Item 1 is focused
		const focusedItem = root.locator('.ssl-item[aria-selected="true"]');
		await expect(focusedItem).toContainText('List Item 1');
		await expect(focusedItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move down to the end of the list
		await page.keyboard.press('End');

		// Drop the item with Space key
		await page.keyboard.press('Space');

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the midway order
		const midwayItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(midwayItems).toEqual(sortItems(initialItems, 0, 4));

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move down to the start of the list
		await page.keyboard.press('Home');

		// Drop the item with Space key
		await page.keyboard.press('Space');

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(focusedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the final order
		const finalItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(finalItems).toEqual(sortItems(midwayItems, 4, 0));
	});

	test('should take over a keyboard drag with a pointer click/tap', async ({ page }) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of the items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(5).map((item) => item.text));

		// Focus the root and navigate to the first item
		await root.focus();
		await page.keyboard.press('ArrowDown');

		// Verify the List Item 1 is focused
		const keyboardItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		await expect(keyboardItem).toBeFocused();

		// Start dragging with the Space key
		await page.keyboard.press('Space');

		// Move down twice to reach the List Item 3 position
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await expect(keyboardItem).toHaveAttribute('data-drag-state', 'kbd-dragging');

		// Find the item to drag with the mouse (List Item 4) and the target item (List Item 5)
		const pointerItem = root.locator('[data-item-id="list-item-4"]:not(.ssl-placeholder)');
		const targetItem = root.locator('[data-item-id="list-item-5"]:not(.ssl-placeholder)');

		// Get the bounding box of List Item 4 for a precise press
		const pointerBox = await pointerItem.boundingBox();
		if (!pointerBox) throw new Error('Could not get List Item 4 bounding box');

		// Press the mouse down on the center of List Item 4 while List Item 1 is still being dragged
		// with the keyboard
		await page.mouse.move(
			pointerBox.x + pointerBox.width / 2,
			pointerBox.y + pointerBox.height / 2
		);
		await page.mouse.down();

		// Verify the keyboard drag was canceled and List Item 1 lost focus
		await expect(keyboardItem).toHaveAttribute('data-drag-state', 'idle');
		await expect(keyboardItem).not.toBeFocused();

		// Wait for the pointer drag to start on this same press by checking the drag state
		await expect(pointerItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Get the bounding box of List Item 5 for a precise drop
		const targetBox = await targetItem.boundingBox();
		if (!targetBox) throw new Error('Could not get List Item 5 bounding box');

		// Move to the target position (center of List Item 5)
		await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, {
			steps: 40, // Smooth movement
		});

		// Release the mouse to drop
		await page.mouse.up();

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(pointerItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify List Item 1 kept its position and List Item 4 moved to the last position
		await expect(root.locator('.ssl-item .ssl-item-content__text')).toHaveText(
			sortItems(initialItems, 3, 4)
		);
	});

	test('should ignore a second touch while dragging with another one', async ({
		page,
		hasTouch,
	}) => {
		// Multi-touch can only be emulated through the Chrome DevTools Protocol on a touch device
		test.skip(!hasTouch, 'Requires touch emulation');

		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of the items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(5).map((item) => item.text));

		// Find the dragged item (List Item 1) and the target item (List Item 3)
		const draggedItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		const targetItem = root.locator('[data-item-id="list-item-3"]:not(.ssl-placeholder)');

		// Get the bounding boxes for a precise drag operation
		const draggedBox = await draggedItem.boundingBox();
		const targetBox = await targetItem.boundingBox();
		const rootBox = await root.boundingBox();
		if (!draggedBox || !targetBox || !rootBox)
			throw new Error('Could not get List Item 1, List Item 3 or root bounding box');

		// Open a CDP session to dispatch touch events with more than one touch point
		const cdp = await page.context().newCDPSession(page);
		const finger1 = {
			x: draggedBox.x + draggedBox.width / 2,
			y: draggedBox.y + draggedBox.height / 2,
			id: 1,
		};
		const finger2 = { x: rootBox.x + rootBox.width / 2, y: rootBox.y + rootBox.height + 40, id: 2 };
		const waitForFrames = () =>
			page.evaluate(
				() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
			);

		// Press the first finger down on the center of List Item 1 and move it a bit to start dragging
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger1] });
		finger1.y += 10;
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [finger1] });

		// Wait for the drag operation to start by checking the drag state
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');
		await expect(draggedItem).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 10)');

		// Press a second finger down on the page below the list and move it
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchStart',
			touchPoints: [finger1, finger2],
		});
		finger2.y += 150;
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchMove',
			touchPoints: [finger1, finger2],
		});
		await waitForFrames();

		// Verify the dragged item did not follow the second finger
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');
		await expect(draggedItem).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 10)');

		// Lift the second finger
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [finger2] });
		await waitForFrames();

		// Verify the drag operation is still in progress
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');

		// Move the first finger to the target position (center of List Item 3) in a few steps
		const steps = 10;
		const start = { x: finger1.x, y: finger1.y };
		const end = { x: targetBox.x + targetBox.width / 2, y: targetBox.y + targetBox.height / 2 };
		for (let step = 1; step <= steps; step++) {
			finger1.x = start.x + ((end.x - start.x) * step) / steps;
			finger1.y = start.y + ((end.y - start.y) * step) / steps;
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [finger1] });
			await waitForFrames();
		}

		// Lift the first finger to drop
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [finger1] });

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the order after the drag
		await expect(root.locator('.ssl-item .ssl-item-content__text')).toHaveText(
			sortItems(initialItems, 0, 2)
		);
	});

	test('should position the dragged item correctly inside an ancestor with a transform', async ({
		page,
	}) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Turn an ancestor into the containing block of fixed-positioned elements. Any `transform` does
		// (`filter`, `contain` or `will-change` too), and the dragged item is positioned with
		// `position: fixed`, so its coordinates would resolve from that ancestor instead of the viewport.
		await page.evaluate(() => {
			document.querySelector<HTMLElement>('.app-main .container')!.style.transform =
				'translateZ(0)';
		});

		// Find the dragged item (List Item 1)
		const draggedItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');

		// Get the bounding box for a precise drag operation
		const draggedBox = await draggedItem.boundingBox();
		if (!draggedBox) throw new Error('Could not get List Item 1 bounding box');

		// === POINTER DRAG ===
		// Start the drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);
		await page.mouse.down();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move the pointer down a little, without reaching the next item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2 + 20,
			{ steps: 10 }
		);
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');

		// Verify the dragged item followed the pointer from its own position
		const pointerDragBox = await draggedItem.boundingBox();
		if (!pointerDragBox) throw new Error('Could not get List Item 1 bounding box while dragging');
		expect(Math.abs(pointerDragBox.x - draggedBox.x)).toBeLessThanOrEqual(1);
		expect(Math.abs(pointerDragBox.y - (draggedBox.y + 20))).toBeLessThanOrEqual(1);

		// Release the mouse and wait for the drag operation to complete
		await page.mouse.up();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// === KEYBOARD DRAG ===
		// Focus the root, navigate to the first item and lift it with the Space key
		await root.focus();
		await page.keyboard.press('ArrowDown');
		await expect(draggedItem).toBeFocused();
		await page.keyboard.press('Space');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'kbd-drag-starting');

		// Verify the lifted item stays over its own slot
		const keyboardDragBox = await draggedItem.boundingBox();
		if (!keyboardDragBox) throw new Error('Could not get List Item 1 bounding box while lifted');
		expect(Math.abs(keyboardDragBox.x - draggedBox.x)).toBeLessThanOrEqual(1);
		expect(Math.abs(keyboardDragBox.y - draggedBox.y)).toBeLessThanOrEqual(1);

		// Cancel the drag operation with the Escape key
		await page.keyboard.press('Escape');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');
	});

	test('should only probe the fixed origin inside an ancestor with a transform', async ({
		page,
	}) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Find the dragged item (List Item 1)
		const draggedItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');

		// Find the probe the list appends to measure where fixed-positioned descendants resolve from
		const probe = root.locator('.ssl-fixed-origin-probe');

		// Get the bounding box for a precise drag operation
		const draggedBox = await draggedItem.boundingBox();
		if (!draggedBox) throw new Error('Could not get List Item 1 bounding box');

		// Start the drag from the center of the dragged item
		const pointerX = draggedBox.x + draggedBox.width / 2;
		const pointerY = draggedBox.y + draggedBox.height / 2;
		await page.mouse.move(pointerX, pointerY);
		await page.mouse.down();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Verify no probe was needed: fixed-positioned descendants resolve from the viewport
		await expect(probe).toHaveCount(0);

		// Release the mouse and wait for the drag operation to complete
		await page.mouse.up();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Turn an ancestor into the containing block of fixed-positioned elements
		await page.evaluate(() => {
			document.querySelector<HTMLElement>('.app-main .container')!.style.transform =
				'translateZ(0)';
		});

		// Start the drag again from the center of the dragged item
		await page.mouse.move(pointerX, pointerY);
		await page.mouse.down();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Verify the probe is now in place to measure the ancestor’s origin
		await expect(probe).toHaveCount(1);

		// Release the mouse and wait for the drag operation to complete
		await page.mouse.up();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Verify the probe is removed once the drag operation is over
		await expect(probe).toHaveCount(0);
	});

	test('should read correct announcements when navigating and dragging using arrow keys', async ({
		page,
	}) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Find the ARIA live region
		const liveRegion = page.locator('.ssl-announcement');

		// Focus the root element
		await root.focus();

		// Verify root’s aria-description
		await expect(root).toHaveAttribute(
			'aria-description',
			getDefaultAriaDescription(undefined, 'vertical')
		);

		// Navigate to the first item using the arrow keys
		await page.keyboard.press('ArrowDown');

		// Verify the List Item 1 is focused
		const focusedItem = root.locator('.ssl-item[aria-selected="true"]');
		await expect(focusedItem).toContainText('List Item 1');

		// Start dragging with the Space key
		await page.keyboard.press('Space');
		// Verify the announcer reads the lifted announcement
		await expect(liveRegion).toContainText(
			announce.lifted({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
			})
		);

		// Move down once to reach the List Item 2 position
		await page.keyboard.press('ArrowDown');
		// Verify the announcer reads the dragged announcement
		await expect(liveRegion).toContainText(
			announce.dragged({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
				targetItem: root.locator('.ssl-item') as unknown as HTMLLIElement,
				targetItemIndex: 1,
			})
		);

		// Move down once to reach the List Item 3 position
		await page.keyboard.press('ArrowDown');
		// Verify the announcer reads the dragged announcement
		await expect(liveRegion).toContainText(
			announce.dragged({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
				targetItem: root.locator('.ssl-item') as unknown as HTMLLIElement,
				targetItemIndex: 2,
			})
		);

		// Drop the item with Space key
		await page.keyboard.press('Space');
		// Verify the announcer reads the dropped announcement
		await expect(liveRegion).toContainText(
			announce.dropped({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
				targetItem: root.locator('.ssl-item') as unknown as HTMLLIElement,
				targetItemIndex: 2,
			})
		);
	});

	test('should read correct announcements when navigating and dragging using Home and End keys', async ({
		page,
	}) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Find the ARIA live region
		const liveRegion = page.locator('.ssl-announcement');

		// Focus the root element
		await root.focus();

		// Navigate to the first item using the arrow keys
		await page.keyboard.press('ArrowDown');

		// Verify the List Item 1 is focused
		const focusedItem = root.locator('.ssl-item[aria-selected="true"]');
		await expect(focusedItem).toContainText('List Item 1');

		// Start dragging with the Space key
		await page.keyboard.press('Space');
		// Verify the announcer reads the lifted announcement
		await expect(liveRegion).toContainText(
			announce.lifted({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
			})
		);

		// Move down to the end of the list to reach the List Item 5 position
		await page.keyboard.press('End');
		// Verify the announcer reads the dragged announcement
		await expect(liveRegion).toContainText(
			announce.dragged({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
				targetItem: root.locator('.ssl-item') as unknown as HTMLLIElement,
				targetItemIndex: 4,
			})
		);

		// Drop the item with Space key
		await page.keyboard.press('Space');
		// Verify the announcer reads the dropped announcement
		await expect(liveRegion).toContainText(
			announce.dropped({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
				targetItem: root.locator('.ssl-item') as unknown as HTMLLIElement,
				targetItemIndex: 4,
			})
		);

		// Start dragging with the Space key
		await page.keyboard.press('Space');
		// Verify the announcer reads the lifted announcement
		await expect(liveRegion).toContainText(
			announce.lifted({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 4,
				draggedItemType: 'item',
			})
		);

		// Move up to the start of the list to reach the List Item 2 position
		await page.keyboard.press('Home');
		// Verify the announcer reads the dragged announcement
		await expect(liveRegion).toContainText(
			announce.dragged({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 4,
				draggedItemType: 'item',
				targetItem: root.locator('.ssl-item') as unknown as HTMLLIElement,
				targetItemIndex: 0,
			})
		);

		// Drop the item with Space key
		await page.keyboard.press('Space');
		// Verify the announcer reads the dropped announcement
		await expect(liveRegion).toContainText(
			announce.dropped({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 4,
				draggedItemType: 'item',
				targetItem: root.locator('.ssl-item') as unknown as HTMLLIElement,
				targetItemIndex: 0,
			})
		);
	});

	test('should read correct announcements when canceling keyboard drag with Escape key', async ({
		page,
	}) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Find the ARIA live region
		const liveRegion = page.locator('.ssl-announcement');

		// Focus the root element
		await root.focus();

		// Navigate to the first item using the arrow keys
		await page.keyboard.press('ArrowDown');

		// Verify the List Item 1 is focused
		const focusedItem = root.locator('.ssl-item[aria-selected="true"]');
		await expect(focusedItem).toContainText('List Item 1');

		// Start dragging with the Space key
		await page.keyboard.press('Space');
		// Verify the announcer reads the lifted announcement
		await expect(liveRegion).toContainText(
			announce.lifted({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
			})
		);

		// Move down 4 times to reach the List Item 5 position
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		// Verify the announcer reads the dragged announcement
		await expect(liveRegion).toContainText(
			announce.dragged({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
				targetItem: root.locator('.ssl-item') as unknown as HTMLLIElement,
				targetItemIndex: 4,
			})
		);

		// Cancel the drag operation with the Escape key
		await page.keyboard.press('Escape');
		// Verify the announcer reads the dropped announcement
		await expect(liveRegion).toContainText(
			announce.canceled({
				sourceList: root as unknown as HTMLUListElement,
				draggedItem: focusedItem as unknown as HTMLLIElement,
				draggedItemIndex: 0,
				draggedItemType: 'item',
			})
		);
	});
});
