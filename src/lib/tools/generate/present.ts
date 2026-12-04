import { localText } from '#lib/state/language.ts';
import { SOURCE_MAX, type CaseIssue, type ImportError } from '#lib/core/prd/contract.ts';
import { FILE_MAX, PDF_PAGE_MAX, prdFormat, type PrdFileError } from '#lib/core/prd/file-import.ts';
import { errorsByField } from '#lib/tools/cases/draft.ts';

export function fileImportMessage(error: PrdFileError, name: string): string {
	const format = prdFormat(name);
	switch (error) {
		case 'format':
			return localText(
				'Choose a valid PDF, DOCX, or UTF-8 Markdown file, or paste the text below.',
				'Pilih file PDF, DOCX, atau Markdown UTF-8 yang valid, atau tempel teksnya di bawah.'
			);
		case 'size': {
			const limit =
				format === 'md'
					? localText('{1} bytes', '{1} byte', [FILE_MAX.md.toLocaleString('en')])
					: format === 'pdf'
						? '5 MiB'
						: '2 MiB';
			return localText(
				'This file exceeds {1}. Choose a smaller file or paste a section below.',
				'File melebihi {1}. Pilih file yang lebih kecil atau tempel sebagian teks di bawah.',
				[limit]
			);
		}
		case 'corrupt':
			return localText(
				'This document could not be read. Try a new copy or paste the text below.',
				'Dokumen gagal dibaca. Coba salinan lain atau tempel teksnya di bawah.'
			);
		case 'protected':
			return format === 'pdf'
				? localText(
						'This PDF is password-protected. Choose an unlocked copy or paste the text below.',
						'PDF dilindungi kata sandi. Pilih salinan yang terbuka atau tempel teksnya di bawah.'
					)
				: localText(
						'This file may be password-protected or an older Word format. Choose an unlocked DOCX or paste the text below.',
						'File mungkin dilindungi kata sandi atau memakai format Word lama. Pilih DOCX yang terbuka atau tempel teksnya di bawah.'
					);
		case 'empty':
			return format === 'pdf'
				? localText(
						'No selectable text found in this PDF. Paste the text below.',
						'PDF ini tidak memiliki teks yang bisa dipilih. Tempel teksnya di bawah.'
					)
				: localText(
						'No text found in this file. Choose another file or paste the text below.',
						'Tidak ada teks di file ini. Pilih file lain atau tempel teksnya di bawah.'
					);
		case 'pages':
			return localText(
				'This PDF exceeds {1} pages. Choose a smaller file or paste a section below.',
				'PDF melebihi {1} halaman. Pilih file yang lebih kecil atau tempel sebagian teks di bawah.',
				[PDF_PAGE_MAX]
			);
		case 'expanded':
			return localText(
				'This DOCX expands beyond the import limit. Choose a smaller file or paste a section below.',
				'Ukuran DOCX setelah diekstrak melebihi batas impor. Pilih file yang lebih kecil atau tempel sebagian teks di bawah.'
			);
		case 'text-limit':
			return importMessage({ kind: 'source-too-long', max: SOURCE_MAX });
		case 'timeout':
			return localText(
				'This file took too long to read. Try a smaller file or paste a section below.',
				'Waktu membaca file terlalu lama. Coba file yang lebih kecil atau tempel sebagian teks di bawah.'
			);
		case 'unavailable':
			return localText(
				'File reading is unavailable. Try selecting the file again or paste the text below.',
				'Pembacaan file tidak tersedia. Pilih ulang file atau tempel teksnya di bawah.'
			);
	}
}

export function importMessage(error: ImportError): string {
	switch (error.kind) {
		case 'source-empty':
			return localText('Paste the PRD text or Markdown.', 'Tempel teks PRD atau Markdown.');
		case 'source-too-long':
			return localText(
				'The PRD exceeds {1} characters. Try a smaller section.',
				'PRD melebihi {1} karakter. Coba bagian yang lebih pendek.',
				[error.max.toLocaleString('en')]
			);
		case 'analysis-required':
			return localText(
				'Import an analysis with at least one requirement first.',
				'Impor analisis yang memiliki minimal satu requirement terlebih dahulu.'
			);
		case 'response-empty':
		case 'response-malformed':
			return localText(
				'Paste the complete ChatGPT result for this step.',
				'Tempel hasil ChatGPT lengkap untuk langkah ini.'
			);
		case 'unsupported-version':
			return localText(
				'This result uses an unsupported format version. Copy the current prompt.',
				'Versi format hasil ini tidak didukung. Salin prompt terbaru.'
			);
		case 'wrong-stage':
			return error.expected === 'analysis'
				? localText(
						'Paste the analysis result here. This step does not accept test case results.',
						'Tempel hasil analisis di sini. Hasil test case bisa diimpor di langkah berikutnya.'
					)
				: localText(
						'Paste the test case result here. This step does not accept analysis results.',
						'Tempel hasil test case di sini. Hasil analisis hanya bisa diimpor di langkah sebelumnya.'
					);
		case 'stale-revision':
			return localText(
				'This result is for an earlier revision. Copy the current prompt and paste its result here.',
				'Hasil ini berasal dari revisi lama. Salin prompt terbaru dan tempel hasilnya di sini.'
			);
		case 'response-too-long':
			return localText(
				'The pasted result exceeds {1} characters. Try a smaller PRD section.',
				'Hasil yang ditempel melebihi {1} karakter. Coba bagian PRD yang lebih pendek.',
				[error.max.toLocaleString('en')]
			);
		case 'too-many-records':
			return localText(
				'The result contains more than {1} {2}. Try a smaller PRD section.',
				'Hasil memiliki lebih dari {1} {2}. Coba bagian PRD yang lebih pendek.',
				[error.max, error.collection]
			);
		case 'invalid-field':
			return localText(
				'The result has an invalid {1} field. Check the response format in the prompt.',
				'Kolom {1} pada hasil tidak valid. Periksa format respons di prompt.',
				[error.field.split('.').join(' ')]
			);
		case 'unknown-requirement':
			return localText(
				'PM question {1} refers to a requirement that is missing.',
				'Pertanyaan untuk PM nomor {1} merujuk pada requirement yang tidak ditemukan.',
				[error.question]
			);
		case 'unverified-quote':
			return localText(
				'The quote for requirement {1} does not match the reviewed PRD.',
				'Kutipan untuk requirement {1} tidak cocok dengan PRD yang ditinjau.',
				[error.requirement]
			);
	}
}

export function issueMessage(issue: CaseIssue): string {
	switch (issue.kind) {
		case 'needs-clarification':
			return localText(
				'Resolve the open question before saving this case.',
				'Jawab pertanyaan yang masih terbuka sebelum menyimpan test case ini.'
			);
		case 'missing-sources':
			return localText(
				'This case has no source links.',
				'Test case ini belum terhubung ke sumber.'
			);
		case 'unknown-requirement':
			return localText(
				'Source {1} refers to an unknown requirement.',
				'Sumber {1} merujuk pada requirement yang tidak dikenal.',
				[issue.source]
			);
		case 'unverified-quote':
			return localText(
				'Source {1} has a quote that does not match the PRD.',
				'Kutipan pada sumber {1} tidak cocok dengan PRD.',
				[issue.source]
			);
		case 'invalid-case-field':
			return (
				errorsByField([issue.error]).get(issue.error.field) ??
				localText('Review the fields in this case.', 'Tinjau kolom pada test case ini.')
			);
	}
}
