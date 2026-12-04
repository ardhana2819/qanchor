import { localText } from '#lib/state/language.ts';
import { formatKey } from '#lib/core/qa/keys.ts';
import { CASES_MAX } from '#lib/core/qa/validation.ts';
import type { CaseSaveError } from '#lib/state/test-cases.svelte.ts';
import { WRITE_ERRORS } from '#lib/tools/wallets/present.ts';

// Copy for the test case list (design 13.3 P2-01, 13.7).

export { PRIORITY_LABELS } from '#lib/core/qa/types.ts';

export const SAVE_ERRORS: Record<CaseSaveError, string> = {
	...WRITE_ERRORS,
	get limit() {
		return localText(
			'This browser already keeps {1} test cases, the most it can. Delete some to add more.',
			'Browser sudah menyimpan batas maksimum {1} test case. Hapus beberapa sebelum menambah lagi.',
			[CASES_MAX.toLocaleString('en')]
		);
	}
};

const cases = (n: number) =>
	`${n.toLocaleString('en')} ${n === 1 ? 'test case' : localText('test cases', 'test case')}`;

/** "124 test cases", or "12 of 124 match" while a filter hides some. */
export function countText(shown: number, total: number): string {
	return shown === total
		? cases(total)
		: localText('{1} of {2} match', '{1} dari {2} cocok', [
				shown.toLocaleString('en'),
				total.toLocaleString('en')
			]);
}

/** The delete confirmation's body (FR-102 AC-2, design 13.7). */
export function deleteBody(runCount: number): string {
	if (runCount === 0)
		return localText('It is not in any run.', 'Test case ini belum digunakan dalam run.');
	if (runCount === 1)
		return localText(
			'It is in 1 run. That run keeps its own copy.',
			'Test case ada di 1 run. Run itu menyimpan salinannya sendiri.'
		);
	return localText(
		'It is in {1} runs. Those runs keep their own copy.',
		'Test case ada di {1} run. Setiap run menyimpan salinannya sendiri.',
		[runCount]
	);
}

/** The closed tag filter: "Any tag", "1 tag", "2 tags". */
export function tagFilterSummary(count: number): string {
	if (count === 0) return localText('Any tag', 'Semua tag');
	return `${count} ${count === 1 ? 'tag' : 'tags'}`;
}

/** The chips a row shows, at most three, then "+2" for the rest (design 13.3). */
export function visibleTags(tags: readonly string[]): { shown: string[]; more: number } {
	return { shown: tags.slice(0, 3), more: Math.max(0, tags.length - 3) };
}

export const deletedText = (number: number) =>
	localText('Deleted {1}.', '{1} dihapus.', [formatKey(number)]);
export const duplicatedText = (number: number) =>
	localText('Duplicated as {1}.', 'Disalin sebagai {1}.', [formatKey(number)]);
