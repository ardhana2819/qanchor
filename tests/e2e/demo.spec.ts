import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { appOpened, putRecords, scanA11y, testCase, testRun } from './helpers.ts';

const maximum = 'Accept a withdrawal at the 50 USDT maximum';
const polygon = 'Confirm a valid withdrawal on Polygon';
const minimum = 'Check the withdrawal minimum';
const steps = (page: Page) => page.getByRole('navigation', { name: 'Demo steps' });
const casePicker = (page: Page) =>
	page.getByRole('group', { name: 'Choose cases for the demo run' });
const runCase = (page: Page, name: string) => page.getByRole('article', { name, exact: true });

async function openDemo(page: Page): Promise<void> {
	await page.goto('/demo');
	await expect(steps(page).getByRole('button', { name: 'Source' })).toBeEnabled();
}

async function startDemoRun(page: Page, name: string): Promise<void> {
	await steps(page).getByRole('button', { name: 'Coverage' }).click();
	await casePicker(page).getByRole('checkbox', { name, exact: true }).check();
	await page.getByRole('button', { name: 'Start demo run' }).click();
}

test('J-13 reviews prepared evidence and runs the 50 USDT case by keyboard (FR-170, FR-171, NFR-008)', async ({
	page
}) => {
	const requests: { url: string; method: string }[] = [];
	page.on('request', (request) => requests.push({ url: request.url(), method: request.method() }));
	await openDemo(page);
	const banner = page.getByText('Demo data', { exact: true });
	await expect(banner).toBeVisible();
	await expect(page.getByText(/Withdraw USDT on multiple networks/)).toBeVisible();
	await expect(steps(page).getByRole('button', { name: 'Demo run' })).toBeDisabled();
	await page.getByRole('button', { name: 'Review requirements' }).press('Enter');
	await expect(page.getByRole('heading', { name: 'Requirements' })).toBeFocused();
	const questions = page.getByRole('complementary', { name: 'PM questions' });
	await expect(questions).toContainText('minimum withdrawal amount');
	await questions.getByRole('button', { name: 'R-04' }).press('Enter');
	const requirement = page.locator('#demo-R-04');
	await expect(requirement).toBeFocused();
	await requirement.getByText('Source quote', { exact: true }).press('Enter');
	await expect(requirement.getByText(/The minimum amount is still to be defined/)).toBeVisible();
	await expect(banner).toBeVisible();

	await page.getByRole('button', { name: 'Review test cases' }).press('Enter');
	await expect(page.getByRole('heading', { name: 'Test cases', exact: true })).toBeFocused();
	const prepared = page.getByRole('table', { name: 'Prepared test cases' });
	const unresolved = prepared.getByRole('row').filter({ hasText: minimum });
	await expect(unresolved).toContainText('Needs clarification');
	await unresolved.getByText(minimum, { exact: true }).press('Enter');
	await expect(unresolved.getByText('Expected result')).toHaveCount(0);
	await expect(banner).toBeVisible();

	await page.getByRole('button', { name: 'View coverage' }).press('Enter');
	await expect(page.getByRole('heading', { name: 'Coverage', exact: true })).toBeFocused();
	const coverage = page.getByRole('list', { name: 'Requirement coverage' });
	const gap = coverage.getByRole('listitem').filter({ hasText: 'R-04' });
	await expect(gap).toContainText('Uncovered');
	await expect(gap).toContainText('No ready test cases');
	await expect(page.getByText('3 of 4 requirements covered')).toBeVisible();
	await expect(casePicker(page).getByRole('checkbox', { name: minimum })).toHaveCount(0);
	const boundary = casePicker(page).getByRole('checkbox', { name: maximum });
	await expect(boundary).toHaveCount(1);
	await expect(page.getByRole('button', { name: 'Start demo run' })).toBeDisabled();
	await boundary.press('Space');
	await expect(page.getByText('1 selected', { exact: true })).toBeVisible();
	await expect(banner).toBeVisible();
	await page.getByRole('button', { name: 'Start demo run' }).press('Enter');
	await expect(page.getByRole('heading', { name: 'Demo run' })).toBeFocused();
	await expect(banner).toBeVisible();
	const item = runCase(page, maximum);
	await item.getByRole('radio', { name: 'Fail' }).press('Space');
	const reportButton = item.getByRole('button', { name: 'Create bug report' });
	await reportButton.press('Enter');
	const report = page.getByRole('dialog', { name: 'Bug report · Demo data' });
	await expect(report.getByLabel('Environment')).toHaveValue('Simulated wallet · Demo data');
	await expect(report.getByLabel('Steps to reproduce')).toHaveValue(/Enter exactly 50 USDT/);
	await expect(report.getByLabel('Expected result')).toHaveValue(/Pending on Ethereum/);
	await expect(report.getByLabel('Actual result')).toHaveValue(
		/Amount exceeds maximum.*exactly 50 USDT/
	);
	await page.keyboard.press('Escape');
	await expect(report).toBeHidden();
	await expect(reportButton).toBeFocused();
	const origin = new URL(page.url()).origin;
	expect(
		requests.filter(({ url, method }) => new URL(url).origin !== origin || method !== 'GET')
	).toEqual([]);
	expect(await page.evaluate(() => indexedDB.databases())).toEqual([]);
});

