import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import {
	appOpened,
	putRecords,
	readStore,
	testCase,
	testResult,
	testRun,
	testSession
} from './helpers.ts';

test.use({ storageState: { cookies: [], origins: [] } });

const landingPages = [
	['cases', 3],
	['generate', 5],
	['runs', 3],
	['sessions', 3],
	['releases', 3]
] as const;

async function completeTour(page: Page, steps: number, language = 'en'): Promise<void> {
	const dialog = page.getByRole('dialog');
	for (let index = 1; index <= steps; index += 1) {
		const position =
			language === 'id' ? `Langkah ${index} dari ${steps}` : `Step ${index} of ${steps}`;
		await expect(dialog.getByText(position, { exact: true })).toBeVisible();
		await expect(dialog.getByRole('heading')).toBeFocused();
		await expect(dialog.getByRole('heading')).toBeInViewport();
		await expect(dialog.locator('.spotlight')).toBeInViewport();
		const button =
			index === steps
				? language === 'id'
					? 'Selesai'
					: 'Done'
				: language === 'id'
					? 'Lanjut'
					: 'Next';
		await dialog.getByRole('button', { name: button, exact: true }).click();
	}
}

for (const [path, steps] of landingPages) {
	test(`${path} guides the first visit in an empty workspace and supports replay`, async ({
		page
	}) => {
		await page.goto(`/${path}`);
		await completeTour(page, steps);
		const help = page.getByRole('button', { name: 'How to use', exact: true });
		await expect(help).toBeFocused();
		await page.reload();
		await expect(help).toBeEnabled();
		const dialog = page.getByRole('dialog');
		await expect(dialog).toHaveCount(0);
		await help.press('Enter');
		await expect(dialog.getByText(`Step 1 of ${steps}`)).toBeVisible();
		await dialog.getByRole('button', { name: 'Next', exact: true }).click();
		await dialog.getByRole('button', { name: 'Back', exact: true }).click();
		await expect(dialog.getByText(`Step 1 of ${steps}`)).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(help).toBeFocused();
		await expect(page.getByRole('link', { name: /^See documentation/ })).toHaveAttribute(
			'href',
			`/guide#qa-${path}`
		);
	});
}

test('all QA landing tours fit on a narrow Indonesian screen', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await page.addInitScript(() => localStorage.setItem('qanchor.language', 'id'));
	for (const [path, steps] of landingPages) {
		await page.goto(`/${path}`);
		await completeTour(page, steps, 'id');
		const docs = page.getByRole('link', { name: /^Lihat dokumentasi/ });
		await expect(docs).toHaveAttribute('target', '_blank');
		await expect(docs).toHaveAttribute('href', `/guide#qa-${path}`);
	}
	const [guide] = await Promise.all([
		page.waitForEvent('popup'),
		page.getByRole('link', { name: /^Lihat dokumentasi/ }).click()
	]);
	await expect(guide).toHaveURL(/\/guide#qa-releases$/);
	await expect(guide.locator('#qa-releases')).toHaveText('Rilis');
});

