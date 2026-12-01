import { caseErrors, TEXT_MAX } from '../qa/validation.ts';
import { err, ok, type Result } from '../result.ts';
import {
	CASE_KINDS,
	RECORDS_MAX,
	RESPONSE_MAX,
	RESPONSE_VERSION,
	type Analysis,
	type CaseKind,
	type CaseSource,
	type CaseIssue,
	type ImportError,
	type ImportedCase,
	type PmQuestion,
	type Requirement,
	type Stage
} from './contract.ts';
import { sourceQuotes } from './source-quotes.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isReviewText(value: unknown): value is string {
	return typeof value === 'string' && value.length <= TEXT_MAX && value.trim() !== '';
}

function invalidField(field: string): Result<never, ImportError> {
	return err({ kind: 'invalid-field', field });
}

function envelope(
	input: string,
	stage: Stage,
	revision: string
): Result<Record<string, unknown>, ImportError> {
	if (input.length > RESPONSE_MAX) return err({ kind: 'response-too-long', max: RESPONSE_MAX });
	const text = input.trim();
	if (!text) return err({ kind: 'response-empty' });

	const fence = /^```(?:json)?\r?\n([\s\S]*)\r?\n```$/u.exec(text);
	let value: unknown;
	try {
		value = JSON.parse(fence?.[1] ?? text);
	} catch {
		return err({ kind: 'response-malformed' });
	}
	if (!isRecord(value)) return err({ kind: 'response-malformed' });
	if (value.version !== RESPONSE_VERSION) return err({ kind: 'unsupported-version' });
	if (value.stage !== stage) return err({ kind: 'wrong-stage', expected: stage });
	if (typeof value.revision !== 'string') return invalidField('revision');
	if (value.revision !== revision) return err({ kind: 'stale-revision' });
	return ok(value);
}

function collection(
	value: Record<string, unknown>,
	field: 'requirements' | 'questions' | 'cases'
): Result<unknown[], ImportError> {
	const rows = value[field];
	if (!Array.isArray(rows)) return invalidField(field);
	if (rows.length > RECORDS_MAX) {
		return err({ kind: 'too-many-records', collection: field, max: RECORDS_MAX });
	}
	return ok(rows);
}

export function parseAnalysis(
	input: string,
	source: string,
	revision: string
): Result<Analysis, ImportError> {
	const response = envelope(input, 'analysis', revision);
	if (!response.ok) return response;
	const requirementRows = collection(response.value, 'requirements');
	if (!requirementRows.ok) return requirementRows;
	const questionRows = collection(response.value, 'questions');
	if (!questionRows.ok) return questionRows;
	const matchQuote = sourceQuotes(source);

	const requirements: Requirement[] = [];
	for (const [index, row] of requirementRows.value.entries()) {
		if (!isRecord(row) || !isReviewText(row.statement) || typeof row.quote !== 'string') {
			return invalidField(`requirements.${index + 1}`);
		}
		const quote = matchQuote(row.quote);
		if (quote === null) return err({ kind: 'unverified-quote', requirement: index + 1 });
		requirements.push({
			id: `R-${String(index + 1).padStart(2, '0')}`,
			statement: row.statement,
			quote
		});
	}

	const questions: PmQuestion[] = [];
	for (const [index, row] of questionRows.value.entries()) {
		if (
			!isRecord(row) ||
			!isReviewText(row.question) ||
			typeof row.requirementNumber !== 'number'
		) {
			return invalidField(`questions.${index + 1}`);
		}
		const requirement = requirements[row.requirementNumber - 1];
		if (!requirement) return err({ kind: 'unknown-requirement', question: index + 1 });
		questions.push({ requirementId: requirement.id, question: row.question });
	}
	return ok({ requirements, questions });
}

function isCaseKind(value: unknown): value is CaseKind {
	return CASE_KINDS.some((kind) => kind === value);
}

function caseRow(
	value: unknown,
	requirementIds: ReadonlySet<string>,
	matchQuote: ReturnType<typeof sourceQuotes>
): ImportedCase | null {
	if (!isRecord(value)) return null;
	const { title, kind, status, preconditions, steps, expected, sources: links = [] } = value;
	if (
		typeof title !== 'string' ||
		!isCaseKind(kind) ||
		typeof preconditions !== 'string' ||
		!Array.isArray(steps) ||
		!steps.every((step): step is string => typeof step === 'string') ||
		!Array.isArray(links)
	)
		return null;

	const outcome =
		status === 'ready' && typeof expected === 'string'
			? ({ status, expected } as const)
			: status === 'needs-clarification' && expected === null
				? ({ status, expected } as const)
				: null;
	if (!outcome) return null;

	const issues: CaseIssue[] = [];
	if (status === 'needs-clarification') issues.push({ kind: 'needs-clarification' });
	if (links.length === 0) issues.push({ kind: 'missing-sources' });

	const sources: CaseSource[] = [];
	for (const [index, link] of links.entries()) {
		if (!isRecord(link)) return null;
		const { requirementId = '', quote = '' } = link;
		if (typeof requirementId !== 'string' || typeof quote !== 'string') return null;
		const source = index + 1;
		const matched = matchQuote(quote);
		if (!requirementIds.has(requirementId)) issues.push({ kind: 'unknown-requirement', source });
		if (matched === null) issues.push({ kind: 'unverified-quote', source });
		sources.push({ requirementId, quote: matched ?? quote });
	}

	const errors = caseErrors({
		title,
		preconditions,
		steps: steps.map((action) => ({ action, expected: '' })),
		expected: outcome.expected ?? '',
		tags: []
	});
	for (const error of errors) {
		if (status === 'needs-clarification' && error.problem.kind === 'no-expected') continue;
		issues.push({ kind: 'invalid-case-field', error });
	}

	return { title, kind, preconditions, steps, sources, issues, ...outcome };
}

export function parseCases(
	input: string,
	source: string,
	analysis: Analysis,
	revision: string
): Result<readonly ImportedCase[], ImportError> {
	const response = envelope(input, 'cases', revision);
	if (!response.ok) return response;
	const rows = collection(response.value, 'cases');
	if (!rows.ok) return rows;
	const requirementIds = new Set(analysis.requirements.map((requirement) => requirement.id));
	const matchQuote = sourceQuotes(source);
	const cases: ImportedCase[] = [];
	for (const [index, row] of rows.value.entries()) {
		const draft = caseRow(row, requirementIds, matchQuote);
		if (!draft) return invalidField(`cases.${index + 1}`);
		cases.push(draft);
	}
	return ok(cases);
}
