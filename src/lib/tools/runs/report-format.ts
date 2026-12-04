import { localText } from '#lib/state/language.ts';
import { REPORT_FORMATS, type BugReport, type ReportFormat } from '#lib/core/qa/report.ts';

// The bug report's format control (design 13.3 P2-05; FR-121 AC-1). The last choice is a
// preference of this browser, like a collapsed panel, so it lives in localStorage and is not
// part of the backup (plan finding F-10).

export const REPORT_FORMAT_KEY = 'qanchor.reportFormat';

export const REPORT_FORMAT_OPTIONS: readonly { value: ReportFormat; label: string }[] = [
	{ value: 'markdown', label: 'Markdown' },
	{ value: 'jira', label: 'Jira wiki' }
];

const isFormat = (value: string | null): value is ReportFormat =>
	REPORT_FORMATS.some((format) => format === value);

/** The format chosen last, or Markdown when there is none (as in the approved prototype). */
export function readReportFormat(storage?: Pick<Storage, 'getItem'>): ReportFormat {
	try {
		// Inside the try: reading `localStorage` itself throws where storage is blocked.
		const stored = (storage ?? localStorage).getItem(REPORT_FORMAT_KEY);
		return isFormat(stored) ? stored : 'markdown';
	} catch {
		// Storage blocked by browser settings: the default applies.
		return 'markdown';
	}
}

/** Remembers the choice; false when the browser refuses (it then holds for this dialog only). */
export function storeReportFormat(
	format: ReportFormat,
	storage?: Pick<Storage, 'setItem'>
): boolean {
	try {
		(storage ?? localStorage).setItem(REPORT_FORMAT_KEY, format);
		return true;
	} catch {
		return false;
	}
}

/**
 * Shown while Jira wiki is chosen: the Jira Cloud editor does not read wiki markup and turns a
 * `#` step into a heading, but it formats pasted Markdown (owner check, 2026-11-26).
 */
export const jiraCloudHint = () =>
	localText('For Jira Cloud, use Markdown.', 'Gunakan Markdown untuk Jira Cloud.');

/** The toast after a copy (design 13.7). */
export const copiedText = (format: ReportFormat) =>
	format === 'markdown'
		? localText('Copied as Markdown', 'Disalin sebagai Markdown')
		: localText('Copied as Jira wiki markup', 'Disalin sebagai markup Jira wiki');

/** The dialog's title (design 13.3 P2-05): "Bug report: TC-12". */
export const reportTitle = (key: string) => `Bug report: ${key}`;

/** What a bug report is built from: a saved failure, or a Bug finding (plan finding F-17). */
export interface ReportSource {
	/** The dialog title, e.g. "Bug report: TC-12". */
	title: string;
	/** Names the source in the dialog's copy: "No screenshots on this result." */
	noun: 'result' | 'finding';
	/** The report as built now; null when there is nothing to report (no saved failure). */
	build: () => BugReport | null;
}
