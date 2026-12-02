import { err, ok, type Result } from '#lib/core/result.ts';
import { SOURCE_MAX } from './contract.ts';

export const PDF_PAGE_MAX = 50;
export const FILE_MAX = { pdf: 5 * 1024 ** 2, docx: 2 * 1024 ** 2, md: SOURCE_MAX * 4 + 3 };
export const DOCX_EXPANDED_MAX = 16 * 1024 ** 2;

export type PrdFormat = keyof typeof FILE_MAX;
export type PrdFileError =
	| 'format'
	| 'size'
	| 'corrupt'
	| 'protected'
	| 'empty'
	| 'pages'
	| 'expanded'
	| 'text-limit'
	| 'timeout'
	| 'unavailable';
export type PrdFileResult = Result<string, PrdFileError>;

export function prdFormat(name: string): PrdFormat | undefined {
	const extension = /\.([^.]+)$/u.exec(name)?.[1].toLowerCase();
	if (extension === 'markdown') return 'md';
	if (extension === 'pdf' || extension === 'docx' || extension === 'md') return extension;
}

export function matchesSignature(bytes: Uint8Array, signature: readonly number[]): boolean {
	return signature.every((byte, index) => bytes[index] === byte);
}

export function extractedText(value: string): PrdFileResult {
	const text = value.replace(/\r\n?/gu, '\n');
	if (text.length > SOURCE_MAX) return err('text-limit');
	if (!text.trim()) return err('empty');
	return ok(text);
}

export function markdownText(bytes: ArrayBuffer): PrdFileResult {
	try {
		const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
		// NUL and other binary control characters can also decode successfully as UTF-8.
		// eslint-disable-next-line no-control-regex
		if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)) return err('format');
		return extractedText(text);
	} catch {
		return err('format');
	}
}
