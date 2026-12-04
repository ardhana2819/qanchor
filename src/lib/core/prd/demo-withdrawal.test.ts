import { describe, expect, it } from 'vitest';
import { loadWithdrawalDemo } from './demo-withdrawal.ts';

describe('USDT withdrawal demo fixture (FR-170, FR-171)', () => {
	it('provides four ready cases with verified evidence for the supported, unsupported, and boundary flows', () => {
		const { source, analysis, cases } = loadWithdrawalDemo();
		const ready = cases.filter((item) => item.status === 'ready');
		expect(ready.map(({ kind, issues }) => [kind, issues])).toEqual([
			['positive', []],
			['negative', []],
			['boundary', []],
			['boundary', []]
		]);
		expect(ready.map(({ expected }) => expected)).toEqual([
			'Exactly one withdrawal appears as Pending on Polygon.',
			'The wallet shows “Network not supported” and creates no withdrawal.',
			'Exactly one withdrawal appears as Pending on Ethereum.',
			'The wallet shows “Amount exceeds maximum” and creates no withdrawal.'
		]);
		for (const item of cases) {
			for (const link of item.sources) {
				expect(source).toContain(link.quote);
				expect(analysis.requirements.find(({ id }) => id === link.requirementId)?.quote).toBe(
					link.quote
				);
			}
		}
	});

	it('links the PM question to the minimum and leaves that requirement uncovered by ready cases', () => {
		const { analysis, cases } = loadWithdrawalDemo();
		const readyLinks = new Set(
			cases
				.filter((item) => item.status === 'ready' && item.issues.length === 0)
				.flatMap((item) => item.sources.map((link) => link.requirementId))
		);
		expect(
			analysis.requirements.filter(({ id }) => !readyLinks.has(id)).map(({ id }) => id)
		).toEqual(['R-04']);
		expect(analysis.questions).toEqual([
			{
				requirementId: 'R-04',
				question: 'What is the minimum withdrawal amount for each supported network?'
			}
		]);
		expect(cases.filter((item) => item.status !== 'ready')).toEqual([
			expect.objectContaining({
				expected: null,
				issues: [{ kind: 'needs-clarification' }],
				sources: [expect.objectContaining({ requirementId: 'R-04' })]
			})
		]);
	});

	it('ties a simulated rejection at exactly 50 USDT to one eligible boundary case', () => {
		const { cases, sampleFailure } = loadWithdrawalDemo();
		expect(cases.filter((item) => item.title === sampleFailure.caseTitle)).toEqual([
			expect.objectContaining({
				kind: 'boundary',
				status: 'ready',
				issues: [],
				steps: expect.arrayContaining(['Enter exactly 50 USDT and confirm the withdrawal.']),
				expected: 'Exactly one withdrawal appears as Pending on Ethereum.'
			})
		]);
		expect(sampleFailure.actual).toContain('at exactly 50 USDT and created no withdrawal');
		expect(sampleFailure.environment).toContain('Demo data');
	});
});

it('preserves demo coverage and verifies quotes against the Indonesian PRD (FR-174)', () => {
	const original = loadWithdrawalDemo();
	const localized = loadWithdrawalDemo('id');
	const structure = (fixture: ReturnType<typeof loadWithdrawalDemo>) =>
		fixture.cases.map(({ kind, status, issues, sources }) => ({
			kind,
			status,
			issues,
			requirements: sources.map((source) => source.requirementId)
		}));
	expect(structure(localized)).toEqual(structure(original));
	expect(localized.analysis.questions.map((question) => question.requirementId)).toEqual(['R-04']);
	for (const requirement of localized.analysis.requirements) {
		expect(localized.source).toContain(requirement.quote);
	}
	for (const item of localized.cases) {
		for (const link of item.sources) {
			expect(
				localized.analysis.requirements.find(({ id }) => id === link.requirementId)?.quote
			).toBe(link.quote);
		}
	}
	expect(
		localized.cases.find(({ title }) => title === localized.sampleFailure.caseTitle)
	).toMatchObject({ status: 'ready', kind: 'boundary' });
	expect(localized.sampleFailure.actual).toContain('50 USDT');
});
