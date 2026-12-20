import { test, expect } from '@playwright/test';
import { sortItems } from '../../lib/utils/exposed.ts';
import { getDefaultItems } from '../fixtures.ts';

test.describe('Sortable List - Wrapping', () => {
	test.beforeEach(async ({ page }) => {
		// Navigate to the Wrapping page
		await page.goto('/wrapping');

		// Wait for the root element to be loaded
		await page.locator('.ssl-root').waitFor();
	});

	test('should wrap the items only when the list direction is horizontal', async ({ page }) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Verify the horizontal list wraps the items across multiple rows
		await expect(root).toHaveAttribute('aria-orientation', 'horizontal');
		await expect(root).toHaveCSS('flex-wrap', 'wrap');

		// Show the controls and find the direction selector
		await page.getByRole('button', { name: 'Show controls' }).click();
		const direction = page.locator('#direction');

		// Change the direction to vertical and verify the items no longer wrap
		await direction.selectOption('vertical');
		await expect(root).toHaveAttribute('aria-orientation', 'vertical');
		await expect(root).toHaveCSS('flex-wrap', 'nowrap');

		// Change the direction back to horizontal and verify wrapping is restored
		await direction.selectOption('horizontal');
		await expect(root).toHaveAttribute('aria-orientation', 'horizontal');
		await expect(root).toHaveCSS('flex-wrap', 'wrap');
	});

	test('should auto scroll when dragging List Item 1 to the bottom and restore the original order with the Escape key', async ({
		page,
	}) => {
		// Use a short viewport so the wrapped list extends beyond the bottom of the window
		await page.setViewportSize({ width: 800, height: 420 });
		const viewport = page.viewportSize();
		if (!viewport) throw new Error('Could not get viewport size');

		// Navigate to the Wrapping page with the auto scroll module
		await page.goto('/wrapping?autoScroll=on');
		await page.locator('.ssl-root').waitFor();

		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of the items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(20).map((item) => item.text));

		// Focus the root so keyboard events reach the list during the pointer drag
		await root.focus();
		await expect(root).toBeFocused();

		// Find the dragged item (List Item 1) and get its bounding box
		const draggedItem = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		const draggedBox = await draggedItem.boundingBox();
		if (!draggedBox) throw new Error('Could not get List Item 1 bounding box');

		// Get the initial scroll position
		const initialScroll = await page.evaluate(() => window.scrollY);

		// Start the drag from the center of the dragged item
		const pointerX = draggedBox.x + draggedBox.width / 2;
		await page.mouse.move(pointerX, draggedBox.y + draggedBox.height / 2);
		await page.mouse.down();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move to the bottom edge of the viewport to trigger auto scroll
		await page.mouse.move(pointerX, viewport.height - 10, { steps: 40 });
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-dragging');

		// Wait for the auto scroll to happen
		await page.waitForTimeout(1000);

		// Verify the window scrolled down and the placeholder moved to a lower row
		const scrollAfterScrollingDown = await page.evaluate(() => window.scrollY);
		expect(scrollAfterScrollingDown).toBeGreaterThan(initialScroll);

		const placeholder = root.locator('.ssl-placeholder');
		const placeholderBox = await placeholder.boundingBox();
		if (!placeholderBox) throw new Error('Could not get the placeholder bounding box');
		expect(placeholderBox.y + scrollAfterScrollingDown).toBeGreaterThan(
			draggedBox.y + initialScroll
		);

		// Cancel the drag operation with the Escape key while the pointer is still down
		await page.keyboard.press('Escape');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'ptr-canceling');
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');

		// Release the mouse after the cancelation has settled
		await page.mouse.up();
		await expect(draggedItem).toHaveAttribute('data-drag-state', 'idle');
		await expect(placeholder).toHaveCount(0);

		// Scroll back to the initial position and verify List Item 1 returned to its original place
		await page.evaluate((scroll) => window.scrollTo(0, scroll), initialScroll);
		const finalDraggedBox = await draggedItem.boundingBox();
		expect(finalDraggedBox).toEqual(draggedBox);

		// Verify the original order is maintained
		const finalItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(finalItems).toEqual(initialItems);
	});

	test('should drag List Item 1 to List Item 7 position and List Item 2 to List Item 8 position using mouse', async ({
		page,
	}) => {
		// Find the root element
		const root = page.locator('.ssl-root');

		// Get the initial order of the items to verify the starting state
		const initialItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(initialItems).toEqual(getDefaultItems(20).map((item) => item.text));

		// === FIRST DRAG OPERATION ===
		// Find the dragged item (List Item 1) and the target item (List Item 7)
		const draggedItem1 = root.locator('[data-item-id="list-item-1"]:not(.ssl-placeholder)');
		const targetItem1 = root.locator('[data-item-id="list-item-7"]:not(.ssl-placeholder)');

		// Get the bounding boxes for a precise drag operation
		let draggedBox = await draggedItem1.boundingBox();
		let targetBox = await targetItem1.boundingBox();

		if (!draggedBox || !targetBox)
			throw new Error('Could not get List Item 1 or List Item 7 bounding box');

		// Start drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);

		// Press the mouse down to start dragging
		await page.mouse.down();

		// Wait for the drag operation to start by checking the drag state
		await expect(draggedItem1).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move to the target position (center of List Item 7)
		await page.mouse.move(
			targetBox.x + targetBox.width / 2,
			targetBox.y + targetBox.height / 2,
			{ steps: 40 } // Smooth movement
		);

		// Release the mouse to drop
		await page.mouse.up();

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem1).toHaveAttribute('data-drag-state', 'idle');

		// Verify the final position after first drag
		let finalDraggedBox = await draggedItem1.boundingBox();
		expect(finalDraggedBox?.y).toEqual(targetBox.y);

		// Verify the order after first drag
		const itemsAfterFirstDrag = await root
			.locator('.ssl-item .ssl-item-content__text')
			.allTextContents();
		expect(itemsAfterFirstDrag).toEqual(sortItems(initialItems, 0, 6));

		// === SECOND DRAG OPERATION ===
		// Find the dragged item (List Item 2) and the target item (List Item 8)
		const draggedItem2 = root.locator('[data-item-id="list-item-2"]:not(.ssl-placeholder)');
		const targetItem2 = root.locator('[data-item-id="list-item-8"]:not(.ssl-placeholder)');

		// Get the bounding boxes for the second drag operation
		draggedBox = await draggedItem2.boundingBox();
		targetBox = await targetItem2.boundingBox();

		if (!draggedBox || !targetBox)
			throw new Error('Could not get List Item 2 or List Item 8 bounding box');

		// Start drag from the center of the dragged item
		await page.mouse.move(
			draggedBox.x + draggedBox.width / 2,
			draggedBox.y + draggedBox.height / 2
		);

		// Press the mouse down to start dragging
		await page.mouse.down();

		// Wait for the drag operation to start by checking the drag state
		await expect(draggedItem2).toHaveAttribute('data-drag-state', 'ptr-drag-starting');

		// Move to the target position (center of List Item 8)
		await page.mouse.move(
			targetBox.x + targetBox.width / 2,
			targetBox.y + targetBox.height / 2,
			{ steps: 40 } // Smooth movement
		);

		// Release the mouse to drop
		await page.mouse.up();

		// Wait for the drag operation to complete by checking the drag state returns to idle
		await expect(draggedItem2).toHaveAttribute('data-drag-state', 'idle');

		// Verify the final position after second drag
		finalDraggedBox = await draggedItem2.boundingBox();
		expect(finalDraggedBox?.y).toEqual(targetBox.y);

		// Verify the final order after both drags
		const finalItems = await root.locator('.ssl-item .ssl-item-content__text').allTextContents();
		expect(finalItems).toEqual(sortItems(sortItems(initialItems, 0, 6), 0, 7));
	});
});
