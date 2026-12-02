import { describe, expect, it } from 'vitest';
import { SOURCE_MAX } from './contract.ts';
import { extractedText, markdownText, prdFormat } from './file-import.ts';

describe('PRD file source (FR-166)', () => {
	it('recognizes supported extensions case-insensitively', () => {
		expect(['a.PDF', 'a.DOCX', 'a.Markdown', 'a.md', 'a.md.exe'].map(prdFormat)).toEqual([
			'pdf',
			'docx',
			'md',
			'md',
			undefined
		]);
	});

	it('keeps Markdown formatting and normalizes line endings for the textarea', () => {
		expect(
			markdownText(new TextEncoder().encode('\ufeff# Example\r\n\r\n    Indented\r\n').buffer)
		).toEqual({ ok: true, value: '# Example\n\n    Indented\n' });
	});

	it('rejects binary, invalid UTF-8, and empty text', () => {
		expect(markdownText(Uint8Array.of(0).buffer)).toEqual({ ok: false, error: 'format' });
		expect(markdownText(Uint8Array.of(255).buffer)).toEqual({ ok: false, error: 'format' });
		expect(extractedText(' \n\t ')).toEqual({ ok: false, error: 'empty' });
	});

	it('checks UTF-16 code units without truncating the review text', () => {
		const exact = '🌊'.repeat(SOURCE_MAX / 2);
		expect(extractedText(exact)).toEqual({ ok: true, value: exact });
		expect(extractedText(exact + 'a')).toEqual({ ok: false, error: 'text-limit' });
	});
});
