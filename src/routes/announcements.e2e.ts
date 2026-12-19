import { test, expect } from '@playwright/test';
import { openListPage } from './test-helpers.js';
import { announce, getDefaultAriaDescription } from '../lib/utils/index.ts';

test.describe('Sortable List - Basic - Announcements', () => {
	test.beforeEach(async ({ page }) => openListPage(page, '/'));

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
