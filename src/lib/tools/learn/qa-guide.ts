export const qaGuide = [
	{
		route: '/cases',
		title: ['Test cases', 'Test Cases'],
		description: [
			'Write repeatable steps and expected results. Use tags and priority to find related cases, then use New run with these to review the matching cases for a run.',
			'Tulis langkah yang bisa diulang dan expected result. Pakai tag dan prioritas untuk mencari test case terkait, lalu pilih Buat run dari hasil ini untuk meninjau test case yang cocok.'
		],
		next: ['/runs', 'Open Test Runs', 'Buka Test Runs']
	},
	{
		route: '/generate',
		title: ['Generate from PRD', 'Generate dari PRD'],
		description: [
			'Paste or open a PRD, copy the analysis prompt to ChatGPT, and import its response. Review requirements and questions, repeat the handoff for test cases, then save the cases you have reviewed. Use Coverage to find missing cases and prepare a run.',
			'Tempel atau buka PRD, salin prompt analisis ke ChatGPT, lalu impor responsnya. Tinjau requirement dan pertanyaan, ulangi proses untuk test case, lalu simpan yang sudah ditinjau. Pakai Coverage untuk mencari test case yang belum ada dan menyiapkan run.'
		],
		next: ['/demo', 'Practice with the demo', 'Latihan dengan demo']
	},
	{
		route: '/runs',
		title: ['Test Runs', 'Test Runs'],
		description: [
			'Choose saved cases and record Pass, Fail, or Blocked as you test. For a failure, save the actual result and use Create bug report to prepare a draft. Include a release label to make the results available in Releases.',
			'Pilih test case tersimpan dan catat Pass, Fail, atau Blocked saat menguji. Untuk Fail, simpan hasil aktual lalu pilih Buat bug report untuk menyiapkan draf. Isi nama rilis agar hasilnya muncul di Releases.'
		],
		next: ['/releases', 'Review release results', 'Tinjau hasil rilis']
	},
	{
		route: '/sessions',
		title: ['Sessions', 'Sesi'],
		description: [
			'Set a charter and a timebox for exploratory testing. Record bugs, questions, ideas, and notes. When the session ends, copy its summary or open a Bug finding to draft a bug report.',
			'Tentukan charter dan timebox untuk exploratory testing. Catat bug, pertanyaan, ide, dan catatan. Setelah sesi berakhir, salin ringkasan atau buka temuan Bug untuk membuat draf bug report.'
		],
		next: ['/releases', 'Review release results', 'Tinjau hasil rilis']
	},
	{
		route: '/releases',
		title: ['Releases', 'Rilis'],
		description: [
			'Releases group runs and sessions by their release label. Review the pass rate, the latest result per case, and open failures or blockers. Copy the Markdown summary for the release ticket.',
			'Releases mengelompokkan run dan sesi berdasarkan nama rilisnya. Tinjau tingkat kelulusan, hasil terbaru tiap test case, serta kegagalan atau hambatan yang masih terbuka. Salin ringkasan Markdown untuk tiket rilis.'
		],
		next: ['/runs', 'Run checks again', 'Jalankan pengujian lagi']
	}
] as const;
