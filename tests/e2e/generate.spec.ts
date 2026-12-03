import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page, type Request } from '@playwright/test';
import { appOpened, putRecords, readStore, scanA11y, testCase } from './helpers.ts';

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
		await select(page, 0).check();
		await page.getByRole('button', { name: 'Save selected cases' }).click();
		await expect(page.getByRole('link', { name: 'Open TC-1' })).toHaveCount(1);
		await steps(page).getByRole('button', { name: 'Coverage' }).click();
		await expect(coverage(page)).toHaveCount(1);
		expect(await scanA11y(page)).toEqual([]);
	});
}

const coverage = (page: Page) => page.getByRole('table', { name: 'Requirement coverage' });
const coverageRow = (page: Page, requirement: string) =>
	coverage(page)
		.getByRole('row')
		.filter({ has: page.getByRole('rowheader', { name: new RegExp(requirement) }) });

test('coverage uses saved cases once and hands off to run and bug report (FR-167 AC-1, AC-2, AC-3, FR-110, FR-111, FR-120, NFR-011, NFR-030)', async ({
	page,
	context
}) => {
	const requests: Request[] = [];
	context.on('request', (request) => requests.push(request));
	await open(page);
	await page.getByLabel('PRD file', { exact: true }).setInputFiles({
		name: 'withdrawal-prd.md',
		mimeType: 'text/markdown',
		buffer: Buffer.from(source)
	});
	await expect(sourceField(page)).toHaveValue(source);
	await analysisPaste(page).fill(await response(page, analysis));
	await page.getByRole('button', { name: 'Import analysis' }).click();
	await steps(page).getByRole('button', { name: 'Coverage' }).click();
	await expect(page.getByRole('heading', { name: 'Coverage', exact: true })).toBeFocused();
	await expect(coverage(page).getByText('Uncovered', { exact: true })).toHaveCount(4);
	await expect(page.getByRole('button', { name: 'Start run' })).toBeDisabled();
	await steps(page).getByRole('button', { name: 'Test cases' }).click();
	const linked = {
		...cases.cases[0],
		sources: [...cases.cases[0].sources, ...cases.cases[1].sources]
	};
	await importCases(page, { ...cases, cases: [linked, cases.cases[2], cases.cases[3]] });
	await select(page, 0).check();
	await select(page, 2).check();
	await page.getByRole('button', { name: 'Save selected cases' }).click();
	await expect(page.getByRole('link', { name: 'Open TC-1' })).toBeVisible();
	await steps(page).getByRole('button', { name: 'Coverage' }).click();
	await expect(coverageRow(page, 'R-01')).toContainText('Uncovered');
	await expect(coverageRow(page, 'R-02')).toContainText('Covered');
	await expect(coverageRow(page, 'R-03')).toContainText('Covered');
	await coverageRow(page, 'R-02')
		.getByRole('checkbox', { name: /^Select TC-1 / })
		.check();
	await expect(coverageRow(page, 'R-03').getByRole('checkbox')).toBeChecked();
	await expect(page.getByText('1 selected', { exact: true })).toBeVisible();
	await coverageRow(page, 'R-02')
		.getByRole('checkbox', { name: /^Select TC-2 / })
		.check();

	await page.getByRole('checkbox', { name: 'Uncovered only' }).check();
	await expect(coverage(page).getByRole('rowheader')).toHaveCount(2);
	await expect(page.getByText('2 selected', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Start run' }).click();
	const discard = page.getByRole('dialog', { name: 'Discard this PRD draft?' });
	await expect(discard).toBeVisible();
	const stored = await readStore<{ id: string; number: number }>(page, 'testCases');
	const editor = await page.context().newPage();
	const remove = async (number: number) => {
		await editor.goto(`/cases/edit?id=${stored.find((item) => item.number === number)!.id}`);
		await editor.getByRole('button', { name: 'Delete', exact: true }).click();
		await editor
			.getByRole('dialog', { name: `Delete TC-${number}?` })
			.getByRole('button', { name: 'Delete' })
			.click();
		await expect(editor).toHaveURL(/\/cases$/);
	};
	await remove(2);
	await discard.getByRole('button', { name: 'Discard draft' }).click();
	await expect(page).toHaveURL(/\/runs\/new$/);
	await expect(page.getByRole('checkbox', { name: 'Select TC-1', exact: true })).toBeChecked();
	await expect(page.getByTestId('new-run-selected')).toHaveText('1 selected');
	await expect(page.getByText('1 test case was unavailable.', { exact: false })).toBeVisible();
	await page.getByRole('button', { name: 'Create run' }).click();

	await page.getByRole('radio', { name: 'Fail', exact: true }).check();
	await page.getByTestId('run-actual').fill('The withdrawal review hides the quoted fee.');
	await page.getByRole('button', { name: 'Save result' }).click();
	await page.getByRole('button', { name: 'Create bug report' }).click();
	await expect(page.getByTestId('bug-report-actual')).toHaveValue(
		'The withdrawal review hides the quoted fee.'
	);
	await page.getByTestId('bug-report-close').click();

	const record = stored.find((item) => item.number === 1)!;
	const casesPage = await page.context().newPage();
	await casesPage.goto(`/cases/edit?id=${record.id}`);
	await casesPage.getByRole('link', { name: 'Open PRD coverage' }).click();
	await expect(coverageRow(casesPage, 'R-03')).toContainText('Covered');
	await casesPage.reload();
	await expect(coverageRow(casesPage, 'R-03')).toContainText('Covered');

	await remove(1);
	await casesPage.evaluate(() => window.dispatchEvent(new Event('focus')));
	await expect(coverage(casesPage).getByText('Uncovered', { exact: true })).toHaveCount(4);
	await expect(page.getByTestId('run-step').first()).toContainText(
		'Open the withdrawal review before confirming.'
	);
	const origin = new URL(page.url()).origin;
	expect(requests.length).toBeGreaterThan(0);
	expect(
		requests
			.filter((request) => new URL(request.url()).origin !== origin || request.method() !== 'GET')
			.map((request) => [request.method(), request.url()])
	).toEqual([]);
});

test('reopens stored coverage and enforces the 500-case selection limit (FR-167, FR-110)', async ({
	page
}) => {
	await open(page);
	const id = 'saved-analysis';
	const requirement = { ...analysis.requirements[0], id: 'R-01' };
	await putRecords(page, 'prdAnalyses', [{ id, requirements: [requirement], questions: [] }]);
	await putRecords(
		page,
		'testCases',
		Array.from({ length: 501 }, (_, index) =>
			testCase(index + 1, {
				provenance: {
					analysisId: id,
					draftKey: String(index),
					sources: [{ requirementId: requirement.id, quote: requirement.quote }]
				}
			})
		)
	);
	await page.goto(`/generate?analysis=${id}`);
	const more = page.getByRole('button', { name: 'Show more test cases for R-01' });
	await expect(more).toBeEnabled();
	await page.evaluate(async () => {
		const button = document.querySelector<HTMLButtonElement>(
			'button[aria-label="Show more test cases for R-01"]'
		)!;
		while (!button.disabled) {
			button.click();
			await Promise.resolve();
		}
		for (const input of document.querySelectorAll<HTMLInputElement>('table input[type=checkbox]'))
			input.click();
	});
	await expect(page.getByText('500 selected · Run limit reached', { exact: true })).toBeVisible();
	await expect(
		coverage(page).getByRole('checkbox', { name: 'Select TC-501 Case 501', exact: true })
	).toBeDisabled();
	await expect(page.getByRole('button', { name: 'Start run' })).toBeEnabled();
});

test('source and saved coverage are idle after loading (NFR-003, NFR-030)', async ({ page }) => {
	test.slow();
	await open(page);
	const id = 'idle-coverage';
	const requirement = { ...analysis.requirements[0], id: 'R-01' };
	await putRecords(page, 'prdAnalyses', [{ id, requirements: [requirement], questions: [] }]);
	await putRecords(page, 'testCases', [
		testCase(1, {
			provenance: {
				analysisId: id,
				draftKey: 'idle-case',
				sources: [{ requirementId: requirement.id, quote: requirement.quote }]
			}
		})
	]);
	const second = await page.context().newPage();
	await second.goto(`/generate?analysis=${id}`);
	await expect(coverage(second)).toContainText('Covered');
	await Promise.all([page.waitForLoadState('networkidle'), second.waitForLoadState('networkidle')]);

	const requests: string[] = [];
	page.context().on('request', (request) => requests.push(request.url()));
	await page.waitForTimeout(10_000);
	expect(requests).toEqual([]);
});

test('renders pasted markup as text and restores only saved PRD records (FR-165 AC-3, NFR-031)', async ({
	page,
	browser
}) => {
	const markup = '<strong data-prd-marker="requirement">Review the network fee</strong>';
	const draftMarker = 'Source-only marker outside approved quotes.';
	const responseMarker = 'Unused paste metadata that must not be exported.';
	await open(page);
	await sourceField(page).fill(`${source}\n\n${draftMarker}`);
	const requirements = analysis.requirements.map((item: { statement: string }, index: number) =>
		index === 2 ? { ...item, statement: markup } : item
	);
	await analysisPaste(page).fill(
		await response(page, { ...analysis, requirements, unused: responseMarker })
	);
	await page.getByRole('button', { name: 'Import analysis' }).click();
	await expect(page.getByText(markup, { exact: true })).toBeVisible();
	await expect(page.locator('[data-prd-marker]')).toHaveCount(0);
	await page.getByRole('button', { name: 'Continue to test cases' }).click();
	await importCases(page);
	await select(page, 0).check();
	await page.getByRole('button', { name: 'Save selected cases' }).click();
	await expect(page.getByRole('link', { name: 'Open TC-1' })).toBeVisible();

	await page.getByRole('navigation').getByRole('link', { name: 'Settings' }).click();
	await page
		.getByRole('dialog', { name: 'Discard this PRD draft?' })
		.getByRole('button', { name: 'Discard draft' })
		.click();
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Export backup' }).click()
	]);
	const path = (await download.path())!;
	const text = await readFile(path, 'utf8');
	expect(text).not.toContain(draftMarker);
	expect(text).not.toContain(responseMarker);
	const backup = JSON.parse(text);
	expect(backup.data.testCases).toHaveLength(1);
	expect(backup.data.prdAnalyses).toHaveLength(1);
	expect(backup.data.prdAnalyses[0].requirements[2].statement).toBe(markup);
	expect(backup.data.testCases[0].provenance.sources[0].quote).toBe(
		cases.cases[0].sources[0].quote
	);

	const restored = await browser.newContext({ baseURL: new URL(page.url()).origin });
	try {
		const fresh = await restored.newPage();
		await fresh.goto('/settings');
		await expect(fresh.getByRole('button', { name: 'Import backup…' })).toBeEnabled();
		expect(await readStore(fresh, 'prdAnalyses')).toEqual([]);
		await fresh.getByLabel('Backup file to import').setInputFiles(path);
		await fresh
			.getByRole('dialog', { name: 'Replace all data?' })
			.getByRole('button', { name: 'Replace all data' })
			.click();
		await expect(fresh.getByText('Import complete', { exact: true }).first()).toBeVisible();
		await fresh.goto(`/cases/edit?id=${encodeURIComponent(backup.data.testCases[0].id)}`);
		await expect(fresh.getByRole('region', { name: 'PRD source' })).toContainText(
			cases.cases[0].sources[0].quote
		);
		await fresh.getByRole('link', { name: 'Open PRD coverage' }).click();
		await expect(coverageRow(fresh, 'R-03')).toContainText(markup);
		await expect(coverageRow(fresh, 'R-03')).toContainText('Covered');
		await expect(fresh.locator('[data-prd-marker]')).toHaveCount(0);
	} finally {
		await restored.close();
	}
});
