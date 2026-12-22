import { expect, test } from '@playwright/test';
import { scanA11y } from './helpers.ts';
import { markBlockchainToursSeen } from './tour-fixtures.ts';

const tools = [
	{ path: 'address', steps: 3, first: 'Choose Generate or Validate' },
	{ path: 'units', steps: 3, first: 'Choose a unit family' },
	{ path: 'tx', steps: 4, first: 'Select the transaction network' },
	{ path: 'calldata', steps: 4, first: 'Paste EVM calldata' },
	{ path: 'wallets', steps: 2, first: 'Add a public testnet address' }
] as const;

for (const tool of tools) {
	test(`${tool.path} opens once and can be replayed (FR-179)`, async ({ page }) => {
		await page.goto(`/${tool.path}`);
		const dialog = page.getByRole('dialog');
		await expect(dialog.getByRole('heading', { name: tool.first })).toBeFocused();
		for (let index = 1; index <= tool.steps; index += 1) {
			await expect(
				dialog.getByText(`Step ${index} of ${tool.steps}`, { exact: true })
			).toBeVisible();
			await expect(dialog.locator('.spotlight')).toBeInViewport();
			if (index < tool.steps) {
				await dialog.getByRole('button', { name: 'Next', exact: true }).click();
			}
		}
		await dialog.getByRole('button', { name: 'Done', exact: true }).click();
		const help = page.getByRole('button', { name: 'How to use', exact: true });
		await expect(help).toBeFocused();
		await page.reload();
		await expect(help).toBeVisible();
		await expect(help).toBeEnabled();
		await expect(dialog).toHaveCount(0);
		await help.press('Enter');
		await expect(dialog.getByText(`Step 1 of ${tool.steps}`)).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(help).toBeFocused();
		await expect(page.getByRole('link', { name: /^See documentation/ })).toHaveAttribute(
			'href',
			`/guide#${tool.path}`
		);
	});
}

test('keeps the Validate tab and its input while showing the contextual tour', async ({ page }) => {
	await markBlockchainToursSeen(page);
	await page.goto('/address');
	await page.getByRole('tab', { name: 'Validate' }).click();
	const input = page.getByTestId('address-validate-input');
	await input.fill('0x1234');
	await page.getByRole('button', { name: 'How to use', exact: true }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: 'Next', exact: true }).click();
	await expect(dialog.getByText('Step 2 of 3')).toBeVisible();
	await expect(dialog.locator('.spotlight')).toBeInViewport();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('tab', { name: 'Validate' })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await expect(input).toHaveValue('0x1234');
});

test('shows all five tours in Indonesian on a narrow dark screen', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await page.addInitScript(() => localStorage.setItem('qanchor.language', 'id'));
	for (const tool of tools) {
		await page.goto(`/${tool.path}`);
		const dialog = page.getByRole('dialog');
		await expect(dialog.getByText(`Langkah 1 dari ${tool.steps}`, { exact: true })).toHaveCount(1);
		expect(await scanA11y(page)).toEqual([]);
		for (let index = 1; index <= tool.steps; index += 1) {
			await expect(dialog.getByText(`Langkah ${index} dari ${tool.steps}`)).toBeVisible();
			await expect(dialog.locator('.spotlight')).toBeInViewport();
			await expect(dialog.getByRole('heading')).toBeInViewport();
			const button = dialog.getByRole('button', {
				name: index === tool.steps ? 'Selesai' : 'Lanjut'
			});
			await expect(button).toBeInViewport();
			await button.click();
		}
		await expect(page.getByRole('link', { name: /^Lihat dokumentasi/ })).toHaveAttribute(
			'target',
			'_blank'
		);
	}
});