test('keeps an open draft, saved QA records, report preference, and backup intact (FR-172 AC-1)', async ({
	page,
	context
}) => {
	await page.goto('/generate');
	await appOpened(page);
	await putRecords(page, 'testCases', [testCase(27, { title: 'Existing workspace case' })]);
	await putRecords(page, 'runs', [testRun('workspace-run', [27])]);
	await page.evaluate(() => localStorage.setItem('qanchor.reportFormat', 'markdown'));
	const source = page.getByLabel('PRD text or Markdown');
	const draft = 'The open workspace draft stays in the original tab.';
	await source.fill(draft);
	await expect(page.getByTestId('prd-prompt')).toHaveValue(new RegExp(draft));

	const [demo] = await Promise.all([
		context.waitForEvent('page'),
		page.getByRole('link', { name: 'Try demo (opens in a new tab)' }).press('Enter')
	]);
	await expect(demo).toHaveURL(/\/demo$/);
	await startDemoRun(demo, maximum);
	const item = runCase(demo, maximum);
	await item.getByRole('radio', { name: 'Fail' }).check();
	await item.getByRole('button', { name: 'Create bug report' }).click();
	const report = demo.getByRole('dialog', { name: 'Bug report · Demo data' });
	await report.getByRole('radio', { name: 'Jira wiki' }).check();
	await expect(report.getByText('For Jira Cloud, use Markdown.')).toBeVisible();
	await demo.close();
	await expect(page).toHaveURL(/\/generate$/);
	await expect(source).toHaveValue(draft);
	expect(await page.evaluate(() => localStorage.getItem('qanchor.reportFormat'))).toBe('markdown');

	const settings = await context.newPage();
	await settings.goto('/settings');
	const [download] = await Promise.all([
		settings.waitForEvent('download'),
		settings.getByRole('button', { name: 'Export backup' }).click()
	]);
	const contents = await readFile(await download.path(), 'utf8');
	const { data } = JSON.parse(contents);
	expect(data.testCases).toEqual([testCase(27, { title: 'Existing workspace case' })]);
	expect(data.runs).toEqual([testRun('workspace-run', [27])]);
	expect(data.results).toEqual([]);
	expect(data.prdAnalyses).toEqual([]);
	expect(contents).not.toContain(maximum);
	expect(contents).not.toContain(draft);
});

