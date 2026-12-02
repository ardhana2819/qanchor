import { SOURCE_MAX, type CaseIssue, type ImportError } from '#lib/core/prd/contract.ts';
import { FILE_MAX, PDF_PAGE_MAX, prdFormat, type PrdFileError } from '#lib/core/prd/file-import.ts';
import { errorsByField } from '#lib/tools/cases/draft.ts';

export function fileImportMessage(error: PrdFileError, name: string): string {
	const format = prdFormat(name);
	switch (error) {
		case 'format':
			return 'Choose a valid PDF, DOCX, or UTF-8 Markdown file, or paste the text below.';
		case 'size': {
			const limit =
				format === 'md'
					? `${FILE_MAX.md.toLocaleString('en')} bytes`
					: format === 'pdf'
						? '5 MiB'
						: '2 MiB';
			return `This file exceeds ${limit}. Choose a smaller file or paste a section below.`;
		}
		case 'corrupt':
			return 'This document could not be read. Try a new copy or paste the text below.';
		case 'protected':
			return format === 'pdf'
				? 'This PDF is password-protected. Choose an unlocked copy or paste the text below.'
				: 'This file may be password-protected or an older Word format. Choose an unlocked DOCX or paste the text below.';
		case 'empty':
			return format === 'pdf'
				? 'No selectable text found in this PDF. Paste the text below.'
				: 'No text found in this file. Choose another file or paste the text below.';
		case 'pages':
			return `This PDF exceeds ${PDF_PAGE_MAX} pages. Choose a smaller file or paste a section below.`;
		case 'expanded':
			return 'This DOCX expands beyond the import limit. Choose a smaller file or paste a section below.';
		case 'text-limit':
			return importMessage({ kind: 'source-too-long', max: SOURCE_MAX });
		case 'timeout':
			return 'This file took too long to read. Try a smaller file or paste a section below.';
		case 'unavailable':
			return 'File reading is unavailable. Try selecting the file again or paste the text below.';
	}
}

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
