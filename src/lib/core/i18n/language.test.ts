import { describe, expect, it, vi } from 'vitest';
import {
	readUiLanguage,
	storeUiLanguage,
	UI_LANGUAGE_STORAGE_KEY,
	type UiLanguage
} from './language.ts';
import { shellMessages } from './shell.ts';

const bilingual: readonly UiLanguage[] = ['en', 'id'];

describe('UI language preference foundation (FR-173)', () => {
	it('round-trips both choices using a dedicated key when both are available', () => {
		const data = new Map([['qanchor.theme', 'dark']]);
		const getStorage = () => ({
			getItem: (key: string) => data.get(key) ?? null,
			setItem: (key: string, value: string) => data.set(key, value)
		});
		expect(readUiLanguage(getStorage, bilingual)).toBe('en');
		for (const language of bilingual) {
			expect(storeUiLanguage(getStorage, language, bilingual)).toBe(true);
			expect(data.get(UI_LANGUAGE_STORAGE_KEY)).toBe(language);
			expect(readUiLanguage(getStorage, bilingual)).toBe(language);
		}
		expect(data.get('qanchor.theme')).toBe('dark');
	});

	it('falls back to English for missing, unknown, or unreleased values', () => {
		const englishOnly: readonly UiLanguage[] = ['en'];
		for (const stored of [null, '', 'id-ID', 'fr', 'id']) {
			expect(readUiLanguage(() => ({ getItem: () => stored }), englishOnly)).toBe('en');
		}
		const setItem = vi.fn();
		expect(storeUiLanguage(() => ({ setItem }), 'id', englishOnly)).toBe(false);
		expect(setItem).not.toHaveBeenCalled();
	});

	it('handles storage blocked before or during access', () => {
		const blocked = () => {
			throw new DOMException('Access denied', 'SecurityError');
		};
		expect(readUiLanguage(blocked, bilingual)).toBe('en');
		expect(readUiLanguage(() => ({ getItem: blocked }), bilingual)).toBe('en');
		expect(storeUiLanguage(blocked, 'id', bilingual)).toBe(false);
		expect(storeUiLanguage(() => ({ setItem: blocked }), 'id', bilingual)).toBe(false);
	});

	it('provides matching keys and accessible text in both shell catalogs', () => {
		expect(Object.keys(shellMessages.id).sort()).toEqual(Object.keys(shellMessages.en).sort());
		expect(Object.values(shellMessages.id).every((text) => text.trim() !== '')).toBe(true);
		expect(shellMessages.id.skipToContent).toBe('Langsung ke konten');
	});
});
