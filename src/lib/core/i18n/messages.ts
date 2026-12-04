import type { UiLanguage } from './language.ts';

export type Message = (english: string, indonesian: string, values?: readonly unknown[]) => string;

export function messagesFor(locale: UiLanguage): Message {
	return (english, indonesian, values) => {
		const text = locale === 'id' ? indonesian : english;
		return values
			? text.replace(/\{(\d+)\}/g, (_, position: string) =>
					String(values[Number(position) - 1] ?? '')
				)
			: text;
	};
}

export const englishMessages = messagesFor('en');
