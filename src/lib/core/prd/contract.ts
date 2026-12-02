import type { CaseField, FieldError } from '../qa/validation.ts';
import { err, ok, type Result } from '../result.ts';

// PRD 11.6. String length uses the same UTF-16 units as the QA field rules.
export const SOURCE_MAX = 12_000;
export const RESPONSE_MAX = 48_000;
export const RECORDS_MAX = 24;
export const RESPONSE_VERSION = 1;

export type Stage = 'analysis' | 'cases';
export type SourceError = { kind: 'source-empty' } | { kind: 'source-too-long'; max: number };
export type ImportError =
	| SourceError
	| { kind: 'analysis-required' }
	| { kind: 'response-empty' | 'response-malformed' | 'unsupported-version' | 'stale-revision' }
	| { kind: 'response-too-long'; max: number }
	| { kind: 'wrong-stage'; expected: Stage }
	| { kind: 'invalid-field'; field: string }
	| { kind: 'too-many-records'; collection: 'requirements' | 'questions' | 'cases'; max: number }
	| { kind: 'unknown-requirement'; question: number }
	| { kind: 'unverified-quote'; requirement: number };

export interface Requirement {
	readonly id: string;
	readonly statement: string;
	readonly quote: string;
}

export interface PmQuestion {
	readonly requirementId: string;
	readonly question: string;
}

export interface Analysis {
	readonly requirements: readonly Requirement[];
	readonly questions: readonly PmQuestion[];
}

export interface PrdAnalysisSnapshot extends Analysis {
	readonly id: string;
}

export interface PrdCaseProvenance {
	readonly analysisId: string;
	readonly draftKey: string;
	readonly sources: readonly CaseSource[];
}

export interface CaseSource {
	readonly requirementId: string;
	readonly quote: string;
}

export type CaseIssue =
	| { kind: 'needs-clarification' | 'missing-sources' }
	| { kind: 'unknown-requirement' | 'unverified-quote'; source: number }
	| { kind: 'invalid-case-field'; error: FieldError<CaseField> };

export const CASE_KINDS = ['positive', 'negative', 'boundary', 'blockchain'] as const;
export type CaseKind = (typeof CASE_KINDS)[number];

interface CaseDetails {
	readonly title: string;
	readonly kind: CaseKind;
	readonly preconditions: string;
	readonly steps: readonly string[];
	readonly sources: readonly CaseSource[];
	readonly issues: readonly CaseIssue[];
}

export type ImportedCase = CaseDetails &
	(
		| { readonly status: 'ready'; readonly expected: string }
		| { readonly status: 'needs-clarification'; readonly expected: null }
	);

export function validateSource(source: string): Result<string, SourceError> {
	if (source.length > SOURCE_MAX) return err({ kind: 'source-too-long', max: SOURCE_MAX });
	if (!source.trim()) return err({ kind: 'source-empty' });
	return ok(source);
}
