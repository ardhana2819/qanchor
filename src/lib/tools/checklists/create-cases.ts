import { localText } from '#lib/state/language.ts';
import { EMPTY_FILTER, filterToQuery } from '#lib/core/qa/filter.ts';
import { normalizeTag } from '#lib/core/qa/tags.ts';
import { CASES_MAX } from '#lib/core/qa/validation.ts';

// Copy for Create test cases on a checklist page (design 13.3 S-07, 13.7; FR-150).

const cases = (n: number) =>
	localText('{1} test {2}', '{1} test case', [n.toLocaleString('en'), n === 1 ? 'case' : 'cases']);

/** Without a count when there is nothing to create, as the button is then disabled. */
export const createButtonText = (n: number) =>
	n === 0
		? localText('Create test cases', 'Buat test case')
		: localText('Create {1}', 'Buat {1}', [cases(n)]);
export const creatingText = (n: number) => localText('Creating {1}…', 'Membuat {1}…', [cases(n)]);
export const createdText = (n: number) => localText('Created {1}.', '{1} dibuat.', [cases(n)]);

export function selectedText(selected: number, total: number): string {
	return localText('{1} of {2} selected', '{1} dari {2} terpilih', [
		selected.toLocaleString('en'),
		total.toLocaleString('en')
	]);
}

/** The duplicate warning (FR-150 AC-3): "6 of these items already exist as test cases with the tag deposit." */
export function duplicateText(count: number, slug: string): string {
	const tag = normalizeTag(slug);
	return count === 1
		? localText(
				'1 of these items already exists as a test case with the tag {1}.',
				'Satu item sudah ada sebagai test case dengan tag {1}.',
				[tag]
			)
		: localText(
				'{1} of these items already exist as test cases with the tag {2}.',
				'{1} item sudah ada sebagai test case dengan tag {2}.',
				[count.toLocaleString('en'), tag]
			);
}

/** Why nothing can be created with the current choices, or null when something can. */
export function nothingToCreateText(selected: number, toCreate: number): string | null {
	if (selected === 0) return localText('Select at least one item.', 'Pilih setidaknya satu item.');
	return toCreate === 0
		? localText(
				'Every selected item already exists as a test case.',
				'Semua item terpilih sudah ada sebagai test case.'
			)
		: null;
}

/** The limit, counted for a batch (PRD 10.5): how many more fit. */
export function roomText(stored: number): string {
	const room = Math.max(0, CASES_MAX - stored);
	return (
		localText('Only {1} more test {2}: ', 'Hanya bisa menambah {1} test case: ', [
			room.toLocaleString('en'),
			room === 1 ? 'case fits' : 'cases fit'
		]) +
		localText('this browser keeps up to ', 'browser bisa menyimpan maksimal ') +
		localText(
			'{1}. Select fewer items, or delete some test cases.',
			'{1}. Kurangi pilihan atau hapus beberapa test case.',
			[CASES_MAX.toLocaleString('en')]
		)
	);
}

/** The Test cases list filtered by the checklist's tag (FR-150 AC-4), without the base path. */
export function casesQuery(slug: string): string {
	return filterToQuery({ ...EMPTY_FILTER, tags: [normalizeTag(slug)] });
}
