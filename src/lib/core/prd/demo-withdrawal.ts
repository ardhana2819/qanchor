import type { UiLanguage } from '../i18n/language.ts';
import { indonesianWithdrawal } from './demo-withdrawal-id.ts';
import type { Result } from '../result.ts';
import { RESPONSE_VERSION, validateSource, type ImportError } from './contract.ts';
import { parseAnalysis, parseCases } from './validation.ts';

const source = `# Withdraw USDT on multiple networks

This fictional wallet uses simulated balances and recipients.

1. On Ethereum or Polygon, confirming a withdrawal with a valid recipient, sufficient balance for the amount and fee, and an amount within the allowed range creates one Pending withdrawal on the selected network.
2. If an unsupported network is submitted, show “Network not supported” and create no withdrawal.
3. The maximum withdrawal is 50 USDT, inclusive. If the amount is above 50 USDT, show “Amount exceeds maximum” and create no withdrawal.
4. Reject withdrawals below the product minimum and create no withdrawal. The minimum amount is still to be defined.
`;

const requirements = [
	{
		statement:
			'Create one pending withdrawal on the selected supported network when all validations pass.',
		quote:
			'On Ethereum or Polygon, confirming a withdrawal with a valid recipient, sufficient balance for the amount and fee, and an amount within the allowed range creates one Pending withdrawal on the selected network.'
	},
	{
		statement: 'Reject a withdrawal submitted on an unsupported network.',
		quote:
			'If an unsupported network is submitted, show “Network not supported” and create no withdrawal.'
	},
	{
		statement: 'Allow exactly 50 USDT and reject amounts above 50 USDT.',
		quote:
			'The maximum withdrawal is 50 USDT, inclusive. If the amount is above 50 USDT, show “Amount exceeds maximum” and create no withdrawal.'
	},
	{
		statement: 'Reject amounts below the product minimum once its value is defined.',
		quote:
			'Reject withdrawals below the product minimum and create no withdrawal. The minimum amount is still to be defined.'
	}
];

const sampleFailure = {
	caseTitle: 'Accept a withdrawal at the 50 USDT maximum',
	actual:
		'The wallet showed “Amount exceeds maximum” at exactly 50 USDT and created no withdrawal.',
	environment: 'Simulated wallet · Demo data'
} as const;

function evidence(requirementNumber: number) {
	return {
		requirementId: `R-${String(requirementNumber).padStart(2, '0')}`,
		quote: requirements[requirementNumber - 1].quote
	};
}

const fundedWallet =
	'The simulated wallet has a valid recipient and sufficient balance for the amount and fee. The test amount satisfies the minimum.';

const cases = [
	{
		title: 'Confirm a valid withdrawal on Polygon',
		kind: 'positive',
		status: 'ready',
		preconditions: fundedWallet,
		steps: ['Select Polygon.', 'Enter 25 USDT and confirm the withdrawal.'],
		expected: 'Exactly one withdrawal appears as Pending on Polygon.',
		sources: [evidence(1), evidence(3)]
	},
	{
		title: 'Reject a withdrawal on an unsupported network',
		kind: 'negative',
		status: 'ready',
		preconditions: `${fundedWallet} The simulation allows submitting an unsupported network.`,
		steps: ['Submit a 25 USDT withdrawal with Solana as the network.'],
		expected: 'The wallet shows “Network not supported” and creates no withdrawal.',
		sources: [evidence(2)]
	},
	{
		title: sampleFailure.caseTitle,
		kind: 'boundary',
		status: 'ready',
		preconditions: fundedWallet,
		steps: ['Select Ethereum.', 'Enter exactly 50 USDT and confirm the withdrawal.'],
		expected: 'Exactly one withdrawal appears as Pending on Ethereum.',
		sources: [evidence(1), evidence(3)]
	},
	{
		title: 'Reject a withdrawal above the 50 USDT maximum',
		kind: 'boundary',
		status: 'ready',
		preconditions: fundedWallet,
		steps: ['Select Ethereum.', 'Submit a withdrawal of 50.01 USDT.'],
		expected: 'The wallet shows “Amount exceeds maximum” and creates no withdrawal.',
		sources: [evidence(3)]
	},
	{
		title: 'Check the withdrawal minimum',
		kind: 'boundary',
		status: 'needs-clarification',
		preconditions: 'A valid recipient and sufficient balance are available in the simulation.',
		steps: ['Confirm the minimum and its boundary with the PM before choosing a test amount.'],
		expected: null,
		sources: [evidence(4)]
	}
];

function requireValid<T>(result: Result<T, ImportError>): T {
	if (!result.ok) throw new Error(`Invalid USDT demo fixture: ${result.error.kind}`);
	return result.value;
}

export function loadWithdrawalDemo(language: UiLanguage = 'en') {
	const content =
		language === 'id'
			? indonesianWithdrawal
			: {
					source,
					requirements,
					cases,
					sampleFailure,
					question: 'What is the minimum withdrawal amount for each supported network?'
				};
	const reviewedSource = requireValid(validateSource(content.source));
	const analysis = requireValid(
		parseAnalysis(
			JSON.stringify({
				version: RESPONSE_VERSION,
				stage: 'analysis',
				revision: 'withdrawal-demo-analysis',
				requirements: content.requirements,
				questions: [
					{
						requirementNumber: 4,
						question: content.question
					}
				]
			}),
			reviewedSource,
			'withdrawal-demo-analysis'
		)
	);
	const importedCases = requireValid(
		parseCases(
			JSON.stringify({
				version: RESPONSE_VERSION,
				stage: 'cases',
				revision: 'withdrawal-demo-cases',
				cases: content.cases
			}),
			reviewedSource,
			analysis,
			'withdrawal-demo-cases'
		)
	);
	return {
		source: reviewedSource,
		analysis,
		cases: importedCases,
		sampleFailure: content.sampleFailure
	};
}
