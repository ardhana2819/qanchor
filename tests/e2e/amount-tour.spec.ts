import { expect, test, type Page } from '@playwright/test';
import { scanA11y } from './helpers.ts';

const tour = (page: Page) => page.getByRole('dialog');

test('opens once, highlights each step and can be reopened without losing input or results (FR-178)', async ({
	page
}) => {
	await page.goto('/amounts');
	const dialog = tour(page);
	await expect(dialog.getByText('Step 1 of 4')).toBeVisible();
	await expect(dialog.getByRole('heading', { name: 'Choose the token decimals' })).toBeFocused();
	await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
	const next = dialog.getByRole('button', { name: 'Next', exact: true });
	const targets = ['decimals', 'limits', 'generate', 'results'];
	for (const [index, target] of targets.entries()) {
		if (index > 0) await next.click();
		await expect(dialog.getByText(`Step ${index + 1} of 4`)).toBeVisible();
		await expect
			.poll(() =>
				page.evaluate((targetKey) => {
					const target = document
						.querySelector(`[data-amount-tour="${targetKey}"]`)
						?.getBoundingClientRect();
					const spot = document.querySelector('dialog .spotlight')?.getBoundingClientRect();
					return !!(
						target &&
						spot &&
						spot.left <= target.left &&
						spot.right >= target.right &&
						spot.top <= target.top &&
						spot.bottom >= target.bottom
					);
				}, target)
			)
			.toBe(true);
	}
	await dialog.getByRole('button', { name: 'Back', exact: true }).click();
	await expect(dialog.getByText('Step 3 of 4')).toBeVisible();
	await next.click();
	await dialog.getByRole('button', { name: 'Done' }).click();
	const help = page.getByRole('button', { name: 'How to use', exact: true });
	await expect(help).toBeFocused();
	await page.reload();
	await expect(dialog).toHaveCount(0);
	await expect(help).toBeVisible();
	const decimals = page.getByTestId('amounts-decimals');
	await decimals.fill('6');
	await page.getByRole('button', { name: 'Generate', exact: true }).click();
	const results = page.getByRole('table', { name: 'Edge-case amounts' });
	await expect(results).toContainText('0.000001');
	await help.press('Enter');
	await expect(dialog.getByText('Step 1 of 4')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
	await expect(help).toBeFocused();
	await expect(decimals).toHaveValue('6');
	await expect(results).toContainText('0.000001');
});

test('fits at 375 px in Bahasa Indonesia and opens the documentation in another tab', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await page.addInitScript(() => localStorage.setItem('qanchor.language', 'id'));
	await page.goto('/amounts');
	const dialog = tour(page);
	await expect(dialog.getByText('Langkah 1 dari 4')).toHaveCount(1);
	expect(await scanA11y(page)).toEqual([]);
	for (let index = 1; index <= 4; index += 1) {
		await expect(dialog.getByText(`Langkah ${index} dari 4`)).toBeVisible();
		await expect(dialog.getByRole('heading')).toBeInViewport();
		const button = dialog.getByRole('button', { name: index === 4 ? 'Selesai' : 'Lanjut' });
		await expect(button).toBeInViewport();
		if (index < 4) await button.click();
	}
	await dialog.getByRole('button', { name: 'Tutup tur' }).click();
	const [docs] = await Promise.all([
		page.waitForEvent('popup'),
		page.getByRole('link', { name: /^Lihat dokumentasi/ }).click()
	]);
	await expect(docs).toHaveURL('/guide#amounts');
	await expect(page).toHaveURL('/amounts');
});

test('keeps the manual tour available when storage is blocked', async ({ page }) => {
	await page.addInitScript(() => {
		const setItem = Storage.prototype.setItem;
		Storage.prototype.setItem = function (key: string, value: string) {
			if (key === 'qanchor.tour.amounts.v1') throw new DOMException('Blocked', 'SecurityError');
			setItem.call(this, key, value);
		};
	});
	await page.goto('/amounts');
	await expect(tour(page)).toHaveCount(0);
	await page.getByRole('button', { name: 'How to use', exact: true }).click();
	await expect(tour(page).getByText('Step 1 of 4')).toBeVisible();
});
