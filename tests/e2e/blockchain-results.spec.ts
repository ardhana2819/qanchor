import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { markBlockchainToursSeen } from './tour-fixtures.ts';

const fixture = (name: string) =>
	JSON.parse(readFileSync(`src/lib/core/tx/fixtures/${name}.json`, 'utf8'));
const pending = fixture('evm-pending');
const approval = fixture('evm-success-call');
const sepolia = 'https://sepolia.gateway.tenderly.co';

test.beforeEach(({ page }) => markBlockchainToursSeen(page));

const help = (page: Page) => page.getByRole('button', { name: 'How to use', exact: true });
const clear = (page: Page) => page.getByRole('button', { name: 'Clear results', exact: true });

async function menu(page: Page, name: string): Promise<void> {
	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('link', { name, exact: true })
		.click();
	await expect(help(page)).toBeEnabled();
}

async function stubLookup(page: Page, sample: typeof pending): Promise<string[]> {
	const requests: string[] = [];
	await page.route(`${sepolia}/**`, async (route) => {
		const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
		if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
		const { id, method } = route.request().postDataJSON();
		requests.push(method);
		const result =
			method === 'eth_chainId'
				? '0xaa36a7'
				: method === 'eth_getTransactionByHash'
					? sample.transaction
					: sample.receipt;
		await route.fulfill({ headers, json: { jsonrpc: '2.0', id, result } });
	});
	return requests;
}

async function lookup(page: Page, hash: string): Promise<void> {
	await page.getByTestId('tx-network').selectOption({ label: 'Ethereum Sepolia' });
	await page.getByTestId('tx-hash').fill(hash);
	await page.getByTestId('tx-lookup').click();
	await expect(page.getByTestId('tx-result')).toBeVisible();
}

test('restores the exact conversion and clears only values (FR-182)', async ({ page, context }) => {
	await page.goto('/units');
	await expect(help(page)).toBeEnabled();
	await page.getByRole('radio', { name: 'Custom token' }).check();
	await page.getByTestId('units-decimals').fill('6');
	const input = page.getByRole('textbox', { name: 'base units', exact: true });
	const output = page.getByRole('textbox', { name: 'token', exact: true });
	await input.fill('1234567890123456789012345678');
	await expect(output).toHaveValue('1234567890123456789012.345678');

	await menu(page, 'Calldata decoder');
	await menu(page, 'Unit converter');
	await expect(output).toHaveValue('1234567890123456789012.345678');
	await page.reload();
	await expect(output).toHaveValue('1234567890123456789012.345678');
	await expect(input).toHaveValue('1234567890123456789012345678');
	await expect(page.getByTestId('units-decimals')).toHaveValue('6');

	const other = await context.newPage();
	try {
		await other.goto('/units');
		await expect(help(other)).toBeEnabled();
		await expect(other.getByRole('textbox', { name: 'ether', exact: true })).toHaveValue('');
	} finally {
		await other.close();
	}

	await clear(page).press('Enter');
	await expect(output).toBeFocused();
	await expect(output).toHaveValue('');
	await expect(page.getByTestId('units-decimals')).toHaveValue('6');
	await page.reload();
	await expect(help(page)).toBeEnabled();
	await expect(clear(page)).toBeDisabled();
});

test('restores a pending transaction without requesting it again (FR-182)', async ({ page }) => {
	const requests = await stubLookup(page, pending);
	await page.goto('/tx');
	await expect(help(page)).toBeEnabled();
	await lookup(page, pending.hash);
	const status = page.getByTestId('tx-result');
	await expect(status).toContainText('Pending');
	const checked = page.getByTestId('tx-last-checked');
	await expect(checked).toContainText('UTC');
	const originalTime = await checked.innerText();
	const originalRequests = [...requests];
	expect(originalRequests).toContain('eth_getTransactionByHash');

	await menu(page, 'Unit converter');
	await menu(page, 'Tx lookup');
	await expect(status).toContainText('Pending');
	await page.reload();
	await expect(status).toContainText('Pending');
	await expect(checked).toHaveText(originalTime);
	await expect(page.getByTestId('tx-hash')).toHaveValue(pending.hash);
	await expect(page.getByTestId('tx-network')).toHaveValue('eth-sepolia');
	expect(requests).toEqual(originalRequests);

	await page.getByTestId('tx-lookup').click();
	await expect.poll(() => requests.length).toBeGreaterThan(originalRequests.length);
	await expect(clear(page)).toBeEnabled();
	await clear(page).click();
	await expect(page.getByTestId('tx-hash')).toHaveValue(pending.hash);
	await page.reload();
	await expect(help(page)).toBeEnabled();
	await expect(status).toHaveCount(0);
	await expect(clear(page)).toBeDisabled();
});

test('restores a decoded call and consumes a fresh transaction hand-off once (FR-182)', async ({
	page
}) => {
	const requests = await stubLookup(page, approval);
	await page.goto('/calldata');
	await expect(help(page)).toBeEnabled();
	const form = page.getByTestId('calldata-input');
	const abi = page.getByTestId('calldata-abi');
	const calldata = '0xa9059cbb' + '11'.repeat(20).padStart(64, '0') + 'f4240'.padStart(64, '0');
	await form.fill(calldata);
	await abi.fill('transfer(address,uint256)');
	await page.getByTestId('calldata-decode').click();
	const result = page.getByTestId('calldata-result');
	await expect(result).toContainText('1000000');
	await menu(page, 'Unit converter');
	await menu(page, 'Calldata decoder');
	await expect(result).toContainText('1000000');
	await page.reload();
	await expect(result).toContainText('1000000');
	await expect(abi).toHaveValue('transfer(address,uint256)');
	expect(requests).toEqual([]);

	await menu(page, 'Tx lookup');
	await lookup(page, approval.hash);
	const beforeHandOff = [...requests];
	await page.reload();
	await expect(page.getByTestId('tx-result')).toBeVisible();
	await page.getByRole('button', { name: 'Decode input' }).click();
	await expect(page.getByTestId('calldata-function')).toHaveText('approve');
	await expect(abi).toHaveValue('');
	await expect(form).toHaveValue(approval.transaction.input);
	await clear(page).click();
	await expect(form).toHaveValue(approval.transaction.input);
	await page.reload();
	await expect(help(page)).toBeEnabled();
	await expect(result).toHaveCount(0);
	await expect(clear(page)).toBeDisabled();
	expect(requests).toEqual(beforeHandOff);
});

test('localizes a restored result and Clear results in Bahasa Indonesia (FR-182)', async ({
	page
}) => {
	await page.addInitScript(() => localStorage.setItem('qanchor.language', 'id'));
	await page.setViewportSize({ width: 375, height: 667 });
	await page.goto('/calldata');
	const localizedHelp = page.getByRole('button', { name: 'Cara pakai', exact: true });
	await expect(localizedHelp).toBeEnabled();
	await page
		.getByTestId('calldata-input')
		.fill('0xa9059cbb' + '11'.repeat(20).padStart(64, '0') + 'f4240'.padStart(64, '0'));
	await page.getByTestId('calldata-abi').fill('transfer(address,uint256)');
	await page.getByTestId('calldata-decode').click();
	await expect(page.getByTestId('calldata-result')).toContainText('Signature milikmu');
	await page.reload();
	await expect(page.getByTestId('calldata-result')).toContainText('Signature milikmu');
	await page.getByRole('button', { name: 'Hapus hasil', exact: true }).click();
	await expect(page.getByTestId('calldata-result')).toHaveCount(0);
});
