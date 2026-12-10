import { expect, test, type Page } from '@playwright/test';
import { scanA11y } from './helpers.ts';
import { markBlockchainToursSeen } from './tour-fixtures.ts';

// These workflows exercise the tools after first-visit onboarding.
test.beforeEach(({ page }) => markBlockchainToursSeen(page));

test('falls back to English for an unknown stored language across routes (FR-173)', async ({
	page
}) => {
	await page.addInitScript(() => localStorage.setItem('qanchor.language', 'fr'));
	await page.goto('/');
	const navigation = page.getByRole('navigation', { name: 'Main', exact: true });
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
		'href',
		'#main'
	);
	await navigation.getByRole('link', { name: 'Settings', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await page.reload();
	await expect(navigation).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('switches language with the keyboard and remembers the selection (FR-173)', async ({
	page
}) => {
	await page.goto('/settings');
	const english = page.getByRole('radio', { name: 'English' });
	const indonesian = page.getByRole('radio', { name: 'Bahasa Indonesia' });
	await expect(english).toBeChecked();
	await expect(english).toBeEnabled();
	await english.focus();
	await english.press('ArrowRight');
	await expect(indonesian).toBeFocused();
	await expect(indonesian).toBeChecked();
	await expect(page.locator('html')).toHaveAttribute('lang', 'id');
	await expect(page.getByRole('heading', { name: 'Pengaturan', exact: true })).toBeVisible();
	await page.reload();
	await expect(indonesian).toBeChecked();
	await expect(page.locator('html')).toHaveAttribute('lang', 'id');
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Generate dari PRD' }).first()).toBeVisible();
	await page.goto('/settings');
	await english.check();
	await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('shows localized checklist content and verified demo evidence (FR-174)', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('qanchor.language', 'id'));
	await page.goto('/checklists/withdraw');
	await expect(page.getByRole('heading', { level: 1, name: 'Penarikan' })).toBeVisible();
	await expect(page.getByText(/jaringan yang dipilih/i).first()).toBeVisible();

	await page.goto('/demo');
	await page.getByRole('button', { name: 'Tinjau requirement' }).click();
	const quote = page.getByText('Nilai batas minimum belum ditentukan.', { exact: false });
	await quote.locator('..').getByText('Kutipan sumber').click();
	await expect(quote).toBeVisible();
	await page.getByRole('button', { name: 'Tinjau test case' }).click();
	await page.getByRole('button', { name: 'Lihat Coverage' }).click();
	const title = 'Terima penarikan tepat pada batas 50 USDT';
	await page.getByRole('checkbox', { name: title }).check();
	await page.getByRole('button', { name: 'Mulai run demo' }).click();
	const demoCase = page.getByRole('article', { name: title });
	await demoCase.getByRole('radio', { name: 'Fail' }).check();
	await demoCase.getByRole('button', { name: 'Buat bug report' }).click();
	const report = page.getByRole('dialog', { name: 'Bug report · Data demo' });
	await expect(report).toBeVisible();
	await expect(report.getByTestId('bug-report-preview')).toContainText(title);
});

test('keeps the selected language in the tab when language storage is blocked (FR-173)', async ({
	page
}) => {
	await page.addInitScript(() => {
		const setItem = Storage.prototype.setItem;
		Storage.prototype.setItem = function (key: string, value: string) {
			if (key === 'qanchor.language') throw new DOMException('Blocked', 'SecurityError');
			setItem.call(this, key, value);
		};
	});
	await page.goto('/settings');
	await page.getByRole('radio', { name: 'Bahasa Indonesia' }).check();
	await expect(page.locator('html')).toHaveAttribute('lang', 'id');
	await expect(page.getByText('Browser ini tidak bisa menyimpan pilihan bahasamu.')).toBeVisible();
	await page.reload();
	await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('localizes generated explanations without changing literal amount inputs (FR-174)', async ({
	page
}) => {
	await page.addInitScript(() => localStorage.setItem('qanchor.language', 'id'));
	await page.goto('/amounts');
	await expect(page.getByRole('option', { name: 'USDT di Ethereum (6)' })).toHaveCount(1);
	await page.getByTestId('amounts-preset').selectOption('usdt-ethereum');
	await page.getByTestId('amounts-generate').click();
	const cases = page.getByRole('table', { name: 'Nominal edge case' });
	await expect(cases.getByText('0.000001', { exact: true })).toBeVisible();
	await expect(cases.getByText(/Nominal terkecil yang bisa diwakili token/)).toBeVisible();
	await expect(page.getByText(/Saldo belum diisi/)).toBeVisible();

	await page.goto('/address');
	await expect(page.locator('html')).toHaveAttribute('lang', 'id');
	await page.getByTestId('address-generate').click();
	await expect(page.getByText('20 byte dengan checksum EIP-55 yang cocok.').first()).toBeVisible();

	await page.goto('/dummy-data');
	await expect(page.locator('html')).toHaveAttribute('lang', 'id');
	await page.getByTestId('dummy-preset').selectOption('duplicate-nik');
	await page.getByTestId('dummy-generate').click();
	await expect(page.getByText('NIK sama dengan baris 1.', { exact: true })).toBeVisible();
});

test('keeps language selection disabled until JavaScript is ready (FR-173)', async ({ page }) => {
	const { promise: ready, resolve: loadScript } = Promise.withResolvers<void>();
	await page.route('**/_app/immutable/entry/start.*.js', async (route) => {
		await ready;
		await route.continue();
	});
	await page.goto('/settings', { waitUntil: 'commit' });
	const indonesian = page.getByRole('radio', { name: 'Bahasa Indonesia' });
	try {
		await expect(indonesian).toBeDisabled();
	} finally {
		loadScript();
	}
	await indonesian.check();
	await expect(page.locator('html')).toHaveAttribute('lang', 'id');
	await page.reload();
	await expect(indonesian).toBeChecked();
});

const localeCopy = {
	en: {
		settings: 'Settings',
		navigation: 'Main',
		language: 'Language',
		requirements: 'Review requirements',
		testCases: 'Review test cases',
		coverage: 'View coverage',
		coverageList: 'Requirement coverage'
	},
	id: {
		settings: 'Pengaturan',
		navigation: 'Utama',
		language: 'Bahasa',
		requirements: 'Tinjau requirement',
		testCases: 'Tinjau test case',
		coverage: 'Lihat Coverage',
		coverageList: 'Coverage requirement'
	}
} as const;

function pageOverflow(page: Page): Promise<number> {
	return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

for (const locale of ['en', 'id'] as const) {
	for (const { width, theme } of [
		{ width: 375, theme: 'dark' },
		{ width: 1440, theme: 'light' }
	] as const) {
		test(`${locale} Settings and demo Coverage are readable at ${width}px in ${theme} (FR-173, FR-174, NFR-009)`, async ({
			page
		}) => {
			const copy = localeCopy[locale];
			await page.setViewportSize({ width, height: 900 });
			await page.addInitScript(
				({ locale, theme }) => {
					localStorage.setItem('qanchor.language', locale);
					localStorage.setItem('qanchor.theme', theme);
				},
				{ locale, theme }
			);
			await page.goto('/settings');
			const html = page.locator('html');
			await expect(html).toHaveAttribute('lang', locale);
			await expect(html).toHaveAttribute('data-theme', theme);
			await expect(
				page.getByRole('navigation', { name: copy.navigation, exact: true })
			).toHaveCount(1);
			await expect(
				page.getByRole('heading', { name: copy.settings, exact: true, level: 1 })
			).toHaveCount(1);
			const language = page.getByRole('group', { name: copy.language, exact: true });
			await expect(language.getByRole('radio', { name: 'English', exact: true })).toHaveCount(1);
			await expect(
				language.getByRole('radio', { name: 'Bahasa Indonesia', exact: true })
			).toHaveCount(1);
			await expect.poll(() => pageOverflow(page)).toBe(0);
			expect(await scanA11y(page)).toEqual([]);

			await page.goto('/demo');
			await page.getByRole('button', { name: copy.requirements, exact: true }).click();
			await page.getByRole('button', { name: copy.testCases, exact: true }).click();
			await page.getByRole('button', { name: copy.coverage, exact: true }).click();
			await expect(page.getByRole('heading', { name: 'Coverage', exact: true })).toBeFocused();
			await expect(page.getByRole('list', { name: copy.coverageList })).toHaveCount(1);
			await expect(html).toHaveAttribute('lang', locale);
			await expect.poll(() => pageOverflow(page)).toBe(0);
			expect(await scanA11y(page)).toEqual([]);
		});
	}
}
