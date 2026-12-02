import type { CaseIssue, ImportError } from '#lib/core/prd/contract.ts';
import { errorsByField } from '#lib/tools/cases/draft.ts';

export function importMessage(error: ImportError): string {
	switch (error.kind) {
		case 'source-empty':
			return 'Paste the PRD text or Markdown.';
		case 'source-too-long':
			return `The PRD exceeds ${error.max.toLocaleString('en')} characters. Try a smaller section.`;
		case 'analysis-required':
			return 'Import an analysis with at least one requirement first.';
		case 'response-empty':
		case 'response-malformed':
			return 'Paste the complete ChatGPT result for this step.';
		case 'unsupported-version':
			return 'This result uses an unsupported format version. Copy the current prompt.';
		case 'wrong-stage':
			return error.expected === 'analysis'
				? 'Paste the analysis result here. This step does not accept test case results.'
				: 'Paste the test case result here. This step does not accept analysis results.';
		case 'stale-revision':
			return 'This result is for an earlier revision. Copy the current prompt and paste its result here.';
		case 'response-too-long':
			return `The pasted result exceeds ${error.max.toLocaleString('en')} characters. Try a smaller PRD section.`;
		case 'too-many-records':
			return `The result contains more than ${error.max} ${error.collection}. Try a smaller PRD section.`;
		case 'invalid-field':
			return `The result has an invalid ${error.field.split('.').join(' ')} field. Check the response format in the prompt.`;
		case 'unknown-requirement':
			return `PM question ${error.question} refers to a requirement that is missing.`;
		case 'unverified-quote':
			return `The quote for requirement ${error.requirement} does not match the reviewed PRD.`;
	}
}

export function issueMessage(issue: CaseIssue): string {
	switch (issue.kind) {
		case 'needs-clarification':
			return 'Resolve the open question before saving this case.';
		case 'missing-sources':
			return 'This case has no source links.';
		case 'unknown-requirement':
			return `Source ${issue.source} refers to an unknown requirement.`;
		case 'unverified-quote':
			return `Source ${issue.source} has a quote that does not match the PRD.`;
		case 'invalid-case-field':
			return (
				errorsByField([issue.error]).get(issue.error.field) ?? 'Review the fields in this case.'
			);
	}
}
