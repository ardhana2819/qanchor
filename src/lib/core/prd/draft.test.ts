import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STEPS_MAX, TEXT_MAX, TITLE_MAX } from '../qa/validation.ts';
import type { Result } from '../result.ts';
import { RECORDS_MAX, RESPONSE_MAX, SOURCE_MAX, type Stage } from './contract.ts';
import {
	createPrdDraft,
	currentAnalysis,
	currentCases,
	editPrdRequirement,
	importPrdResult,
	preparePrdPrompt,
	updatePrdSource,
	type PrdDraft
} from './draft.ts';

function fixture(folder: string, filename: string): string {
	return readFileSync(
		new URL(`../../../../docs/fixtures/${folder}/${filename}`, import.meta.url),
		'utf8'
	);
}

const source = fixture('t-085', 'withdrawal-prd.txt');
const analysisFixture = JSON.parse(fixture('t-085', 'analysis.json'));
const casesFixture = JSON.parse(fixture('t-085', 'cases.json'));

function value<T, E>(result: Result<T, E>): T {
	expect(result.ok).toBe(true);
	if (!result.ok) throw new Error(JSON.stringify(result.error));
	return result.value;
}

function opened(text = source, id = 'draft-1'): PrdDraft {
	return updatePrdSource(createPrdDraft(id), text);
}

function response(draft: PrdDraft, stage: Stage, payload: object): string {
	return JSON.stringify({ ...payload, revision: value(preparePrdPrompt(draft, stage)).revision });
}

function analysed(draft = opened()): PrdDraft {
	return value(importPrdResult(draft, 'analysis', response(draft, 'analysis', analysisFixture)));
}

function withCases(): PrdDraft {
	const draft = analysed();
	return value(importPrdResult(draft, 'cases', response(draft, 'cases', casesFixture)));
}

describe('Prepare local ChatGPT prompts (FR-162, FR-168, NFR-030)', () => {
	it('uses the documented templates with only the current source and reviewed context', () => {
		const docs = readFileSync(
			new URL('../../../../docs/phase-3-chatgpt-handoff.md', import.meta.url),
			'utf8'
		);
		const templates = [...docs.matchAll(/^```text\n([\s\S]*?)\n```$/gm)].map((match) => match[1]);
		const draft = opened();
		const initial = value(preparePrdPrompt(draft, 'analysis'));
		expect(initial.text).toBe(
			templates[0].replace('{{revision}}', initial.revision).replace('{{source}}', () => source)
		);

		const reviewed = value(
			editPrdRequirement(analysed(draft), 'R-02', 'Inclusive maximum of 50 USDT.')
		);
		const analysis = currentAnalysis(reviewed)!;
		const prompt = value(preparePrdPrompt(reviewed, 'cases'));
		expect(analysis.requirements[1]).toEqual({
			id: 'R-02',
			statement: 'Inclusive maximum of 50 USDT.',
			quote: analysisFixture.requirements[1].quote
		});
		expect(prompt.text).toBe(
			templates[1]
				.replace('{{revision}}', prompt.revision)
				.replace('{{source}}', () => source)
				.replace('{{requirements}}', () => JSON.stringify(analysis.requirements))
				.replace('{{questions}}', () => JSON.stringify(analysis.questions))
		);
	});

	it('requests Indonesian prose while retaining the source and response contract (FR-174)', () => {
		const draft = analysed();
		for (const stage of ['analysis', 'cases'] as const) {
			const english = value(preparePrdPrompt(draft, stage));
			const indonesian = value(preparePrdPrompt(draft, stage, 'id'));
			expect(indonesian.revision).toBe(english.revision);
			expect(indonesian.text).toContain(source);
			expect(indonesian.text).toContain('Bahasa Indonesia');
			const schema = (prompt: string) =>
				prompt.split('\n').find((line) => line.startsWith('{"version":'));
			expect(schema(indonesian.text)).toBe(schema(english.text));
			expect(schema(indonesian.text)).toContain(`"stage":"${stage}"`);
		}
	});

	it('rejects blank and oversized source, including the UTF-16 boundary', () => {
		expect(preparePrdPrompt(opened(' \n\t'), 'analysis')).toEqual({
			ok: false,
			error: { kind: 'source-empty' }
		});
		const atLimit = '🙂'.repeat(SOURCE_MAX / 2);
		expect(preparePrdPrompt(opened(atLimit), 'analysis').ok).toBe(true);
		expect(preparePrdPrompt(opened(atLimit + 'x'), 'analysis')).toEqual({
			ok: false,
			error: { kind: 'source-too-long', max: SOURCE_MAX }
		});
	});

	it('requires reviewed requirements for case work', () => {
		const noAnalysis = opened();
		const empty = value(
			importPrdResult(
				noAnalysis,
				'analysis',
				response(noAnalysis, 'analysis', {
					...analysisFixture,
					requirements: [],
					questions: []
				})
			)
		);
		for (const draft of [noAnalysis, empty]) {
			expect(preparePrdPrompt(draft, 'cases')).toEqual({
				ok: false,
				error: { kind: 'analysis-required' }
			});
			expect(importPrdResult(draft, 'cases', '{}')).toEqual({
				ok: false,
				error: { kind: 'analysis-required' }
			});
		}
	});
});

