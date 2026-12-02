import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { appOpened, scanA11y } from './helpers.ts';

const fixture = (name: string) =>
	readFileSync(new URL(`../../docs/fixtures/t-085/${name}`, import.meta.url), 'utf8');
const source = fixture('withdrawal-prd.txt').trimEnd();
const analysis = JSON.parse(fixture('analysis.json'));
const cases = JSON.parse(fixture('cases.json'));
const sourceField = (page: Page) => page.getByLabel('PRD text or Markdown');
const casePaste = (page: Page) => page.getByLabel('Paste ChatGPT test case result');
const analysisPaste = (page: Page) => page.getByLabel('Paste ChatGPT analysis result');
const copyArea = (page: Page) => page.getByTestId('prd-prompt');
const steps = (page: Page) => page.getByRole('navigation', { name: 'PRD generator steps' });
const select = (page: Page, index: number) =>
	page.getByRole('checkbox', { name: `Select ${cases.cases[index].title}` });

async function response(page: Page, sample: object): Promise<string> {
	const value = await copyArea(page).inputValue();
	const revision = value.match(/"revision":"([^"]+)"/u)?.[1];
	if (!revision) throw new Error('Expected a revision in the prompt');
	return JSON.stringify({ ...sample, revision });
}

async function open(page: Page): Promise<void> {
	await page.goto('/generate');
	await appOpened(page);
	await expect(sourceField(page)).toBeEnabled();
}

async function importAnalysis(page: Page): Promise<void> {
	await sourceField(page).fill(source);
	await analysisPaste(page).fill(await response(page, analysis));
	await page.getByRole('button', { name: 'Import analysis' }).click();
	await expect(page.getByRole('heading', { name: 'Requirements', exact: true })).toBeFocused();
}

async function importCases(page: Page, sample = cases): Promise<void> {
	await casePaste(page).fill(await response(page, sample));
	await page.getByRole('button', { name: 'Import test cases', exact: true }).click();
	await expect(page.getByRole('table', { name: 'Draft test cases' })).toBeVisible();
}

test('J-9 reviews source and saves a selected case with its quote (FR-162, FR-163, FR-164, FR-165, FR-168, FR-169, NFR-030)', async ({
	page
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				writeText: (value: string) => {
					document.documentElement.dataset.copiedPrompt = value;
				}
			}
		});
	});
	await page.goto('/');
	await appOpened(page);
	await page.getByRole('navigation').getByRole('link', { name: 'Generate from PRD' }).click();
	await expect(page).toHaveURL(/\/generate$/);
	await expect(sourceField(page)).toBeEnabled();
	const modelTraffic: string[] = [];
	page.on('request', (request) => {
		if (
			['fetch', 'xhr'].includes(request.resourceType()) ||
			new URL(request.url()).origin !== new URL(page.url()).origin
		) {
			modelTraffic.push(request.url());
		}
	});

	await sourceField(page).fill(source);
	await expect(copyArea(page)).toHaveValue(new RegExp('Synthetic PRD'));
	await page.getByRole('button', { name: 'Copy analysis prompt' }).focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('html')).toHaveAttribute(
		'data-copied-prompt',
		await copyArea(page).inputValue()
	);
	await analysisPaste(page).fill(await response(page, analysis));
	await analysisPaste(page).press('Control+Enter');
	await expect(page.getByRole('heading', { name: 'Requirements', exact: true })).toBeFocused();
	await expect(steps(page).getByRole('button', { name: 'Requirements' })).toHaveAttribute(
		'aria-current',
		'step'
	);
	await expect(page.getByRole('complementary', { name: 'PM questions' })).toContainText(
		'minimum withdrawal'
	);
	await page.getByRole('complementary').getByRole('button', { name: 'R-04' }).click();
	await expect(
		page.getByRole('listitem').filter({ hasText: 'Reject withdrawals below' })
	).toBeFocused();

	await page.getByRole('button', { name: 'Edit R-02' }).click();
	await expect(page.getByLabel('Edit R-02 statement')).toBeFocused();
	await page.getByLabel('Edit R-02 statement').fill('50 USDT is the inclusive maximum.');
	await page.getByRole('button', { name: 'Apply edit' }).click();
	await page.getByRole('button', { name: 'Continue to test cases' }).click();
	await expect(page.getByRole('heading', { name: 'Test cases', exact: true })).toBeFocused();
	await expect(copyArea(page)).toHaveValue(/50 USDT is the inclusive maximum\./);
	await importCases(page);
	await expect(select(page, 4)).toBeDisabled();
	await page.getByText(cases.cases[1].title, { exact: true }).click();
	await expect(page.getByText(cases.cases[1].sources[0].quote, { exact: true })).toBeVisible();
	await select(page, 1).check();
	await page.getByRole('button', { name: 'Save selected cases' }).click();
	await expect(page.getByRole('status').filter({ hasText: 'Saved 1 test case.' })).toBeVisible();
	await expect(select(page, 1)).toBeDisabled();
	expect(modelTraffic).toEqual([]);

	await page.getByRole('link', { name: 'Open TC-1' }).click();
	const discard = page.getByRole('dialog', { name: 'Discard this PRD draft?' });
	await expect(discard).toBeVisible();
	await discard.getByRole('button', { name: 'Keep editing' }).click();
	await expect(page.getByRole('link', { name: 'Open TC-1' })).toBeVisible();
	await page.getByRole('link', { name: 'Open TC-1' }).click();
	await discard.getByRole('button', { name: 'Discard draft' }).click();
	const provenance = page.getByRole('region', { name: 'PRD source' });
	await expect(provenance).toContainText('50 USDT is the inclusive maximum.');
	await expect(provenance).toContainText(cases.cases[1].sources[0].quote);
	await page.reload();
	await expect(provenance).toContainText('50 USDT is the inclusive maximum.');
});