test('contextual workspace tours are manual and preserve current work', async ({ page }) => {
	page.on('dialog', (dialog) => void dialog.accept());
	await page.goto('/');
	await appOpened(page);
	await putRecords(page, 'testCases', [testCase(12)]);
	await putRecords(page, 'runs', [testRun('guided-run', [12], { release: 'qa-guide' })]);
	await putRecords(page, 'results', [testResult('guided-run', 12, 'fail')]);
	await putRecords(page, 'sessions', [testSession('guided-session', { release: 'qa-guide' })]);

	const help = page.getByRole('button', { name: 'How to use', exact: true });
	const dialog = page.getByRole('dialog');
	await page.goto('/cases?q=Case+12');
	await completeTour(page, 3);
	await expect(page.getByTestId('cases-filter')).toHaveValue('Case 12');
	await expect(page.getByTestId('cases-new-run')).toBeVisible();

	for (const [url, steps, field] of [
		['/cases/new', 3, 'case-editor-title'],
		['/cases/edit?id=case-12', 3, 'case-editor-title'],
		['/runs/new', 3, 'new-run-name'],
		['/runs/view?id=guided-run', 4, 'run-notes'],
		['/sessions/view?id=guided-session', 4, 'finding-text'],
		['/releases/view?name=qa-guide', 3, '']
	] as const) {
		await page.goto(url);
		await expect(help).toBeEnabled();
		await expect(dialog).toHaveCount(0);
		if (field) await page.getByTestId(field).fill('Synthetic unsaved draft');
		const urlBeforeTour = page.url();
		await help.click();
		await completeTour(page, steps);
		await expect(help).toBeFocused();
		if (field) await expect(page.getByTestId(field)).toHaveValue('Synthetic unsaved draft');
		await expect(page).toHaveURL(urlBeforeTour);
	}
	expect(await readStore(page, 'testCases')).toHaveLength(1);
	expect(await readStore(page, 'runs')).toHaveLength(1);
	expect(await readStore(page, 'findings')).toHaveLength(0);
});

test('Generate from PRD replay follows the active stage and keeps the source', async ({ page }) => {
	await page.goto('/generate');
	await completeTour(page, 5);
	const source = readFileSync(
		new URL('../../docs/fixtures/t-085/withdrawal-prd.txt', import.meta.url),
		'utf8'
	).trimEnd();
	const analysis = JSON.parse(
		readFileSync(new URL('../../docs/fixtures/t-085/analysis.json', import.meta.url), 'utf8')
	);
	const input = page.getByLabel('PRD text or Markdown');
	await input.fill(source);
	const prompt = page.getByTestId('prd-prompt');
	await expect(prompt).toHaveValue(/"revision":"/);
	const revision = (await prompt.inputValue()).match(/"revision":"([^"]+)"/u)?.[1];
	expect(revision).toBeTruthy();
	await page
		.getByLabel('Paste ChatGPT analysis result')
		.fill(JSON.stringify({ ...analysis, revision }));
	await page.getByRole('button', { name: 'Import analysis' }).click();
	const navigation = page.getByRole('navigation', { name: 'PRD generator steps' });
	const requirements = navigation.getByRole('button', { name: 'Requirements', exact: true });
	await expect(requirements).toHaveAttribute('aria-current', 'step');
	const help = page.getByRole('button', { name: 'How to use', exact: true });
	await help.click();
	await expect(page.getByRole('dialog').getByRole('heading')).toHaveText(
		'Check the requirement and its evidence'
	);
	await completeTour(page, 2);
	await expect(requirements).toHaveAttribute('aria-current', 'step');
	await page.getByRole('button', { name: 'Continue to test cases' }).click();
	await help.click();
	await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Import test case drafts');
	await completeTour(page, 2);
	const coverage = navigation.getByRole('button', { name: 'Coverage', exact: true });
	await coverage.click();
	await help.click();
	await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Find coverage gaps');
	await completeTour(page, 2);
	await expect(coverage).toHaveAttribute('aria-current', 'step');
	await navigation.getByRole('button', { name: 'Source' }).click();
	await expect(input).toHaveValue(source);
});

test('a direct Coverage visit keeps the Source tour available for a first visit', async ({
	page
}) => {
	await page.goto('/generate?analysis=missing');
	const help = page.getByRole('button', { name: 'How to use', exact: true });
	const dialog = page.getByRole('dialog');
	await expect(page.getByRole('heading', { name: 'Coverage', exact: true })).toBeVisible();
	await expect(help).toBeEnabled();
	await expect(dialog).toHaveCount(0);
	await help.click();
	await completeTour(page, 2);
	await page.getByRole('link', { name: 'New PRD draft' }).click();
	await expect(dialog.getByText('Step 1 of 5')).toBeVisible();
});