describe('Import JSON (FR-163, FR-164, FR-169, NFR-031)', () => {
	it('accepts bare or single fenced JSON and restores exact source whitespace', () => {
		const draft = opened('  Approve\t\r\n🙂 payouts.  ');
		const input = response(draft, 'analysis', {
			...analysisFixture,
			requirements: [{ statement: '<b>Review 🙂</b>', quote: 'Approve 🙂 payouts.' }],
			questions: [{ requirementNumber: 1, question: 'What is the limit?' }]
		});
		for (const paste of [input, ' ```\n' + input + '\n``` ', '```json\r\n' + input + '\r\n```']) {
			expect(currentAnalysis(value(importPrdResult(draft, 'analysis', paste)))).toEqual({
				requirements: [
					{ id: 'R-01', statement: '<b>Review 🙂</b>', quote: 'Approve\t\r\n🙂 payouts.' }
				],
				questions: [{ requirementId: 'R-01', question: 'What is the limit?' }]
			});
		}
	});

	it('validates the conflict fixture end to end and keeps unresolved cases in review', () => {
		const draft = opened(fixture('t-077', 'withdrawal-conflicts.txt'));
		const analysis = JSON.parse(fixture('t-077', 'analysis.json'));
		const cases = JSON.parse(fixture('t-077', 'cases.json'));
		const accepted = value(
			importPrdResult(draft, 'analysis', response(draft, 'analysis', analysis))
		);
		expect(currentAnalysis(accepted)?.questions.map((q) => q.requirementId)).toEqual([
			'R-04',
			'R-06'
		]);
		const imported = value(importPrdResult(accepted, 'cases', response(accepted, 'cases', cases)));
		const rows = currentCases(imported)!;
		expect(rows.filter((row) => row.issues.length === 0)).toHaveLength(6);
		expect(
			rows.slice(-2).map(({ status, expected, issues }) => ({ status, expected, issues }))
		).toEqual(
			Array(2).fill({
				status: 'needs-clarification',
				expected: null,
				issues: [{ kind: 'needs-clarification' }]
			})
		);
		expect(rows.at(-1)?.sources.map((item) => item.requirementId)).toEqual(['R-06', 'R-07']);
	});

	it('uses typed errors for malformed data, wrong stage, version and revision', () => {
		const draft = analysed();
		const valid = response(draft, 'analysis', analysisFixture);
		for (const input of [
			'{',
			'[]',
			'Here is the result:\n' + valid,
			valid + valid,
			'```json\n' + valid
		]) {
			expect(importPrdResult(draft, 'analysis', input)).toEqual({
				ok: false,
				error: { kind: 'response-malformed' }
			});
		}
		expect(importPrdResult(draft, 'analysis', '  ')).toEqual({
			ok: false,
			error: { kind: 'response-empty' }
		});
		expect(importPrdResult(draft, 'analysis', response(draft, 'analysis', casesFixture))).toEqual({
			ok: false,
			error: { kind: 'wrong-stage', expected: 'analysis' }
		});
		expect(
			importPrdResult(
				draft,
				'analysis',
				response(draft, 'analysis', { ...analysisFixture, version: 2 })
			)
		).toEqual({
			ok: false,
			error: { kind: 'unsupported-version' }
		});
		expect(
			importPrdResult(draft, 'analysis', JSON.stringify({ ...analysisFixture, revision: 0 }))
		).toEqual({
			ok: false,
			error: { kind: 'invalid-field', field: 'revision' }
		});
		expect(
			importPrdResult(
				draft,
				'analysis',
				response(opened(source, 'another-draft'), 'analysis', analysisFixture)
			)
		).toEqual({
			ok: false,
			error: { kind: 'stale-revision' }
		});
	});

	it('checks raw paste size and all three record-count boundaries', () => {
		const draft = analysed();
		const input = response(draft, 'analysis', analysisFixture).padEnd(RESPONSE_MAX, ' ');
		expect(importPrdResult(draft, 'analysis', input).ok).toBe(true);
		expect(importPrdResult(draft, 'analysis', input + ' ')).toEqual({
			ok: false,
			error: { kind: 'response-too-long', max: RESPONSE_MAX }
		});
		for (const field of ['requirements', 'questions', 'cases'] as const) {
			const stage = field === 'cases' ? 'cases' : 'analysis';
			const base = stage === 'cases' ? casesFixture : analysisFixture;
			const make = (count: number) =>
				response(draft, stage, { ...base, [field]: Array(count).fill(base[field][0]) });
			expect(importPrdResult(draft, stage, make(RECORDS_MAX)).ok).toBe(true);
			expect(importPrdResult(draft, stage, make(RECORDS_MAX + 1))).toEqual({
				ok: false,
				error: { kind: 'too-many-records', collection: field, max: RECORDS_MAX }
			});
		}
	});

	it('rejects an invalid analysis quote or question reference without replacing accepted work', () => {
		const draft = withCases();
		const snapshot = structuredClone(draft);
		const unknown = { requirementNumber: 1.5, question: 'Which amount applies?' };
		const badQuote = { statement: 'Use USDT.', quote: 'This is not a source quote.' };
		expect(
			importPrdResult(
				draft,
				'analysis',
				response(draft, 'analysis', { ...analysisFixture, questions: [unknown] })
			)
		).toEqual({
			ok: false,
			error: { kind: 'unknown-requirement', question: 1 }
		});
		expect(
			importPrdResult(
				draft,
				'analysis',
				response(draft, 'analysis', { ...analysisFixture, requirements: [badQuote] })
			)
		).toEqual({
			ok: false,
			error: { kind: 'unverified-quote', requirement: 1 }
		});
		expect(draft).toEqual(snapshot);
		expect(currentCases(draft)).toHaveLength(5);
	});

	it('retains reviewable cases with missing, unknown or unmatched source links', () => {
		const draft = analysed();
		const example = casesFixture.cases[0];
		const cases = [
			example,
			{ ...example, sources: undefined },
			{ ...example, sources: [{ requirementId: 'R-99', quote: example.sources[0].quote }] },
			{ ...example, sources: [{ requirementId: 'R-03', quote: 'Not in the source' }] },
			{ ...example, sources: [{}] }
		];
		const result = value(
			importPrdResult(draft, 'cases', response(draft, 'cases', { ...casesFixture, cases }))
		);
		expect(currentCases(result)?.map((row) => row.issues)).toEqual([
			[],
			[{ kind: 'missing-sources' }],
			[{ kind: 'unknown-requirement', source: 1 }],
			[{ kind: 'unverified-quote', source: 1 }],
			[
				{ kind: 'unknown-requirement', source: 1 },
				{ kind: 'unverified-quote', source: 1 }
			]
		]);
	});

	it('reuses QA field limits and rejects incompatible case row shapes', () => {
		const draft = withCases();
		const example = casesFixture.cases[0];
		const tooMuch = {
			...example,
			title: 'a'.repeat(TITLE_MAX + 1),
			preconditions: 'x'.repeat(TEXT_MAX + 1),
			steps: Array(STEPS_MAX + 1).fill('Action'),
			expected: ' '
		};
		const make = (row: object) => response(draft, 'cases', { ...casesFixture, cases: [row] });
		const result = value(importPrdResult(draft, 'cases', make(tooMuch)));
		expect(currentCases(result)?.[0].issues).toEqual([
			{
				kind: 'invalid-case-field',
				error: { field: 'title', problem: { kind: 'too-long', max: TITLE_MAX } }
			},
			{
				kind: 'invalid-case-field',
				error: { field: 'preconditions', problem: { kind: 'too-long', max: TEXT_MAX } }
			},
			{
				kind: 'invalid-case-field',
				error: { field: 'steps', problem: { kind: 'too-many', max: STEPS_MAX } }
			},
			{ kind: 'invalid-case-field', error: { field: 'expected', problem: { kind: 'no-expected' } } }
		]);
		for (const invalid of [
			{ ...example, kind: 'unknown' },
			{ ...example, steps: [{}] },
			{ ...example, sources: [null] },
			{ ...example, expected: null },
			{ ...example, status: 'needs-clarification' }
		]) {
			expect(importPrdResult(draft, 'cases', make(invalid))).toEqual({
				ok: false,
				error: { kind: 'invalid-field', field: 'cases.1' }
			});
		}
		expect(currentCases(draft)).toHaveLength(5);
	});
});

