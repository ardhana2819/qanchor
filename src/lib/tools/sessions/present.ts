import { findingLabel } from '#lib/core/qa/label-copy.ts';
import { localText } from '#lib/state/language.ts';
import { clockText, durationText, elapsedMs } from '#lib/core/qa/session.ts';
import {
	FINDING_TYPES,
	TIMEBOX_PRESETS,
	type FindingType,
	type Session
} from '#lib/core/qa/types.ts';
import type { FieldError, FieldProblem, SessionField } from '#lib/core/qa/validation.ts';

// Copy and form rules for the Sessions list and the session page (design 13.3 P2-06, 13.7).

/** A preset's minutes as text, or Custom with its own minutes field. */
export type TimeboxChoice = `${(typeof TIMEBOX_PRESETS)[number]}` | 'custom';

export const TIMEBOX_OPTIONS: readonly { value: TimeboxChoice; label: string }[] = [
	...TIMEBOX_PRESETS.map((minutes) => ({
		value: `${minutes}` as TimeboxChoice,
		label: localText('{1} min', '{1} menit', [minutes])
	})),
	{
		value: 'custom',
		get label() {
			return localText('Custom', 'Kustom');
		}
	}
];

/**
 * The timebox in minutes for the chosen option. Custom reads the minutes field: empty or not a
 * whole number gives NaN, which `sessionErrors` rejects as out of range.
 */
export function timeboxMinutes(choice: TimeboxChoice, custom: string): number {
	if (choice !== 'custom') return Number(choice);
	const text = custom.trim();
	return /^\d+$/.test(text) ? Number(text) : NaN;
}

/** The control's state for a stored timebox: its preset, or Custom with the minutes. */
export function timeboxChoiceOf(minutes: number): { choice: TimeboxChoice; custom: string } {
	const preset = TIMEBOX_OPTIONS.find((option) => option.value === `${minutes}`);
	return preset ? { choice: preset.value, custom: '' } : { choice: 'custom', custom: `${minutes}` };
}

/** The first problem per field of the session form, as shown under it (design 13.7). */
export function sessionErrorsByField(
	errors: readonly FieldError<SessionField>[]
): Map<SessionField, string> {
	const byField = new Map<SessionField, string>();
	for (const { field, problem } of errors) {
		if (!byField.has(field)) byField.set(field, problemText(field, problem));
	}
	return byField;
}

function problemText(field: SessionField, problem: FieldProblem): string {
	if (problem.kind === 'required')
		return field === 'charter'
			? localText('Enter a charter.', 'Masukkan charter.')
			: localText('Fill in this field.', 'Isi kolom ini.');
	if (problem.kind === 'too-long')
		return localText('Up to {1} characters.', 'Maksimal {1} karakter.', [
			problem.max.toLocaleString('en')
		]);
	if (problem.kind === 'out-of-range')
		return localText('Timebox from {1} to {2} minutes.', 'Timebox antara {1} dan {2} menit.', [
			problem.min,
			problem.max
		]);
	return localText('Check this field.', 'Periksa kolom ini.');
}

const countWord = (count: number, word: string) =>
	`${count.toLocaleString('en')} ${word}${count === 1 ? '' : 's'}`;

/** The delete confirmation's body, naming the findings and screenshots deleted with it. */
export function deleteSessionBody(findingCount: number, screenshotCount: number): string {
	if (findingCount === 0)
		return localText(
			'It has no findings. This cannot be undone.',
			'Sesi ini belum memiliki temuan. Penghapusan bersifat permanen.'
		);
	const findings = countWord(findingCount, 'finding');
	const what = screenshotCount
		? localText('{1} and {2} are', '{1} dan {2}', [
				findings,
				countWord(screenshotCount, 'screenshot')
			])
		: `${findings} ${findingCount === 1 ? 'is' : 'are'}`;
	return localText(
		'Its {1} deleted too. This cannot be undone.',
		'{1} juga akan dihapus secara permanen.',
		[what]
	);
}

export const deleteSessionTitle = (charter: string) =>
	localText('Delete session "{1}"?', 'Hapus sesi "{1}"?', [charter]);
export const deletedSessionText = (charter: string) =>
	localText('Deleted session "{1}".', 'Sesi "{1}" dihapus.', [charter]);

/** The clock line (design 13.9 decision 2): live while running or paused, the total once ended. */
export function clockLine(session: Session, now: number): string {
	if (session.status === 'ended')
		return localText('Ended after {1}', 'Berakhir setelah {1}', [
			durationText(elapsedMs(session, now), localText)
		]);
	const text = clockText(session, now, localText);
	return session.status === 'paused' ? localText('{1} · paused', '{1} · dijeda', [text]) : text;
}

export const timeboxReachedMessage = () =>
	localText(
		'Timebox reached. The session keeps running until you end it.',
		'Timebox tercapai. Sesi terus berjalan sampai diakhiri.'
	);

export const FINDING_TYPE_OPTIONS: readonly { value: FindingType; label: string }[] =
	FINDING_TYPES.map((type) => ({
		value: type,
		get label() {
			return findingLabel(type, localText);
		}
	}));

export type FindingFilter = FindingType | 'all';

/** The findings list filter (FR-131 AC-2): all, or one type. */
export const FINDING_FILTER_OPTIONS: readonly { value: FindingFilter; label: string }[] = [
	{
		value: 'all',
		get label() {
			return localText('All', 'Semua');
		}
	},
	...FINDING_TYPE_OPTIONS
];

/** The finding field's error, as shown under it. */
export function findingTextError(errors: readonly FieldError<'text'>[]): string | undefined {
	const problem = errors[0]?.problem;
	if (!problem) return undefined;
	if (problem.kind === 'too-long')
		return localText('Up to {1} characters.', 'Maksimal {1} karakter.', [
			problem.max.toLocaleString('en')
		]);
	return localText('Write the finding.', 'Tulis temuan.');
}

/** "No bug findings." under a filter that matches none. */
export const noFindingsOfType = (type: FindingType) =>
	localText('No {1} findings.', 'Tidak ada temuan berjenis {1}.', [
		findingLabel(type, localText).toLowerCase()
	]);

/** The finding delete confirmation's body. */
export function deleteFindingBody(screenshotCount: number): string {
	if (screenshotCount === 0)
		return localText('This cannot be undone.', 'Tindakan ini bersifat permanen.');
	return localText(
		'Its {1} {2} deleted too. This cannot be undone.',
		'{1} {2} juga akan dihapus secara permanen.',
		[countWord(screenshotCount, 'screenshot'), screenshotCount === 1 ? 'is' : 'are']
	);
}
