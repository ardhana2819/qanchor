import { expect, test } from '@playwright/test';

test('falls back to English for an unknown stored language across routes (FR-173)', async ({
	page
}) => {
	await page.addInitScript(() => localStorage.setItem('qanchor.language', 'fr'));
	await page.goto('/');
	const navigation = page.getByRole('navigation', { name: 'Main', exact: true });
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
		'href',
		'#main'
	);
	await navigation.getByRole('link', { name: 'Settings', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await page.reload();
	await expect(navigation).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