describe('Protect accepted work across revisions (FR-162 AC-3, FR-163 AC-3, FR-169 AC-3)', () => {
	it('keeps both old results readable when replacing and restoring source text', () => {
		const draft = withCases();
		const changed = updatePrdSource(draft, source + '\nNew line.');
		const restored = updatePrdSource(changed, source);
		expect(currentAnalysis(restored)).toBeNull();
		expect(currentCases(restored)).toBeNull();
		expect(restored.analysis).toBe(draft.analysis);
		expect(restored.cases).toBe(draft.cases);
		expect(
			importPrdResult(restored, 'analysis', response(draft, 'analysis', analysisFixture))
		).toEqual({
			ok: false,
			error: { kind: 'stale-revision' }
		});
		expect(updatePrdSource(restored, source)).toBe(restored);
	});

	it('only invalidates the case stage after an edit and refreshes it after a new analysis', () => {
		const draft = withCases();
		const savedPrompt = value(preparePrdPrompt(draft, 'analysis'));
		const priorCases = response(draft, 'cases', casesFixture);
		const edited = value(editPrdRequirement(draft, 'R-02', 'Ensure the maximum is inclusive.'));
		expect(currentAnalysis(edited)?.requirements[1].id).toBe('R-02');
		expect(value(preparePrdPrompt(edited, 'analysis'))).toEqual(savedPrompt);
		expect(currentCases(edited)).toBeNull();
		expect(edited.cases).toBe(draft.cases);
		expect(importPrdResult(edited, 'cases', priorCases)).toEqual({
			ok: false,
			error: { kind: 'stale-revision' }
		});
		expect(value(editPrdRequirement(edited, 'R-02', 'Ensure the maximum is inclusive.'))).toBe(
			edited
		);
		expect(editPrdRequirement(edited, 'R-02', ' ')).toEqual({
			ok: false,
			error: { kind: 'statement-empty' }
		});
		expect(editPrdRequirement(edited, 'R-02', 'x'.repeat(TEXT_MAX + 1))).toEqual({
			ok: false,
			error: { kind: 'statement-too-long', max: TEXT_MAX }
		});
		expect(editPrdRequirement(edited, 'R-99', 'New.')).toEqual({
			ok: false,
			error: { kind: 'requirement-not-found' }
		});

		const regenerated = analysed(draft);
		expect(currentCases(regenerated)).toBeNull();
		expect(importPrdResult(regenerated, 'cases', priorCases)).toEqual({
			ok: false,
			error: { kind: 'stale-revision' }
		});
	});
});
