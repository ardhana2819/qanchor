import type { UiLanguage } from '../i18n/language.ts';
import { TEXT_MAX } from '../qa/validation.ts';
import { err, ok, type Result } from '../result.ts';
import {
	validateSource,
	type Analysis,
	type ImportedCase,
	type ImportError,
	type Stage
} from './contract.ts';
import { analysisPrompt, casesPrompt } from './prompts.ts';
import { parseAnalysis, parseCases } from './validation.ts';

interface Accepted<T> {
	readonly revision: string;
	readonly value: T;
}

/** Route-local state. Stale results remain readable for review, but are not current. */
export interface PrdDraft {
	readonly id: string;
	readonly source: string;
	readonly analysisSequence: number;
	readonly casesSequence: number;
	readonly analysis: Accepted<Analysis> | null;
	readonly cases: Accepted<readonly ImportedCase[]> | null;
}

/** The caller supplies a unique ID for each working draft, for example a browser-generated UUID. */
export function createPrdDraft(id: string): PrdDraft {
	return { id, source: '', analysisSequence: 0, casesSequence: 0, analysis: null, cases: null };
}

function revisionFor(draft: PrdDraft, stage: Stage): string {
	const sequence = stage === 'analysis' ? draft.analysisSequence : draft.casesSequence;
	return `${draft.id}:${stage}:${sequence}`;
}

export function updatePrdSource(draft: PrdDraft, source: string): PrdDraft {
	if (source === draft.source) return draft;
	return {
		...draft,
		source,
		analysisSequence: draft.analysisSequence + 1,
		casesSequence: draft.casesSequence + 1
	};
}

export function currentAnalysis(draft: PrdDraft): Analysis | null {
	return draft.analysis?.revision === revisionFor(draft, 'analysis') ? draft.analysis.value : null;
}

export function currentCases(draft: PrdDraft): readonly ImportedCase[] | null {
	return draft.cases?.revision === revisionFor(draft, 'cases') ? draft.cases.value : null;
}

type RequirementEditError =
	| { kind: 'analysis-required' | 'requirement-not-found' | 'statement-empty' }
	| { kind: 'statement-too-long'; max: number };

export function editPrdRequirement(
	draft: PrdDraft,
	id: string,
	statement: string
): Result<PrdDraft, RequirementEditError> {
	const analysis = currentAnalysis(draft);
	if (!analysis) return err({ kind: 'analysis-required' });
	const requirement = analysis.requirements.find((item) => item.id === id);
	if (!requirement) return err({ kind: 'requirement-not-found' });
	if (statement.length > TEXT_MAX) return err({ kind: 'statement-too-long', max: TEXT_MAX });
	if (!statement.trim()) return err({ kind: 'statement-empty' });
	if (statement === requirement.statement) return ok(draft);
	const requirements = analysis.requirements.map((item) =>
		item === requirement ? { ...item, statement } : item
	);
	return ok({
		...draft,
		analysis: { revision: revisionFor(draft, 'analysis'), value: { ...analysis, requirements } },
		casesSequence: draft.casesSequence + 1
	});
}

export interface PrdPrompt {
	readonly revision: string;
	readonly text: string;
}

export function preparePrdPrompt(
	draft: PrdDraft,
	stage: Stage,
	language: UiLanguage = 'en'
): Result<PrdPrompt, ImportError> {
	const source = validateSource(draft.source);
	if (!source.ok) return source;
	const revision = revisionFor(draft, stage);
	if (stage === 'analysis')
		return ok({ revision, text: analysisPrompt(source.value, revision, language) });

	const analysis = currentAnalysis(draft);
	if (!analysis?.requirements.length) return err({ kind: 'analysis-required' });
	return ok({ revision, text: casesPrompt(source.value, analysis, revision, language) });
}

/** Failed imports return no replacement state; callers retain the draft and pasted input. */
export function importPrdResult(
	draft: PrdDraft,
	stage: Stage,
	input: string
): Result<PrdDraft, ImportError> {
	const source = validateSource(draft.source);
	if (!source.ok) return source;
	const revision = revisionFor(draft, stage);
	if (stage === 'analysis') {
		const analysis = parseAnalysis(input, source.value, revision);
		if (!analysis.ok) return analysis;
		return ok({
			...draft,
			analysis: { revision, value: analysis.value },
			casesSequence: draft.casesSequence + 1
		});
	}

	const analysis = currentAnalysis(draft);
	if (!analysis?.requirements.length) return err({ kind: 'analysis-required' });
	const cases = parseCases(input, source.value, analysis, revision);
	if (!cases.ok) return cases;
	return ok({ ...draft, cases: { revision, value: cases.value } });
}
