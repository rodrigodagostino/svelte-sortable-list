import { test, expect } from '@playwright/test';
import { openListPage } from './test-helpers.js';
import { sortItems } from '../lib/utils/exposed.ts';
import { getDefaultItems } from './fixtures.js';

test.describe('Sortable List - Basic - Pointer', () => {
	test.beforeEach(async ({ page }) => openListPage(page, '/'));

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
});
