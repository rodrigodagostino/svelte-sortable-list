import type { Page } from '@playwright/test';

export async function openListPage(page: Page, path: string) {
	await page.goto(path);
	await page.locator('.ssl-root').first().waitFor();
}
