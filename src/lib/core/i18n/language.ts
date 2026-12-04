export type UiLanguage = 'en' | 'id';

export const DEFAULT_UI_LANGUAGE: UiLanguage = 'en';
export const UI_LANGUAGE_STORAGE_KEY = 'qanchor.language';

/** Only list languages whose interface and bundled content are ready for release. */
export const SHIPPED_UI_LANGUAGES: readonly UiLanguage[] = ['en', 'id'];

type LanguageStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function readUiLanguage(
	getStorage: () => Pick<LanguageStorage, 'getItem'>,
	available: readonly UiLanguage[] = SHIPPED_UI_LANGUAGES
): UiLanguage {
	try {
		const stored = getStorage().getItem(UI_LANGUAGE_STORAGE_KEY);
		return available.find((language) => language === stored) ?? DEFAULT_UI_LANGUAGE;
	} catch {
		return DEFAULT_UI_LANGUAGE;
	}
}

/** Returns whether the current selection can be restored on the next visit. */
export function storeUiLanguage(
	getStorage: () => Pick<LanguageStorage, 'setItem'>,
	language: UiLanguage,
	available: readonly UiLanguage[] = SHIPPED_UI_LANGUAGES
): boolean {
	if (!available.includes(language)) return false;
	try {
		getStorage().setItem(UI_LANGUAGE_STORAGE_KEY, language);
		return true;
	} catch {
		return false;
	}
}
