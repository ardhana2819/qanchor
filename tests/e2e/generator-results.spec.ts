import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { markBlockchainToursSeen } from './tour-fixtures.ts';

test.beforeEach(async ({ page }) => {
	await markBlockchainToursSeen(page);
});

const generate = (page: Page) => page.getByRole('button', { name: 'Generate', exact: true });
const clear = (page: Page) => page.getByRole('button', { name: 'Clear results', exact: true });

async function leaveAndReturn(page: Page, name: string, path: string): Promise<void> {
	const menu = page.getByRole('navigation', { name: 'Main' });
	await menu.getByRole('link', { name: 'QAnchor', exact: true }).click();
	await expect(page).toHaveURL(/\/$/);
	await menu.getByRole('link', { name, exact: true }).click();
	await expect(page).toHaveURL(new URL(path, page.url()).href);
}

async function downloadJson<T>(page: Page, prefix: string): Promise<T> {
	await page.getByTestId(`${prefix}-export-format`).selectOption('json');
	const [file] = await Promise.all([
		page.waitForEvent('download'),
		page.getByTestId(`${prefix}-download`).click()
	]);
	return JSON.parse(await readFile((await file.path())!, 'utf8')) as T;
}

test('keeps addresses in the same tab and exports only remaining rows (FR-181)', async ({
	page,
	context
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				writeText: async (text: string) => {
					document.body.dataset.clipboard = text;
				}
			}
		});
	});
	await page.goto('/address');
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	const count = page.getByRole('textbox', { name: 'Valid addresses' });
	await count.fill('3');
	await generate(page).click();
	const rows = page.getByTestId('address-result-row');
	await expect(rows).toHaveCount(3);
	const initial = await rows.allTextContents();

	await leaveAndReturn(page, 'Address generator', '/address');
	await expect(rows).toHaveCount(3);
	expect(await rows.allTextContents()).toEqual(initial);
	await page.reload();
	await expect(rows).toHaveCount(3);
	expect(await rows.allTextContents()).toEqual(initial);

	const secondTab = await context.newPage();
	try {
		await secondTab.goto('/address');
		await expect(secondTab.getByRole('button', { name: 'How to use' })).toBeEnabled();
		await expect(secondTab.getByTestId('address-result-row')).toHaveCount(0);
	} finally {
		await secondTab.close();
	}

	const initialExport = await downloadJson<{ address: string }[]>(page, 'address');
	await page.getByRole('button', { name: 'Remove address 2' }).press('Enter');
	await expect(page.getByRole('button', { name: 'Remove address 3' })).toBeFocused();
	await expect(rows).toHaveCount(2);
	await leaveAndReturn(page, 'Address generator', '/address');
	await expect(rows).toHaveCount(2);
	const remaining = await downloadJson<{ address: string }[]>(page, 'address');
	expect(remaining).toEqual([initialExport[0], initialExport[2]]);
	await page.getByTestId('address-copy-all').click();
	await expect.poll(() => page.locator('body').getAttribute('data-clipboard')).not.toBeNull();
	expect(JSON.parse((await page.locator('body').getAttribute('data-clipboard'))!)).toEqual(
		remaining
	);

	await count.fill('4');
	await clear(page).click();
	await expect(count).toHaveValue('4');
	await expect(page.getByRole('heading', { name: 'Results' })).toBeFocused();
	await page.reload();
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	await expect(rows).toHaveCount(0);
	await expect(page.getByTestId('address-copy-all')).toBeDisabled();

	await count.fill('1');
	await generate(page).click();
	await page.getByRole('button', { name: 'Remove address 1' }).click();
	await expect(page.getByRole('heading', { name: 'Results' })).toBeFocused();
	await leaveAndReturn(page, 'Address generator', '/address');
	await expect(rows).toHaveCount(0);
});

