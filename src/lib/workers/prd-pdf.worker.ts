import {
	getDocument,
	GlobalWorkerOptions,
	PasswordException,
	type PDFDocumentProxy
} from 'pdfjs-dist';
import parserUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { extractedText, PDF_PAGE_MAX, type PrdFileResult } from '#lib/core/prd/file-import.ts';
import { SOURCE_MAX } from '#lib/core/prd/contract.ts';
import { err } from '#lib/core/result.ts';

async function extract(pdf: PDFDocumentProxy): Promise<PrdFileResult> {
	if (pdf.numPages > PDF_PAGE_MAX) return err('pages');
	let text = '';
	for (let index = 1; index <= pdf.numPages; index++) {
		const page = await pdf.getPage(index);
		const content = await page.getTextContent();
		const pageText = content.items
			.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
			.join('')
			.trim();
		if (!pageText) continue;
		text = text ? text + '\n\n' + pageText : pageText;
		if (text.length > SOURCE_MAX) return err('text-limit');
	}
	return extractedText(text);
}

async function readPdf(data: ArrayBuffer): Promise<PrdFileResult> {
	const parser = new Worker(parserUrl, { type: 'module' });
	GlobalWorkerOptions.workerPort = parser;
	const assets = new URL('/pdf-assets/', self.location.origin);
	try {
		const task = getDocument({
			data,
			cMapUrl: new URL('cmaps/', assets).href,
			standardFontDataUrl: new URL('standard_fonts/', assets).href,
			useWorkerFetch: true,
			useSystemFonts: false,
			disableFontFace: true,
			useWasm: false,
			stopAtErrors: true
		});
		try {
			return await extract(await task.promise);
		} finally {
			await task.destroy();
		}
	} catch (error) {
		return err(error instanceof PasswordException ? 'protected' : 'corrupt');
	} finally {
		parser.terminate();
	}
}

self.onmessage = async ({ data }: MessageEvent<ArrayBuffer>) => {
	const result = await readPdf(data);
	self.postMessage(result);
};