test('manual copy and recovery retain input and reject stale results (FR-162, FR-163, FR-168, FR-169, NFR-008, NFR-010)', async ({
	page
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: () => Promise.reject(new Error('Denied')) }
		});
	});
	await open(page);
	await expect(steps(page).getByRole('button', { name: 'Requirements' })).toBeDisabled();
	await sourceField(page).fill('x'.repeat(12001));
	await expect(page.getByText(/PRD exceeds 12,000 characters/)).toBeVisible();
	await expect(page.getByRole('button', { name: 'Import analysis' })).toBeDisabled();
	await sourceField(page).fill(source);
	await page.getByRole('button', { name: 'Copy analysis prompt' }).click();
	await expect(page.getByText('Could not copy. Copy the prompt manually.')).toBeVisible();
	await expect(copyArea(page)).toBeFocused();
	await expect(copyArea(page)).toHaveAttribute('readonly');
	await analysisPaste(page).fill('prose without JSON');
	await page.getByRole('button', { name: 'Import analysis' }).click();
	await expect(page.getByText('Paste the complete ChatGPT result for this step.')).toBeVisible();
	await expect(analysisPaste(page)).toBeFocused();
	await expect(analysisPaste(page)).toHaveValue('prose without JSON');

	await importAnalysis(page);
	await page.getByRole('button', { name: 'Continue to test cases' }).click();
	await importCases(page);
	const old = await casePaste(page).inputValue();
	await steps(page).getByRole('button', { name: 'Requirements' }).click();
	await page.getByRole('button', { name: 'Edit R-02' }).click();
	await page.getByLabel('Edit R-02 statement').fill('Inclusive maximum applies.');
	await page.getByRole('button', { name: 'Apply edit' }).click();
	await page.getByRole('button', { name: 'Continue to test cases' }).click();
	await expect(casePaste(page)).toHaveValue(old);
	await expect(page.getByText('Test cases are out of date')).toBeVisible();
	await expect(select(page, 0)).toBeDisabled();
	await page.getByRole('button', { name: 'Import test cases', exact: true }).click();
	await expect(page.getByText(/This result is for an earlier revision/)).toBeVisible();
	await expect(casePaste(page)).toHaveValue(old);
	await expect(page.getByRole('button', { name: 'Save selected cases' })).toBeDisabled();
	await importCases(page);
	await expect(select(page, 0)).toBeEnabled();

	await steps(page).getByRole('button', { name: 'Source' }).click();
	const priorAnalysis = await analysisPaste(page).inputValue();
	await sourceField(page).fill(source + '\nReview the selected network.');
	await expect(page.getByText('Analysis is out of date')).toBeVisible();
	await expect(analysisPaste(page)).toHaveValue(priorAnalysis);
	await page.getByRole('button', { name: 'Import analysis' }).click();
	await expect(page.getByText(/This result is for an earlier revision/)).toBeVisible();
	await steps(page).getByRole('button', { name: 'Requirements' }).click();
	await expect(page.getByText('Inclusive maximum applies.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Edit R-02' })).toHaveCount(0);
});

test('a narrow screen stacks the review and keeps the case table within the page', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await open(page);
	await importAnalysis(page);
	const requirement = page.getByRole('listitem').filter({ hasText: 'Reject withdrawals below' });
	const questions = page.getByRole('complementary', { name: 'PM questions' });
	const requirementBox = await requirement.boundingBox();
	const questionsBox = await questions.boundingBox();
	expect(questionsBox!.y).toBeGreaterThan(requirementBox!.y + requirementBox!.height);
	await page.getByRole('button', { name: 'Continue to test cases' }).click();
	await importCases(page);
	await expect(page.getByRole('table', { name: 'Draft test cases' })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('failed saves retain selection and a retry saves identical selected drafts once (FR-165, NFR-026)', async ({
	page
}) => {
	await open(page);
	await importAnalysis(page);
	await page.getByRole('button', { name: 'Continue to test cases' }).click();
	await importCases(page, { ...cases, cases: [cases.cases[0], cases.cases[0]] });
	await select(page, 0).nth(0).check();
	await select(page, 0).nth(1).check();
	await page.evaluate(() => {
		const original = IDBDatabase.prototype.transaction;
		IDBDatabase.prototype.transaction = function (names, mode, options) {
			if (mode === 'readwrite' && Array.isArray(names) && names.includes('prdAnalyses')) {
				IDBDatabase.prototype.transaction = original;
				throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
			}
			return original.call(this, names, mode, options);
		};
	});
	await page.getByRole('button', { name: 'Save selected cases' }).click();
	await expect(page.getByRole('alert')).toContainText(/storage|save|full/i);
	await expect(select(page, 0).nth(0)).toBeChecked();
	await expect(select(page, 0).nth(1)).toBeChecked();
	await page.getByRole('button', { name: 'Save selected cases' }).click();
	await expect(page.getByRole('link', { name: 'Open TC-1' })).toHaveCount(2);
	await expect(page.getByRole('link', { name: 'Open TC-2' })).toHaveCount(0);
});

for (const theme of ['light', 'dark'] as const) {
	test(`generator has no WCAG 2.1 AA violations in ${theme} theme (NFR-009)`, async ({ page }) => {
		await page.addInitScript((mode) => localStorage.setItem('qanchor.theme', mode), theme);
		await open(page);
		await importAnalysis(page);
		await page.getByRole('button', { name: 'Continue to test cases' }).click();
		await importCases(page);
		expect(await scanA11y(page)).toEqual([]);
	});
}
