import { expect, test, type Page } from '@playwright/test';
import { markBlockchainToursSeen } from './tour-fixtures.ts';

test.beforeEach(async ({ page }) => {
	await markBlockchainToursSeen(page);
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				writeText: async (text: string) => {
					document.body.dataset.clipboard = text;
				}
			}
		});
	});
});

async function navigate(page: Page, name: string, path: string): Promise<void> {
	const destination = new URL(path, page.url()).href;
	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('link', { name, exact: true })
		.click();
	await expect(page).toHaveURL(destination);
	await expect(page.getByRole('button', { name: 'How to use', exact: true })).toBeEnabled();
}

test('scientific notation cannot copy a stale conversion after navigation or refresh', async ({
	page
}) => {
	await page.goto('/units');
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	const ether = page.getByTestId('units-input-ether');
	const gwei = page.getByTestId('units-input-gwei');
	const wei = page.getByTestId('units-input-wei');
	const copyWei = page.getByTestId('units-copy-wei');
	await ether.fill('1');
	await expect(gwei).toHaveValue('1000000000');
	await expect(copyWei).toHaveAccessibleName('Copy wei');
	await expect(copyWei).toHaveAttribute('title', 'Copy wei');
	const copyTarget = await copyWei.boundingBox();
	expect(copyTarget?.width).toBeGreaterThanOrEqual(32);
	expect(copyTarget?.height).toBeGreaterThanOrEqual(32);
	await copyWei.focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('body')).toHaveAttribute('data-clipboard', '1000000000000000000');
	await ether.fill('1e3');

	for (const step of ['current', 'navigated', 'reloaded']) {
		if (step === 'navigated') {
			await navigate(page, 'Address generator', '/address');
			await navigate(page, 'Unit converter', '/units');
		}
		if (step === 'reloaded') await page.reload();
		await expect(ether).toHaveValue('1e3');
		await expect(ether).toHaveAccessibleDescription(
			'Write the number in full; scientific notation is not supported.'
		);
		await expect(gwei).toHaveValue('');
		await expect(wei).toHaveValue('');
		await expect(copyWei).toBeDisabled();
		await expect(page.getByTestId('units-copy-ether')).toBeDisabled();
	}

	await ether.fill('1000');
	await copyWei.click();
	await expect(page.locator('body')).toHaveAttribute('data-clipboard', '1000000000000000000000');
});

test('the selected chain family has a non-color cue and follows keyboard focus', async ({
	page
}) => {
	await page.goto('/units');
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	const eth = page.getByRole('radio', { name: 'Ethereum' });
	const bitcoin = page.getByRole('radio', { name: 'Bitcoin' });
	await expect(eth).toBeChecked();
	await expect(eth.locator('+ .option')).toHaveCSS('text-decoration-line', 'underline');
	await eth.focus();
	await page.keyboard.press('ArrowRight');
	await expect(bitcoin).toBeChecked();
	await expect(bitcoin).toBeFocused();
	await expect(bitcoin.locator('+ .option')).toHaveCSS('text-decoration-line', 'underline');
	await expect(eth.locator('+ .option')).toHaveCSS('text-decoration-line', 'none');
});

test('restores Tron options with the same rows and blocks copying with edited options', async ({
	page
}) => {
	await page.goto('/address');
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	const chain = page.getByRole('combobox', { name: 'Chain', exact: true });
	const count = page.getByTestId('address-count');
	const copy = page.getByRole('button', { name: 'Copy address 1', exact: true });
	const copyAll = page.getByTestId('address-copy-all');
	await chain.selectOption('tron');
	await count.fill('1');
	await page.getByTestId('address-generate').click();
	const row = page.getByTestId('address-result-row');
	await expect(row).toHaveCount(1);
	await expect(row).toContainText('Valid');
	const address = await row.getByRole('cell').nth(1).innerText();
	expect(address).toMatch(/^T/);
	await navigate(page, 'Unit converter', '/units');
	await navigate(page, 'Address generator', '/address');
	await expect(chain).toHaveValue('tron');
	await expect(count).toHaveValue('1');
	await page.reload();
	await expect(chain).toHaveValue('tron');
	await expect(count).toHaveValue('1');
	await copy.click();
	await expect(page.locator('body')).toHaveAttribute('data-clipboard', address);

	await chain.selectOption('evm');
	await expect(page.getByTestId('address-result-context')).toContainText('Previous results · Tron');
	await expect(copy).toBeDisabled();
	await expect(copyAll).toBeDisabled();
	await expect(page.getByTestId('address-download')).toBeDisabled();
	await chain.selectOption('tron');
	await count.fill('0');
	await expect(page.getByTestId('address-generate')).toBeDisabled();
	await expect(copy).toBeDisabled();
	await count.fill('1');
	await expect(copy).toBeEnabled();
});

