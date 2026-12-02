import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import JSZip from 'jszip';
import { DOCX_EXPANDED_MAX, FILE_MAX } from '../../src/lib/core/prd/file-import.ts';
import { appOpened } from './helpers.ts';

const fileInput = (page: Page) => page.getByLabel('PRD file', { exact: true });
const source = (page: Page) => page.getByLabel('PRD text or Markdown');

function fixture(name: string): string {
	return fileURLToPath(new URL(`../fixtures/prd-import/${name}.pdf`, import.meta.url));
}

function file(name: string, buffer: Buffer | string) {
	return { name, mimeType: 'application/octet-stream', buffer: Buffer.from(buffer) };
}

async function docx(expanded = false) {
	const zip = new JSZip();
	zip.file(
		'[Content_Types].xml',
		'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
	);
	zip.file(
		'_rels/.rels',
		'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
	);
	zip.file(
		'word/document.xml',
		'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Review withdrawals — 出金確認</w:t></w:r></w:p><w:p><w:r><w:t>Reject requests with insufficient balance.</w:t></w:r></w:p></w:body></w:document>'
	);
	if (expanded) zip.file('word/media/synthetic.bin', Buffer.alloc(DOCX_EXPANDED_MAX));
	return file(
		'withdrawal.docx',
		await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
	);
}

async function open(page: Page) {
	await page.goto('/generate');
	await appOpened(page);
	await expect(source(page)).toBeEnabled();
}

test('imports plain text from each file format with format-specific workers (FR-166 AC-1, NFR-029, NFR-030)', async ({
	page,
	context
}) => {
	const requests: string[] = [];
	const consoleErrors: string[] = [];
	context.on('request', (request) => requests.push(request.url()));
	page.on('console', (message) => {
		if (message.type() === 'error') consoleErrors.push(message.text());
	});
	await open(page);
	const choose = page.getByRole('button', { name: 'Choose file' });
	await choose.focus();
	const [picker] = await Promise.all([
		page.waitForEvent('filechooser'),
		page.keyboard.press('Enter')
	]);
	await picker.setFiles(
		file('withdrawal.MARKDOWN', '\ufeff# Withdrawal\r\n\r\n- Display the fee.\r\n')
	);
	await expect(source(page)).toHaveValue('# Withdrawal\n\n- Display the fee.\n');
	await expect(page.getByText('Read withdrawal.MARKDOWN.')).toBeVisible();
	expect(requests.filter((url) => /prd-(pdf|docx)|pdf-assets\/|pdf\.worker/u.test(url))).toEqual(
		[]
	);

	await fileInput(page).setInputFiles(fixture('plain'));
	await expect(source(page)).toHaveValue(/Withdrawal policy[\s\S]*insufficient[\s\S]*出金確認/u);
	await expect(page.getByTestId('prd-prompt')).toHaveValue(/出金確認/u);
	expect(requests.some((url) => url.includes('prd-docx'))).toBe(false);

	await fileInput(page).setInputFiles(await docx());
	await expect(source(page)).toHaveValue(
		'Review withdrawals — 出金確認\n\nReject requests with insufficient balance.'
	);
	await expect(page.getByRole('button', { name: 'Copy analysis prompt' })).toBeEnabled();
	expect(requests.every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true);
	expect(consoleErrors).toEqual([]);
});

test('explains invalid files and preserves the source (FR-166 AC-2)', async ({ page }) => {
	await open(page);
	await source(page).fill('Keep reviewing this draft.');
	const alert = page.getByRole('alert');
	const check = async (input: string | ReturnType<typeof file>, message: RegExp) => {
		await fileInput(page).setInputFiles(input);
		await expect(alert).toContainText(message);
		await expect(alert).toBeFocused();
		await expect(source(page)).toHaveValue('Keep reviewing this draft.');
		await expect(page.getByRole('button', { name: 'Copy analysis prompt' })).toBeEnabled();
	};
	await check(file('renamed.pdf', 'Not a PDF'), /choose a valid/iu);
	await check(file('corrupt.pdf', '%PDF-1.7\ninvalid'), /could not be read/iu);
	await check(fixture('scan'), /no selectable text/iu);
	await check(fixture('password'), /password-protected/iu);
	await check(file('large.docx', Buffer.alloc(FILE_MAX.docx + 1)), /exceeds 2 MiB/u);
	await check(await docx(true), /expands beyond the import limit/u);
	await check(file('too-long.md', 'x'.repeat(12_001)), /exceeds 12,000/u);
	await fileInput(page).setInputFiles(file('exact-limit.md', 'x'.repeat(12_000)));
	await expect(alert).toHaveCount(0);
	await expect(source(page)).toHaveValue('x'.repeat(12_000));
});

test('supersedes a late import on reselect, manual edit, and navigation (FR-166 AC-3, NFR-019)', async ({
	page
}) => {
	await page.addInitScript(() => {
		const NativeWorker = window.Worker;
		window.Worker = class extends NativeWorker {
			constructor(url: string | URL, options?: WorkerOptions) {
				super(url, options);
				if (!String(url).includes('prd-pdf')) return;
				// Hold the reply even after terminate to simulate an already queued worker response.
				const nativeTerminate = this.terminate.bind(this);
				nativeTerminate();
				this.terminate = () => {
					document.documentElement.dataset.fileWorkerTerminated = 'true';
				};
				this.postMessage = () => {
					window.addEventListener(
						'late-prd-reply',
						() => {
							this.dispatchEvent(
								new MessageEvent('message', { data: { ok: true, value: 'Stale source' } })
							);
						},
						{ once: true }
					);
				};
				document.documentElement.dataset.fileWorkerTerminated = 'false';
			}
		};
	});
	await open(page);
	const start = async () => {
		await fileInput(page).setInputFiles(fixture('plain'));
		await expect(page.getByText('Reading plain.pdf…')).toBeVisible();
		await expect(page.locator('html')).toHaveAttribute('data-file-worker-terminated', 'false');
	};
	const release = async () => {
		await expect(page.locator('html')).toHaveAttribute('data-file-worker-terminated', 'true');
		await page.evaluate(() => window.dispatchEvent(new Event('late-prd-reply')));
	};
	await start();
	await fileInput(page).setInputFiles(file('new.md', '# New source'));
	await release();
	await expect(source(page)).toHaveValue('# New source');

	await start();
	await source(page).fill('Manual edit');
	await release();
	await expect(source(page)).toHaveValue('Manual edit');
	await source(page).fill('');

	await start();
	await page.getByRole('navigation').getByRole('link', { name: 'Test cases', exact: true }).click();
	await expect(page).toHaveURL(/\/cases$/u);
	await release();
	await page.getByRole('navigation').getByRole('link', { name: 'Generate from PRD' }).click();
	await expect(source(page)).toHaveValue('');
});
