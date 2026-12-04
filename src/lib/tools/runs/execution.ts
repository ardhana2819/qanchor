import { localText } from '#lib/state/language.ts';
import { formatKey } from '#lib/core/qa/keys.ts';
import { countsInWords, type StatusCounts } from '#lib/core/qa/run.ts';
import type { CaseSnapshot, ResultStatus, Step, TestResult } from '#lib/core/qa/types.ts';
import type {
	FieldError,
	FieldProblem,
	ResultField,
	ResultDraft
} from '#lib/core/qa/validation.ts';

// Rules and copy of the run page (design 13.3 P2-04, 13.4, 13.7; FR-111, FR-113).

/** The result form of one case. `status` null: untested, nothing picked yet. */
export interface ResultForm extends Omit<ResultDraft, 'status'> {
	status: ResultStatus | null;
}

export const STATUS_WORDS: Record<ResultStatus, string> = {
	get pass() {
		return localText('Passed', 'Lulus');
	},
	get fail() {
		return localText('Failed', 'Gagal');
	},
	blocked: 'Blocked'
};

/** The step a new failure points at: the last step, or "not step-specific" without steps. */
export function defaultFailedStep(stepCount: number): number {
	return stepCount;
}

/** The form for a case: its stored result, or an untested blank. */
export function formFor(result: TestResult | undefined, stepCount: number): ResultForm {
	if (!result) {
		return {
			status: null,
			failedStep: defaultFailedStep(stepCount),
			actual: '',
			reason: '',
			notes: '',
			linkedIssue: ''
		};
	}
	return {
		status: result.status,
		failedStep: result.failedStep ?? defaultFailedStep(stepCount),
		actual: result.actual,
		reason: result.reason,
		notes: result.notes,
		linkedIssue: result.linkedIssue
	};
}

/** Whether the form holds exactly the stored result, so nothing is waiting to be saved. */
export function isSaved(form: ResultForm, result: TestResult | undefined): boolean {
	if (!result) return form.status === null;
	return (
		form.status === result.status &&
		(result.status !== 'fail' || form.failedStep === result.failedStep) &&
		form.actual === result.actual &&
		form.reason === result.reason &&
		form.notes === result.notes &&
		form.linkedIssue.trim() === result.linkedIssue
	);
}

/** "Step 1: Open the deposit screen…", then "Not step-specific" (design 13.3 P2-04). */
export function failedStepOptions(steps: readonly Step[]): { value: string; label: string }[] {
	const options = steps.map((step, index) => {
		const words = step.action.trim().split(/\s+/);
		const start = words.slice(0, 5).join(' ');
		return {
			value: String(index + 1),
			label: localText('Step {1}: {2}{3}', 'Langkah {1}: {2}{3}', [
				index + 1,
				start,
				words.length > 5 ? '…' : ''
			])
		};
	});
	return [
		...options,
		{ value: '0', label: localText('Not step-specific', 'Tidak terkait langkah tertentu') }
	];
}

/** The text under the result control (design 13.3 P2-04, prototype). */
export function saveStatusText(
	form: ResultForm,
	result: TestResult | undefined,
	completed: boolean
): string {
	if (completed)
		return localText(
			'This run is completed. Reopen it to change results.',
			'Run sudah selesai. Buka kembali untuk mengubah hasil.'
		);
	if (form.status === null)
		return localText(
			'Pick a result. Pass is saved at once.',
			'Pilih hasil. Status Pass langsung disimpan.'
		);
	if (result && isSaved(form, result))
		return localText('Saved {1}', '{1} disimpan', [clockTime(result.updatedAt)]);
	if (form.status === 'fail')
		return localText(
			'Not saved yet: write the actual result, then save.',
			'Belum disimpan. Isi actual result, lalu simpan.'
		);
	if (form.status === 'blocked')
		return localText(
			'Not saved yet: write the reason, then save.',
			'Belum disimpan. Isi alasan, lalu simpan.'
		);
	return localText('Not saved yet.', 'Belum disimpan.');
}