test('keeps Bitcoin options after a row removal and identifies older saved batches', async ({
	page
}) => {
	await page.goto('/address');
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	await page.getByRole('combobox', { name: 'Chain', exact: true }).selectOption('bitcoin');
	const type = page.getByRole('combobox', { name: 'Address type', exact: true });
	const network = page.getByRole('combobox', { name: 'Network', exact: true });
	const variant = page.getByRole('checkbox', { name: 'Wrong network prefix', exact: true });
	await type.selectOption('p2pkh');
	await network.selectOption('testnet');
	await variant.check();
	await page.getByTestId('address-count').fill('2');
	await page.getByTestId('address-generate').click();
	await page.getByRole('button', { name: 'Remove address 1', exact: true }).click();
	await page.reload();
	await expect(type).toHaveValue('p2pkh');
	await expect(network).toHaveValue('testnet');
	await expect(variant).toBeChecked();
	await expect(page.getByTestId('address-count')).toHaveValue('2');
	await expect(page.getByTestId('address-result-row')).toHaveCount(2);

	await page.evaluate(() => {
		const key = 'qanchor.results.address.v1';
		const { rows, filename } = JSON.parse(sessionStorage.getItem(key)!);
		sessionStorage.setItem(key, JSON.stringify({ rows, filename }));
	});
	await page.reload();
	await expect(page.getByTestId('address-result-context')).toContainText(
		'Bitcoin · P2PKH · testnet'
	);
	await expect(type).toHaveValue('p2pkh');
	await expect(network).toHaveValue('testnet');
	const copyRow = page.getByTestId('address-copy').first();
	const copyAll = page.getByTestId('address-copy-all');
	const download = page.getByTestId('address-download');
	await expect(copyAll).toBeEnabled();

	await network.selectOption('mainnet');
	await expect(copyRow).toBeDisabled();
	await expect(copyAll).toBeDisabled();
	await expect(download).toBeDisabled();
	await expect(page.getByTestId('address-result-context')).toContainText('Previous results');
	await network.selectOption('testnet');
	await expect(copyRow).toBeEnabled();
});

test('restores amount parameters and gates old outputs when an input is invalid (FR-181)', async ({
	page
}) => {
	await page.goto('/amounts');
	await expect(page.getByRole('button', { name: 'How to use' })).toBeEnabled();
	const decimals = page.getByTestId('amounts-decimals');
	const minimum = page.getByTestId('amounts-min');
	const maximum = page.getByTestId('amounts-max');
	const generate = page.getByTestId('amounts-generate');
	const copyAll = page.getByTestId('amounts-copy-all');
	await decimals.fill('2');
	await minimum.fill('10');
	await maximum.fill('5');
	await generate.click();
	await expect(page.getByTestId('amounts-result-row')).toHaveCount(15);
	await navigate(page, 'Calldata decoder', '/calldata');
	await navigate(page, 'Amount edge cases', '/amounts');
	await expect(generate).toBeEnabled();
	await page.reload();
	await expect(decimals).toHaveValue('2');
	await expect(minimum).toHaveValue('10');
	await expect(maximum).toHaveValue('5');
	await copyAll.click();
	await expect(page.locator('body')).toHaveAttribute('data-clipboard', /Exactly the maximum/);

	await maximum.fill('5.001');
	await expect(generate).toBeDisabled();
	await expect(page.getByTestId('amounts-previous-results')).toContainText('Previous results');
	await expect(page.getByTestId('amounts-copy').first()).toBeDisabled();
	await expect(copyAll).toBeDisabled();
	await expect(page.getByTestId('amounts-download')).toBeDisabled();
	await maximum.fill('5');
	await expect(copyAll).toBeEnabled();
});
