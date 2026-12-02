import type { PrdAnalysisSnapshot, PrdCaseProvenance } from '#lib/core/prd/contract.ts';
import { currentAnalysis, currentCases, type PrdDraft } from '#lib/core/prd/draft.ts';
import { DEFAULT_PRIORITY, type TestCase } from '#lib/core/qa/types.ts';
import type { NewCase } from './db.ts';

export interface PrdCaseBatch {
	snapshot: PrdAnalysisSnapshot;
	fields: (NewCase & { provenance: PrdCaseProvenance })[];
	selectedKeys: string[];
}

export interface SavedPrdAnalysis {
	snapshot: PrdAnalysisSnapshot;
	cases: TestCase[];
}

export async function preparePrdBatch(
	draft: PrdDraft,
	selected: readonly number[]
): Promise<PrdCaseBatch | null> {
	const analysis = currentAnalysis(draft);
	const cases = currentCases(draft);
	if (!analysis || !cases || !draft.cases || !selected.length) return null;
	const analysisId = draft.cases.revision;
	const selectedCases = [...new Set(selected)].map((index) =>
		Number.isInteger(index) ? cases[index] : undefined
	);
	const ready = selectedCases.filter((item) => item?.status === 'ready');
	if (ready.length !== selectedCases.length || ready.some((item) => item.issues.length))
		return null;

	const fields = await Promise.all(
		ready.map(async ({ title, preconditions, steps, expected, sources }) => {
			const record: NewCase = {
				title,
				preconditions,
				steps: steps.map((action) => ({ action, expected: '' })),
				expected,
				tags: [],
				priority: DEFAULT_PRIORITY
			};
			// Stable across retries and reordered imports, and never stores the full draft as an index key.
			const bytes = new TextEncoder().encode(JSON.stringify([analysisId, record, sources]));
			const digest = await crypto.subtle.digest('SHA-256', bytes);
			const draftKey = Array.from(new Uint8Array(digest), (byte) =>
				byte.toString(16).padStart(2, '0')
			).join('');
			return { ...record, provenance: { analysisId, draftKey, sources } };
		})
	);
	return {
		snapshot: { id: analysisId, ...analysis },
		selectedKeys: fields.map((item) => item.provenance.draftKey),
		fields: [...new Map(fields.map((item) => [item.provenance.draftKey, item])).values()]
	};
}
