import { createSubscriber } from 'svelte/reactivity';
import { messagesFor } from '#lib/core/i18n/messages.ts';
import { derived, get, writable } from 'svelte/store';
import {
	DEFAULT_UI_LANGUAGE,
	readUiLanguage,
	SHIPPED_UI_LANGUAGES,
	storeUiLanguage,
	type UiLanguage
} from '#lib/core/i18n/language.ts';

const language = writable<UiLanguage>(DEFAULT_UI_LANGUAGE);
const messages = { en: messagesFor('en'), id: messagesFor('id') };

export const uiLanguage = { subscribe: language.subscribe };

export const uiText = derived(uiLanguage, (locale) => messages[locale]);

const subscribeLanguage = createSubscriber((update) => {
	let initial = true;
	return language.subscribe(() => {
		if (initial) initial = false;
		else update();
	});
});

export function currentUiLanguage(): UiLanguage {
	subscribeLanguage();
	return get(language);
}

export function localText(
	english: string,
	indonesian: string,
	values?: readonly unknown[]
): string {
	return messages[currentUiLanguage()](english, indonesian, values);
}

function activate(next: UiLanguage): void {
	document.documentElement.lang = next;
	language.set(next);
}

export function loadLanguage(): void {
	activate(readUiLanguage(() => localStorage));
}

export function selectLanguage(next: UiLanguage): boolean {
	if (!SHIPPED_UI_LANGUAGES.includes(next)) return false;
	activate(next);
	return storeUiLanguage(() => localStorage, next);
}