test('restores exact amount inputs and replaces the previous batch on Generate (FR-181)', async ({
	page
}) => {
	await page.goto('/amounts');
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	const decimals = page.getByRole('textbox', { name: 'Decimals', exact: true });
	const maximum = page.getByRole('textbox', { name: 'Maximum', exact: true });
	await decimals.fill('6');
	await maximum.fill('1234567890123456789012.345678');
	await generate(page).click();
	const initial = await downloadJson<{ input: string }[]>(page, 'amounts');
	expect(initial.some(({ input }) => input === '1234567890123456789012.345679')).toBe(true);

	await leaveAndReturn(page, 'Amount edge cases', '/amounts');
	await expect(page.getByTestId('amounts-copy-all')).toBeEnabled();
	expect(await downloadJson(page, 'amounts')).toEqual(initial);
	await page.reload();
	expect(await downloadJson(page, 'amounts')).toEqual(initial);

	await expect(maximum).toHaveValue('1234567890123456789012.345678');
	await maximum.fill('');
	await decimals.fill('2');
	await generate(page).click();
	expect(await downloadJson(page, 'amounts')).not.toEqual(initial);
	await clear(page).click();
	await expect(decimals).toHaveValue('2');
	await page.reload();
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	await expect(page.getByTestId('amounts-copy-all')).toBeDisabled();
});

test('restores the full Dummy data export, including rows outside the preview (FR-181)', async ({
	page
}) => {
	await page.goto('/dummy-data', { waitUntil: 'networkidle' });
	const rowCount = page.getByRole('textbox', { name: 'Rows', exact: true });
	const seed = page.getByTestId('dummy-seed-input');
	await seed.fill('tab-result-test');
	await rowCount.fill('10000');
	await generate(page).click();
	await expect(page.getByTestId('dummy-row-count')).toContainText('10,000');
	const initial = await downloadJson<object[]>(page, 'dummy');
	expect(initial).toHaveLength(10000);
	await expect(page.getByTestId('dummy-preview-row')).toHaveCount(100);
	await leaveAndReturn(page, 'Dummy data', '/dummy-data');
	await expect(page.getByTestId('dummy-seed')).toHaveText('tab-result-test');
	await page.reload();
	await expect(page.getByTestId('dummy-seed')).toHaveText('tab-result-test');
	expect(await downloadJson(page, 'dummy')).toEqual(initial);
	await seed.fill('new seed');
	await clear(page).click();
	await expect(seed).toHaveValue('new seed');
	await expect(page.getByTestId('dummy-preview-row')).toHaveCount(0);
	await leaveAndReturn(page, 'Dummy data', '/dummy-data');
	await expect(page.getByTestId('dummy-copy-all')).toBeDisabled();
});

test('invalid stored batches do not block the generators (FR-181)', async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() => {
		sessionStorage.setItem('qanchor.results.address.v1', '{');
		sessionStorage.setItem('qanchor.results.amounts.v1', '{"decimals":"99"}');
		sessionStorage.setItem(
			'qanchor.results.dummy.v1',
			'{"version":1,"seed":"test","settings":null}'
		);
	});
	for (const [tool, path] of [
		['address', 'address'],
		['amounts', 'amounts'],
		['dummy', 'dummy-data']
	]) {
		await page.goto(`/${path}`, { waitUntil: 'networkidle' });
		await expect(clear(page)).toBeDisabled();
		if (tool === 'amounts') {
			await page.getByRole('textbox', { name: 'Decimals', exact: true }).fill('6');
		}
		await generate(page).click();
		await expect(page.getByTestId(`${tool}-copy-all`)).toBeEnabled();
	}
});

test('keeps navigation usable when session storage is blocked (FR-181)', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(window, 'sessionStorage', {
			get: () => {
				throw new DOMException('Blocked in this test', 'SecurityError');
			}
		});
	});
	await page.goto('/amounts');
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	await page.getByRole('textbox', { name: 'Decimals', exact: true }).fill('6');
	await generate(page).click();
	await expect(page.getByTestId('amounts-copy-all')).toBeEnabled();
	await leaveAndReturn(page, 'Amount edge cases', '/amounts');
	await expect(page.getByTestId('amounts-copy-all')).toBeEnabled();
	await clear(page).click();
	await leaveAndReturn(page, 'Amount edge cases', '/amounts');
	await expect(page.getByTestId('amounts-copy-all')).toBeDisabled();
});
