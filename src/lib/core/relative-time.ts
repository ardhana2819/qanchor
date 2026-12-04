// "Updated" times in record lists (design 13.3): a relative time on screen, the full date in the
// `<time>` element. Computed when rendered; nothing ticks, so the page stays idle (NFR-005).

import type { UiLanguage } from '#lib/core/i18n/language.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function formatters(locale: string) {
	return {
		relative: new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }),
		dateOnly: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
		full: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })
	};
}

const dates = { en: formatters('en-GB'), id: formatters('id-ID') };

/** "just now", "5 minutes ago", "yesterday", then the date from a week on ("12 Nov 2026"). */
export function relativeTime(then: number, now: number, locale: UiLanguage = 'en'): string {
	const elapsed = Math.max(0, now - then);
	const { relative, dateOnly } = dates[locale];
	if (elapsed < MINUTE) return locale === 'id' ? 'baru saja' : 'just now';
	if (elapsed < HOUR) return relative.format(-Math.floor(elapsed / MINUTE), 'minute');
	if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), 'hour');
	if (elapsed < 7 * DAY) return relative.format(-Math.floor(elapsed / DAY), 'day');
	return dateOnly.format(then);
}

/** "20 Nov 2026, 14:02" in local time. */
export function fullDateTime(time: number, locale: UiLanguage = 'en'): string {
	return dates[locale].full.format(time);
}