/** "14:02" in local time. */
export function clockTime(time: number): string {
	const date = new Date(time);
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The first problem per field of the result form (design 13.7). */
export function resultErrorsByField(
	errors: readonly FieldError<ResultField>[]
): Map<ResultField, string> {
	const byField = new Map<ResultField, string>();
	for (const { field, problem } of errors) {
		if (!byField.has(field)) byField.set(field, problemText(field, problem));
	}
	return byField;
}

function problemText(field: ResultField, problem: FieldProblem): string {
	if (problem.kind === 'required') {
		return field === 'actual'
			? localText(
					'Write the actual result to save a failure.',
					'Isi actual result untuk menyimpan status Fail.'
				)
			: localText(
					'Write the reason to save a block.',
					'Isi alasan untuk menyimpan status Blocked.'
				);
	}
	if (problem.kind === 'too-long')
		return localText('Up to {1} characters.', 'Maksimal {1} karakter.', [
			problem.max.toLocaleString('en')
		]);
	return localText('Pick a step from the list.', 'Pilih langkah dari daftar.');
}

export type CaseListFilter = 'all' | 'untested' | ResultStatus;

export const CASE_LIST_FILTERS: readonly { value: CaseListFilter; label: string }[] = [
	{
		value: 'all',
		get label() {
			return localText('All cases', 'Semua test case');
		}
	},
	{
		value: 'untested',
		get label() {
			return localText('Untested', 'Belum diuji');
		}
	},
	{
		value: 'fail',
		get label() {
			return localText('Failed', 'Gagal');
		}
	},
	{ value: 'blocked', label: 'Blocked' },
	{
		value: 'pass',
		get label() {
			return localText('Passed', 'Lulus');
		}
	}
];

/** The index of the case named in the URL (`case=TC-12`), or the first case. */
export function caseIndexFromQuery(search: string, cases: readonly CaseSnapshot[]): number {
	const wanted = new URLSearchParams(search).get('case');
	const index = cases.findIndex((c) => formatKey(c.number) === wanted);
	return Math.max(0, index);
}

/** "TC-12 marked Failed. 18 passed, 3 failed, 2 blocked, 17 untested." (design 13.8) */
export function markedText(number: number, status: ResultStatus, counts: StatusCounts): string {
	return localText('{1} marked {2}. {3}.', '{1} ditandai {2}. {3}.', [
		formatKey(number),
		STATUS_WORDS[status],
		countsInWords(counts, localText)
	]);
}

/** "Case 19 of 40: <title>", read out when another case opens (design 13.8). */
export function positionText(index: number, total: number, title: string): string {
	return localText('Case {1} of {2}: {3}', 'Case {1} dari {2}: {3}', [index + 1, total, title]);
}

/** The complete confirmation's body (FR-113 AC-2, design 13.7). */
export function completeBody(untested: number): string {
	if (untested === 0)
		return localText('Every test case has a result.', 'Setiap test case sudah memiliki hasil.');
	const cases =
		untested === 1
			? localText('1 test case is', 'Satu test case')
			: localText('{1} test cases are', '{1} test case', [untested]);
	return localText(
		'{1} still untested. They will stay untested in the run and the release summary.',
		'{1} belum diuji. Status tersebut akan tampil dalam run dan ringkasan rilis.',
		[cases]
	);
}

/** "Run completed: 36 passed, 3 failed, 1 blocked." (design 13.7) */
export function completedText(counts: StatusCounts): string {
	return localText(
		'Run completed: {1} passed, {2} failed, {3} blocked.',
		'Run selesai: {1} lulus, {2} gagal, {3} Blocked.',
		[counts.pass, counts.fail, counts.blocked]
	);
}

const SHORTCUT_KEYS = ['p', 'f', 'b', 'j', 'k', '?'] as const;
export type Shortcut = (typeof SHORTCUT_KEYS)[number];

/** The parts of a key press the shortcuts read; a `KeyboardEvent` has them all. */
export interface KeyPress {
	key: string;
	ctrlKey: boolean;
	metaKey: boolean;
	altKey: boolean;
	defaultPrevented: boolean;
	target: EventTarget | null;
}

/**
 * The shortcut a key press means, or null (design 13.4): never with Ctrl, Alt, or Cmd, never in
 * a text field, select, or editable content, and never while a dialog is open.
 */
export function shortcutFor(event: KeyPress, dialogOpen: boolean): Shortcut | null {
	if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return null;
	if (dialogOpen || isTypingTarget(event.target)) return null;
	const key = event.key === '?' ? '?' : event.key.toLowerCase();
	return (SHORTCUT_KEYS as readonly string[]).includes(key) ? (key as Shortcut) : null;
}

const NON_TEXT_INPUTS = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'range']);

function isTypingTarget(target: EventTarget | null): boolean {
	const element = target as Partial<HTMLInputElement> | null;
	if (typeof element?.tagName !== 'string') return false;
	if (element.isContentEditable) return true;
	const tag = element.tagName.toLowerCase();
	if (tag === 'textarea' || tag === 'select') return true;
	return tag === 'input' && !NON_TEXT_INPUTS.has(element.type ?? 'text');
}
