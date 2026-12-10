import { expect, test } from '@playwright/test';
import { appOpened, scanA11y } from './helpers.ts';
import { markBlockchainToursSeen } from './tour-fixtures.ts';

// These workflows exercise the tools after first-visit onboarding.
test.beforeEach(({ page }) => markBlockchainToursSeen(page));

const tools = ['address', 'amounts', 'units', 'tx', 'calldata', 'wallets'] as const;

for (const locale of ['en', 'id'] as const) {
	const english = locale === 'en';
	const guide = english ? 'QAnchor guide' : 'Panduan QAnchor';
	const basics = english ? 'Blockchain QA' : 'Dasar Blockchain & QA';
	const group = english ? 'Learn' : 'Belajar';

	test(`${locale} learning pages and all six tool links are accessible (FR-175, FR-176, FR-177)`, async ({
		page
	}) => {
		const theme = english ? 'light' : 'dark';
		await page.setViewportSize({ width: english ? 1440 : 375, height: 900 });
		await page.addInitScript(
			({ locale, theme }) => {
				localStorage.setItem('qanchor.language', locale);
				localStorage.setItem('qanchor.theme', theme);
			},
			{ locale, theme }
		);
		await page.goto('/');
		const main = page.getByRole('main');
		const links = main.getByRole('region', { name: group });
		await expect(links.getByRole('link', { name: basics, exact: true })).toHaveAttribute(
			'href',
			'/blockchain-qa'
		);
		const nav = page.getByRole('navigation', { name: english ? 'Main' : 'Utama' });
		if (!english) await nav.getByText('Menu', { exact: true }).click();
		const entry = nav.getByRole('link', { name: guide, exact: true });
		await entry.press('Enter');
		await expect(main.getByRole('heading', { level: 1, name: guide })).toHaveCount(1);
		await expect(page.locator('html')).toHaveAttribute('lang', locale);
		expect(await scanA11y(page)).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			await page.evaluate(() => window.innerWidth)
		);

		for (const tool of tools) {
			const section = page.locator(`section[aria-labelledby="${tool}"]`);
			await expect(section.getByRole('heading', { level: 3 })).toBeVisible();
			await expect(
				section.getByRole('link', { name: english ? /^Open / : /^Buka / })
			).toHaveAttribute('href', `/${tool}`);
			await expect(section.getByRole('link')).toHaveCount(2);
		}

		await main
			.getByRole('link', { name: english ? /New to blockchain/ : /Baru belajar blockchain/ })
			.click();
		await expect(main.getByRole('heading', { level: 1, name: basics })).toHaveCount(1);
		expect(await scanA11y(page)).toEqual([]);

		for (const tool of tools) {
			await page.goto(`/${tool}`);
			const help = main.getByRole('link', {
				name: english ? /^See documentation/ : /^Lihat dokumentasi/
			});
			await expect(
				main.getByRole('button', { name: english ? 'How to use' : 'Cara pakai', exact: true })
			).toBeVisible();
			await expect(help).toHaveAttribute('href', `/guide#${tool}`);
			await expect(help).toHaveAttribute('target', '_blank');
		}
	});
}

test('opens contextual help without losing input and follows a result next step (FR-176)', async ({
	page
}) => {
	await page.goto('/amounts');
	await appOpened(page);
	await page.getByTestId('amounts-decimals').fill('6');
	await page.getByTestId('amounts-max').fill('50');
	const next = page.getByRole('link', { name: /^Next: Create a test case/ });
	await expect(next).toHaveCount(0);
	const [help] = await Promise.all([
		page.waitForEvent('popup'),
		page.getByRole('link', { name: /^See documentation/ }).press('Enter')
	]);
	await expect(help).toHaveURL('/guide#amounts');
	await expect(help.getByRole('heading', { name: 'Amount edge cases', level: 3 })).toBeInViewport();
	await expect(page.getByTestId('amounts-max')).toHaveValue('50');
	await help.close();

	await page.getByTestId('amounts-generate').click();
	await expect(page.getByRole('table', { name: 'Edge-case amounts' })).toContainText('50.000001');
	const [editor] = await Promise.all([page.waitForEvent('popup'), next.click()]);
	await expect(editor).toHaveURL('/cases/new');
	await expect(page.getByRole('table', { name: 'Edge-case amounts' })).toBeVisible();
});

