import { englishMessages, type Message } from '#lib/core/i18n/messages.ts';
import { formatKey } from './keys.ts';
import { countStatuses, countsInWords, issueHref, resultsByCase } from './run.ts';
import type { CaseSnapshot, Run, TestResult } from './types.ts';

// The run summary copied as Markdown (FR-113 AC-5), laid out as in the approved prototype.

/**
 * Escapes characters that change inline Markdown, so user text shows as typed. Each line of the
 * summary starts with fixed text, so characters that only format at the start of a line (`#`,
 * `-`, `1.`) need no escape. A backslash before ASCII punctuation is a CommonMark escape.
 */
export function escapeInlineMarkdown(text: string): string {
	return text.replace(/[\\`*_[\]<>|~&]/g, '\\$&');
}

/** One line of user text: line breaks and the spaces around them become one space. */
export function oneLine(text: string): string {
	return text.trim().replace(/\s*[\r\n]+\s*/g, ' ');
}

/** The first line of user text, trimmed. */
export function firstLine(text: string): string {
	return text.trim().split(/\r?\n/, 1)[0]?.trim() ?? '';
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * The run as Markdown: name, release and environment when set, counts per status, then each
 * failed and blocked case in key order with the first line of its actual result or reason and
 * its linked issue. Ends with one newline.
 */
export function runSummaryMarkdown(
	run: Run,
	results: readonly TestResult[],
	localText: Message = englishMessages
): string {
	const md = (text: string) => escapeInlineMarkdown(oneLine(text));
	const counts = countStatuses(run.id, run.cases, results);
	const lines = [localText('## Run: {1}', '## Test run: {1}', [md(run.name)]), ''];

	const meta: string[] = [];
	if (run.release.trim() !== '')
		meta.push(localText('- Release: {1}', '- Rilis: {1}', [md(run.release)]));
	if (run.environment.trim() !== '') meta.push(`- Environment: ${md(run.environment)}`);
	if (meta.length > 0) lines.push(...meta, '');

	lines.push(`${countsInWords(counts, localText)} (${plural(counts.total, 'case')})`);

	const byCase = resultsByCase(run.id, results);
	const open = run.cases.flatMap((item) => {
		const result = byCase.get(item.number);
		return result && result.status !== 'pass' ? [{ item, result }] : [];
	});
	if (open.length > 0) {
		lines.push('', localText('### Failed and blocked', '### Gagal dan Blocked'));
		for (const { item, result } of open) lines.push(openResultLine(item, result, localText));
	}
	return `${lines.join('\n')}\n`;
}

/**
 * A failed or blocked case as a Markdown list item: key, title, status, the first line of the
 * actual result or reason, and the linked issue (FR-113 AC-5, FR-140 AC-4).
 */
export function openResultLine(
	item: Pick<CaseSnapshot, 'number' | 'title'>,
	result: Pick<TestResult, 'status' | 'actual' | 'reason' | 'linkedIssue'>,
	localText: Message = englishMessages
): string {
	const md = (text: string) => escapeInlineMarkdown(oneLine(text));
	const failed = result.status === 'fail';
	const detail = escapeInlineMarkdown(firstLine(failed ? result.actual : result.reason));
	// A URL becomes an autolink, where escapes would show; its href has `<` and `>` encoded.
	const href = issueHref(result.linkedIssue);
	const issue = href ? `<${href}>` : md(result.linkedIssue);
	return (
		`- ${formatKey(item.number)} ${md(item.title)}: ${failed ? localText('Failed', 'Gagal') : 'Blocked'}.` +
		(detail ? ` ${detail}` : '') +
		(issue ? ` (${issue})` : '')
	);
}
