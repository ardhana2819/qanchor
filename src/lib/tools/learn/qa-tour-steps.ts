import type { TourStep } from './tour-steps.ts';

type Copy = readonly [string, string];

function step(target: string, title: Copy, body: Copy, fallback?: string): TourStep {
	return {
		selector: `[data-qa-tour="${target}"]`,
		fallbackSelector: fallback ? `[data-qa-tour="${fallback}"]` : undefined,
		previewHeight: 160,
		title,
		body
	};
}

const prdSource = step(
	'prd-source',
	['Add your PRD', 'Masukkan PRD'],
	[
		'Paste the text or choose a PDF, DOCX, or Markdown file. Review the extracted text before copying a prompt.',
		'Tempel teks atau pilih file PDF, DOCX, atau Markdown. Tinjau teks hasil ekstraksi sebelum menyalin prompt.'
	]
);
const prdAnalysis = step(
	'prd-analysis',
	['Import the analysis', 'Impor analisis'],
	[
		'Copy the analysis prompt into ChatGPT. Paste its response back into QAnchor and import it.',
		'Salin prompt analisis ke ChatGPT. Tempel responsnya kembali ke QAnchor lalu impor.'
	]
);

export const qaTourSteps = {
	cases: [
		step(
			'cases-new',
			['Create a test case', 'Buat test case'],
			[
				'Give the case a clear title, steps, and expected results so someone else can repeat the check.',
				'Beri judul yang jelas, langkah, dan expected result agar orang lain bisa mengulang pengujiannya.'
			]
		),
		step(
			'cases-filter',
			['Find the cases you need', 'Cari test case yang diperlukan'],
			[
				'Once you have cases, search by text or narrow the list with tags and priority.',
				'Setelah ada test case, cari berdasarkan teks atau persempit daftar dengan tag dan prioritas.'
			],
			'cases-new'
		),
		step(
			'cases-run',
			['Take matching cases into a run', 'Pakai test case yang cocok di run'],
			[
				'New run with these carries the current filter to the case picker. Review the selection there before you create the run.',
				'Buat run dari hasil ini membawa filter aktif ke pemilih test case. Tinjau pilihannya di sana sebelum membuat run.'
			],
			'cases-new'
		)
	],
	'cases:editor': [
		step(
			'case-title',
			['Describe one check', 'Jelaskan satu pengujian'],
			[
				'Name what you are testing. Use priority and tags to make the case easy to find later.',
				'Beri nama sesuai hal yang diuji. Pakai prioritas dan tag agar test case mudah ditemukan lagi.'
			]
		),
		step(
			'case-steps',
			['Write repeatable steps', 'Tulis langkah yang bisa diulang'],
			[
				'Record the action and what should happen. Add preconditions when someone needs to prepare data or an environment first.',
				'Catat tindakan dan hasil yang diharapkan. Tambahkan prasyarat jika perlu menyiapkan data atau environment.'
			]
		),
		step(
			'case-save',
			['Save and use the case', 'Simpan dan gunakan test case'],
			[
				'Save the case, then find it in Test Cases or select it when creating a run.',
				'Simpan test case, lalu cari di Test Cases atau pilih saat membuat run.'
			]
		)
	],
	runs: [
		step(
			'runs-new',
			['Start a test run', 'Mulai test run'],
			[
				'Use New run to choose existing test cases. If you have no cases yet, create one in Test Cases first.',
				'Pakai Run baru untuk memilih test case yang sudah ada. Jika belum ada, buat satu dulu di Test Cases.'
			]
		),
		step(
			'runs-list',
			['Open a run to record results', 'Buka run untuk mencatat hasil'],
			[
				'Open a run from this list to work through its cases and record Pass, Fail, or Blocked.',
				'Buka run dari daftar ini untuk menguji case satu per satu dan mencatat Pass, Fail, atau Blocked.'
			]
		),
		step(
			'runs-list',
			['Share what happened', 'Bagikan hasil pengujian'],
			[
				'In the run, a failed result can produce a bug report. When you finish testing, complete the run and copy its summary.',
				'Di dalam run, kamu bisa membuat bug report dari hasil Fail. Setelah pengujian selesai, selesaikan run dan salin ringkasannya.'
			]
		)
	],
	'runs:new': [
		step(
			'run-fields',
			['Describe the run', 'Isi konteks run'],
			[
				'Give the run a name. Add a release to group it in Releases, and record the build or environment you are testing.',
				'Beri nama run. Isi rilis agar run dikelompokkan di Releases, dan catat build atau environment yang diuji.'
			],
			'run-new-heading'
		),
		step(
			'run-picker',
			['Choose the cases to execute', 'Pilih test case yang akan dijalankan'],
			[
				'Filter and select the cases for this run. If there are none, create a test case before coming back.',
				'Filter dan pilih test case untuk run ini. Jika belum ada, buat test case sebelum kembali.'
			],
			'run-new-heading'
		),
		step(
			'run-create',
			['Review the selection', 'Tinjau pilihan'],
			[
				'Check the selected count. Create run opens the first case when you are ready to start.',
				'Periksa jumlah yang dipilih. Saat siap, Buat run akan membuka test case pertama.'
			],
			'run-new-heading'
		)
	],
	'runs:view': [
		step(
			'run-case',
			['Read the case before testing', 'Baca test case sebelum menguji'],
			[
				'Review the steps and expected results. Use the case list or the navigation buttons to choose a case.',
				'Tinjau langkah dan expected result. Gunakan daftar test case atau tombol navigasi untuk memilih case.'
			],
			'run-progress'
		),
		step(
			'run-result',
			['Record the outcome', 'Catat hasil pengujian'],
			[
				'Choose Pass, Fail, or Blocked. Record what happened for Fail or explain what prevented the check for Blocked.',
				'Pilih Pass, Fail, atau Blocked. Catat hasil aktual untuk Fail atau alasan pengujian terhambat untuk Blocked.'
			],
			'run-progress'
		),
		step(
			'run-bug',
			['Report a failure', 'Laporkan kegagalan'],
			[
				'After saving a Fail result, use Create bug report. Review the draft, then copy it to your issue tracker.',
				'Setelah menyimpan hasil Fail, pilih Buat bug report. Tinjau drafnya, lalu salin ke issue tracker.'
			],
			'run-result'
		),
		step(
			'run-copy',
			['Share the run summary', 'Bagikan ringkasan run'],
			[
				'When testing is finished, complete the run and copy its summary to share the status.',
				'Setelah pengujian selesai, selesaikan run dan salin ringkasannya untuk membagikan status.'
			]
		)
	],
	sessions: [
		step(
			'session-fields',
			['Set an exploratory goal', 'Tentukan tujuan eksplorasi'],
			[
				'Write a charter that names what to explore. Set a timebox and optionally add a release and environment.',
				'Tulis charter yang menjelaskan apa yang akan dieksplorasi. Pilih timebox dan isi rilis atau environment jika perlu.'
			],
			'sessions-heading'
		),
		step(
			'session-start',
			['Start the session', 'Mulai sesi'],
			[
				'Start session opens a timer and a place to capture Bug, Question, Idea, or Note findings as you test.',
				'Mulai sesi membuka timer dan tempat mencatat temuan Bug, Question, Idea, atau Note saat menguji.'
			],
			'sessions-heading'
		),
		step(
			'sessions-list',
			['Return to your findings', 'Buka kembali temuanmu'],
			[
				'Open a session to review findings, end the session, copy its summary, or draft a report from a Bug finding.',
				'Buka sesi untuk meninjau temuan, mengakhiri sesi, menyalin ringkasan, atau membuat laporan dari temuan Bug.'
			],
			'sessions-heading'
		)
	],
	'sessions:view': [
		step(
			'session-clock',
			['Track your timebox', 'Pantau timebox'],
			[
				'Check elapsed and remaining time. The session continues when the timebox is reached until you end it.',
				'Periksa waktu yang lewat dan tersisa. Sesi tetap berjalan saat timebox habis sampai kamu mengakhirinya.'
			]
		),
		step(
			'session-compose',
			['Capture each finding', 'Catat setiap temuan'],
			[
				'Choose Bug, Question, Idea, or Note, write the observation, and attach a screenshot if useful.',
				'Pilih Bug, Question, Idea, atau Note, tulis hasil pengamatan, dan sertakan screenshot jika diperlukan.'
			],
			'session-findings'
		),
		step(
			'session-findings',
			['Review findings and report bugs', 'Tinjau temuan dan laporkan bug'],
			[
				'Open Create bug report on a Bug finding to prepare an editable report.',
				'Pilih Buat bug report pada temuan Bug untuk menyiapkan laporan yang bisa diedit.'
			]
		),
		step(
			'session-copy',
			['Share what you found', 'Bagikan temuanmu'],
			[
				'End the session when you are done testing. Copy the session summary to share the findings.',
				'Akhiri sesi saat pengujian selesai. Salin ringkasan sesi untuk membagikan temuan.'
			]
		)
	],
	releases: [
		step(
			'releases-list',
			['Find a release', 'Cari rilis'],
			[
				'Give a run or session a release label to group it here. Open a release to see its test evidence.',
				'Isi nama rilis pada run atau sesi agar dikelompokkan di sini. Buka rilis untuk melihat hasil pengujiannya.'
			]
		),
		step(
			'releases-list',
			['Read the pass rate', 'Baca tingkat kelulusan'],
			[
				'Open a release to see the latest result per case. The pass rate uses executed cases.',
				'Buka rilis untuk melihat hasil terbaru tiap test case. Tingkat kelulusan dihitung dari test case yang sudah dijalankan.'
			]
		),
		step(
			'releases-list',
			['Review and share the summary', 'Tinjau dan bagikan ringkasan'],
			[
				'In the release detail, review failures and blockers before using Copy summary.',
				'Di detail rilis, tinjau kegagalan dan hambatan sebelum memakai Salin ringkasan.'
			]
		)
	],
	'releases:view': [
		step(
			'release-stats',
			['Read the release totals', 'Baca angka ringkasan rilis'],
			[
				'The totals use the latest result per case. Use the executed count to interpret the pass rate.',
				'Ringkasan memakai hasil terbaru tiap test case. Baca tingkat kelulusan bersama jumlah case yang dijalankan.'
			]
		),
		step(
			'release-cases',
			['Review failures and blockers', 'Tinjau kegagalan dan hambatan'],
			[
				'Check the latest results for open failures, blockers, and linked issues. Open a run or session for more detail.',
				'Periksa kegagalan, hambatan, dan issue terkait pada hasil terbaru. Buka run atau sesi untuk detailnya.'
			],
			'release-stats'
		),
		step(
			'release-copy',
			['Copy the release summary', 'Salin ringkasan rilis'],
			[
				'Copy the Markdown summary and paste it into your release ticket or team chat.',
				'Salin ringkasan Markdown lalu tempel ke tiket rilis atau chat tim.'
			]
		)
	],
	'generate:source': [
		prdSource,
		prdAnalysis,
		step(
			'prd-requirements-overview',
			['Review requirements', 'Tinjau requirement'],
			[
				'After importing the analysis, verify requirements against their source quotes and review the questions for PM.',
				'Setelah mengimpor analisis, cocokkan requirement dengan kutipan sumber dan tinjau pertanyaan untuk PM.'
			]
		),
		step(
			'prd-cases-overview',
			['Review and save test cases', 'Tinjau dan simpan test case'],
			[
				'Use the test case prompt in ChatGPT, import its result, then review and save the cases you want.',
				'Gunakan prompt test case di ChatGPT, impor hasilnya, lalu tinjau dan simpan test case yang dipilih.'
			]
		),
		step(
			'prd-coverage-overview',
			['Check Coverage or try the demo', 'Cek Coverage atau coba demo'],
			[
				'Use Coverage to find requirements without saved cases and start a run with selected cases. Try demo lets you practice with sample data.',
				'Pakai Coverage untuk mencari requirement tanpa test case tersimpan dan buat run dari pilihanmu. Coba demo untuk latihan dengan data contoh.'
			]
		)
	],
	'generate:requirements': [
		step(
			'prd-requirements',
			['Check the requirement and its evidence', 'Periksa requirement dan sumbernya'],
			[
				'Review each requirement against its source quote. Correct the wording if the analysis missed something.',
				'Cocokkan setiap requirement dengan kutipan sumber. Koreksi isinya jika analisis melewatkan sesuatu.'
			]
		),
		step(
			'prd-questions',
			['Review questions for PM', 'Tinjau pertanyaan untuk PM'],
			[
				'Clarify gaps before saving affected test cases. If an answer changes the PRD, update the source and import a new analysis.',
				'Klarifikasi hal yang belum jelas sebelum menyimpan test case terkait. Jika jawaban mengubah PRD, perbarui sumber dan impor analisis baru.'
			]
		)
	],
	'generate:cases': [
		step(
			'prd-case-import',
			['Import test case drafts', 'Impor draf test case'],
			[
				'Copy the test case prompt to ChatGPT, then paste its response here and import it.',
				'Salin prompt test case ke ChatGPT, lalu tempel kembali responsnya di sini dan impor.'
			],
			'prd-cases-overview'
		),
		step(
			'prd-case-results',
			['Review before saving', 'Tinjau sebelum menyimpan'],
			[
				'Check steps, expected results, and source evidence. Select the cases you want in Test Cases, then save them.',
				'Periksa langkah, expected result, dan bukti sumber. Pilih test case yang ingin dimasukkan ke Test Cases, lalu simpan.'
			],
			'prd-cases-overview'
		)
	],
	'generate:coverage': [
		step(
			'prd-coverage-matrix',
			['Find coverage gaps', 'Cari celah di Coverage'],
			[
				'Review which requirements have saved test cases. Use Uncovered only to focus on the gaps.',
				'Tinjau requirement yang sudah punya test case tersimpan. Gunakan filter Uncovered only untuk melihat yang masih kosong.'
			],
			'prd-coverage-heading'
		),
		step(
			'prd-coverage-run',
			['Prepare a run from saved cases', 'Siapkan run dari test case tersimpan'],
			[
				'Select the saved cases to execute. New run opens the picker with your selection ready to review.',
				'Pilih test case tersimpan yang akan dijalankan. Run baru membuka pemilih dengan pilihanmu untuk ditinjau.'
			],
			'prd-coverage-heading'
		)
	]
} satisfies Record<string, readonly TourStep[]>;

export type QaTour = keyof typeof qaTourSteps;
