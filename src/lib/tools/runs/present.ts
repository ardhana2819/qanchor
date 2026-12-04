import { localText } from '#lib/state/language.ts';
import type { StatusCounts } from '#lib/core/qa/run.ts';
import { screenshotErrorText } from '#lib/core/qa/screenshots.ts';
import {
	CASES_PER_RUN_MAX,
	type FieldError,
	type FieldProblem,
	type RunField
} from '#lib/core/qa/validation.ts';
import type { ScreenshotSaveError } from '#lib/state/runs.svelte.ts';
import { WRITE_ERRORS } from '#lib/tools/wallets/present.ts';

// Copy for the run list and New run (design 13.3 P2-03, P2-03a, 13.7).

/** "Run 2026-11-23": the default name of a new run, from the local date (design 13.3). */
export function defaultRunName(now: Date): string {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `Run ${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** "18 / 40": cases with a result out of all cases, beside the results bar (design 13.3). */
export function progressText(counts: StatusCounts): string {
	return `${counts.total - counts.untested} / ${counts.total}`;
}

/** "40 selected" in the picker toolbar and the footer (design 13.3 P2-03a). */
export function selectedText(count: number): string {
	return localText('{1} selected', '{1} terpilih', [count.toLocaleString('en')]);
}

/** Why Create run is disabled, or null when the selection can make a run (FR-110 AC-1). */
export function selectionProblem(count: number): string | null {
	if (count < 1)
		return localText('Select at least one test case.', 'Pilih setidaknya satu test case.');
	if (count > CASES_PER_RUN_MAX)
		return localText('Up to {1} test cases per run.', 'Maksimal {1} test case per run.', [
			CASES_PER_RUN_MAX
		]);
	return null;
}

/** The first problem per field of the run form, as shown under it (design 13.7). */
export function runErrorsByField(errors: readonly FieldError<RunField>[]): Map<RunField, string> {
	const byField = new Map<RunField, string>();
	for (const { field, problem } of errors) {
		if (!byField.has(field)) byField.set(field, problemText(field, problem));
	}
	return byField;
}

// The case count is not a field: Create run stays disabled until `selectionProblem` is null.
function problemText(field: RunField, problem: FieldProblem): string {
	if (problem.kind === 'required')
		return field === 'name'
			? localText('Enter a name.', 'Masukkan nama.')
			: localText('Fill in this field.', 'Isi kolom ini.');
	if (problem.kind === 'too-long')
		return localText('Up to {1} characters.', 'Maksimal {1} karakter.', [
			problem.max.toLocaleString('en')
		]);
	return localText('Check this field.', 'Periksa kolom ini.');
}

/** The delete confirmation's body (FR-113 AC-4, design 13.7), naming the screenshots too. */
export function deleteRunBody(resultCount: number, screenshotCount = 0): string {
	if (resultCount === 0)
		return localText(
			'It has no results yet. This cannot be undone.',
			'Run ini belum memiliki hasil. Penghapusan bersifat permanen.'
		);
	const results = countWord(resultCount, 'result');
	const what = screenshotCount
		? localText('{1} and {2} are', '{1} dan {2}', [
				results,
				countWord(screenshotCount, 'screenshot')
			])
		: `${results} ${resultCount === 1 ? 'is' : 'are'}`;
	return localText(
		'Its {1} deleted too. This cannot be undone.',
		'{1} juga akan dihapus secara permanen.',
		[what]
	);
}

const countWord = (count: number, word: string) =>
	`${count.toLocaleString('en')} ${word}${count === 1 ? '' : 's'}`;

export const deleteRunTitle = (name: string) =>
	localText('Delete run "{1}"?', 'Hapus run "{1}"?', [name]);
export const deletedRunText = (name: string) =>
	localText('Deleted run "{1}".', 'Run "{1}" dihapus.', [name]);
export const createdRunText = (name: string) =>
	localText('Created run "{1}".', 'Run "{1}" dibuat.', [name]);

/** A failed save of a result or a screenshot: a screenshot refusal has its own copy (13.7). */
export function saveErrorText(error: ScreenshotSaveError): string {
	return typeof error === 'string' ? WRITE_ERRORS[error] : screenshotErrorText(error);
}