test('suggests relevant next steps after generating an address or saving a wallet (FR-176)', async ({
	page
}) => {
	await page.goto('/address');
	await appOpened(page);
	const checklist = page.getByRole('link', { name: /^Next: Network mismatch checklist/ });
	await expect(checklist).toHaveCount(0);
	await page.getByRole('button', { name: 'Generate', exact: true }).click();
	await expect(checklist).toHaveAttribute('href', '/checklists/network-mismatch');

	await page.goto('/wallets');
	await expect(page.getByTestId('wallets-empty')).toBeVisible();
	const lookup = page.getByRole('link', { name: /^Next: Tx lookup/ });
	await expect(lookup).toHaveCount(0);
	await page.getByRole('button', { name: 'Add wallet' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Label').fill('QA recipient');
	await dialog.getByLabel('Address').fill('0x1111111111111111111111111111111111111111');
	await dialog.getByRole('button', { name: 'Save' }).click();
	await expect(lookup).toHaveAttribute('href', '/tx');
});

test('uses the guide calldata sample and converts the raw transfer amount (FR-175, FR-176)', async ({
	page
}) => {
	await page.goto('/guide#calldata');
	const sample = await page.locator('section[aria-labelledby="calldata"] code').innerText();
	await page.getByRole('link', { name: 'Open Calldata decoder', exact: true }).click();
	await appOpened(page);
	const next = page.getByRole('link', { name: /^Next: Unit converter/ });
	await expect(next).toHaveCount(0);
	await page.getByLabel('Calldata', { exact: true }).fill(sample);
	await page.getByRole('button', { name: 'Decode', exact: true }).click();
	await expect(page.getByTestId('calldata-signature')).toHaveText('transfer(address,uint256)');
	await expect(page.getByTestId('calldata-arg-row').nth(0)).toContainText(
		'0x1111111111111111111111111111111111111111'
	);
	await expect(page.getByTestId('calldata-arg-row').nth(1)).toContainText('50000000');

	const [converter] = await Promise.all([page.waitForEvent('popup'), next.click()]);
	await expect(converter).toHaveURL('/units');
	await appOpened(converter);
	await converter.getByRole('radio', { name: 'Custom token' }).check();
	await converter.getByRole('textbox', { name: 'Decimals' }).fill('6');
	await converter.getByRole('textbox', { name: 'base units' }).fill('50000000');
	await expect(converter.getByRole('textbox', { name: 'token', exact: true })).toHaveValue('50');
	await expect(converter.getByRole('link', { name: /^Next: Calldata decoder/ })).toBeVisible();
	await converter.getByRole('textbox', { name: 'base units' }).fill('invalid');
	await expect(converter.getByRole('link', { name: /^Next: Calldata decoder/ })).toHaveCount(0);
});

test('opens the lesson and follows the 50 USDT exercise to a simulated bug report (FR-177)', async ({
	page
}) => {
	await page.goto('/blockchain-qa');
	await page.getByRole('link', { name: 'Try demo', exact: true }).press('Enter');
	await page.getByRole('button', { name: 'Coverage', exact: true }).click();
	const boundary = 'Accept a withdrawal at the 50 USDT maximum';
	await page.getByRole('checkbox', { name: boundary, exact: true }).check();
	await page.getByRole('button', { name: 'Start demo run' }).click();
	const result = page.getByRole('article', { name: boundary });
	await result.getByRole('radio', { name: 'Fail' }).check();
	await result.getByRole('button', { name: 'Create bug report' }).click();
	const report = page.getByRole('dialog', { name: 'Bug report · Demo data' });
	await expect(report.getByLabel('Steps to reproduce')).toHaveValue(/Enter exactly 50 USDT/);
	await expect(report.getByLabel('Expected result')).toHaveValue(/Pending on Ethereum/);
	await expect(report.getByLabel('Actual result')).toHaveValue(/Amount exceeds maximum/);
});