test('records a visitor-supplied actual result and clears the simulation on reset, reload, and return (FR-171, FR-172 AC-2)', async ({
	page
}) => {
	await openDemo(page);
	await startDemoRun(page, polygon);
	const item = runCase(page, polygon);
	await item.getByRole('radio', { name: 'Fail' }).check();
	const actual = item.getByLabel('Actual result');
	const create = item.getByRole('button', { name: 'Create bug report' });
	await actual.fill('   ');
	await expect(create).toBeDisabled();
	await actual.fill('The demo created two pending withdrawals.');
	await create.click();
	const report = page.getByRole('dialog', { name: 'Bug report · Demo data' });
	await expect(report.getByLabel('Actual result')).toHaveValue(
		'The demo created two pending withdrawals.'
	);
	await report.getByRole('button', { name: 'Close' }).click();
	await steps(page).getByRole('button', { name: 'Coverage' }).click();
	await page.getByRole('button', { name: 'Resume demo run' }).click();
	await expect(actual).toHaveValue('The demo created two pending withdrawals.');
	await item.getByRole('radio', { name: 'Pass' }).check();
	await expect(page.getByRole('status')).toHaveText('1 passed, 0 failed, 0 blocked, 0 untested');
	await page.getByRole('button', { name: 'Reset demo' }).click();
	await expect(page.getByRole('heading', { name: 'Source' })).toBeFocused();
	await expect(steps(page).getByRole('button', { name: 'Demo run' })).toBeDisabled();
	await steps(page).getByRole('button', { name: 'Coverage' }).click();
	await expect(casePicker(page).getByRole('checkbox', { name: polygon })).not.toBeChecked();
	await page.reload();
	await expect(steps(page).getByRole('button', { name: 'Source' })).toBeEnabled();
	await expect(page.getByRole('heading', { name: 'Source' })).toBeVisible();
	await startDemoRun(page, maximum);
	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('link', { name: 'QAnchor', exact: true })
		.click();
	await expect(page.getByRole('heading', { name: 'QAnchor', exact: true })).toBeVisible();
	await page.goBack();
	await expect(page.getByRole('heading', { name: 'Source' })).toBeVisible();
	await expect(steps(page).getByRole('button', { name: 'Demo run' })).toBeDisabled();
});

test('shows a loading state and recovers when the run assets cannot load (FR-171, NFR-010)', async ({
	page
}) => {
	await openDemo(page);
	const chunks = '**/_app/immutable/**/*.js';
	const { promise, resolve } = Promise.withResolvers<void>();
	await page.route(chunks, async (route) => {
		await promise;
		await route.abort();
	});
	try {
		await startDemoRun(page, maximum);
		await expect(page.getByText('Loading demo run…')).toBeVisible();
	} finally {
		resolve();
	}
	const error = page.getByRole('alert').filter({ hasText: 'Demo run unavailable' });
	await expect(error).toBeVisible();
	await page.unroute(chunks);
	await error.getByRole('button', { name: 'Reload demo' }).click();
	await expect(steps(page).getByRole('button', { name: 'Demo run' })).toBeDisabled();
	await expect(steps(page).getByRole('button', { name: 'Source' })).toBeEnabled();
	await startDemoRun(page, maximum);
	await expect(runCase(page, maximum)).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
	test(`demo review, coverage, and bug report pass axe in ${theme} theme (NFR-009)`, async ({
		page
	}) => {
		if (theme === 'dark') await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
		await openDemo(page);
		await steps(page).getByRole('button', { name: 'Requirements' }).click();
		await expect(page.getByRole('heading', { name: 'Requirements' })).toHaveCount(1);
		expect(await scanA11y(page)).toEqual([]);
		await steps(page).getByRole('button', { name: 'Coverage' }).click();
		await expect(page.getByRole('list', { name: 'Requirement coverage' })).toHaveCount(1);
		expect(await scanA11y(page)).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			page.viewportSize()!.width
		);
		await casePicker(page).getByRole('checkbox', { name: maximum }).check();
		await page.getByRole('button', { name: 'Start demo run' }).click();
		const item = runCase(page, maximum);
		await item.getByRole('radio', { name: 'Fail' }).check();
		await item.getByRole('button', { name: 'Create bug report' }).click();
		await expect(page.getByRole('dialog', { name: 'Bug report · Demo data' })).toHaveCount(1);
		expect(await scanA11y(page)).toEqual([]);
	});
}
