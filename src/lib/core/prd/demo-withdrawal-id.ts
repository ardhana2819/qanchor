const requirements = [
	{
		statement:
			'Buat satu penarikan berstatus Pending di jaringan yang dipilih setelah semua validasi lolos.',
		quote:
			'Di Ethereum atau Polygon, konfirmasi dengan penerima valid, saldo yang cukup untuk nominal dan biaya, serta nominal yang memenuhi batas akan membuat satu penarikan Pending di jaringan yang dipilih.'
	},
	{
		statement: 'Reject penarikan yang diajukan pada jaringan yang tidak didukung.',
		quote:
			'Jika penarikan diajukan pada jaringan yang tidak didukung, tampilkan “Jaringan tidak didukung” dan jangan buat penarikan.'
	},
	{
		statement: 'Terima nominal tepat 50 USDT dan reject nominal di atas 50 USDT.',
		quote:
			'Nominal maksimum penarikan adalah 50 USDT dan nilai tepat pada batas itu diterima. Jika nominal melebihi 50 USDT, tampilkan “Nominal melebihi batas maksimum” dan jangan buat penarikan.'
	},
	{
		statement: 'Reject nominal di bawah batas minimum begitu nilainya ditentukan.',
		quote:
			'Reject penarikan di bawah batas minimum produk dan jangan buat penarikan. Nilai batas minimum belum ditentukan.'
	}
];

function evidence(requirementNumber: number) {
	return {
		requirementId: `R-0${requirementNumber}`,
		quote: requirements[requirementNumber - 1].quote
	};
}

const funded =
	'Wallet simulasi memiliki penerima valid dan saldo yang cukup untuk nominal dan biaya. Nominal uji memenuhi batas minimum.';
const sampleFailure = {
	caseTitle: 'Terima penarikan tepat pada batas 50 USDT',
	actual:
		'Wallet menampilkan “Nominal melebihi batas maksimum” untuk penarikan tepat 50 USDT dan tidak membuat penarikan.',
	environment: 'Wallet simulasi · Data demo'
};

export const indonesianWithdrawal = {
	source: `# Penarikan USDT di beberapa jaringan\n\nWallet fiktif ini menggunakan saldo dan penerima simulasi.\n\n${requirements.map(({ quote }, index) => `${index + 1}. ${quote}`).join('\n')}\n`,
	requirements,
	question: 'Berapa batas minimum penarikan di setiap jaringan yang didukung?',
	sampleFailure,
	cases: [
		{
			title: 'Konfirmasi penarikan valid di Polygon',
			kind: 'positive',
			status: 'ready',
			preconditions: funded,
			steps: ['Pilih Polygon.', 'Masukkan 25 USDT dan konfirmasi penarikan.'],
			expected: 'Tepat satu penarikan muncul dengan status Pending di Polygon.',
			sources: [evidence(1), evidence(3)]
		},
		{
			title: 'Reject penarikan pada jaringan yang tidak didukung',
			kind: 'negative',
			status: 'ready',
			preconditions: `${funded} Simulator memungkinkan pengajuan di jaringan yang tidak didukung.`,
			steps: ['Ajukan penarikan 25 USDT dengan Solana sebagai jaringan.'],
			expected: 'Wallet menampilkan “Jaringan tidak didukung” dan tidak membuat penarikan.',
			sources: [evidence(2)]
		},
		{
			title: sampleFailure.caseTitle,
			kind: 'boundary',
			status: 'ready',
			preconditions: funded,
			steps: ['Pilih Ethereum.', 'Masukkan tepat 50 USDT dan konfirmasi penarikan.'],
			expected: 'Tepat satu penarikan muncul dengan status Pending di Ethereum.',
			sources: [evidence(1), evidence(3)]
		},
		{
			title: 'Reject penarikan di atas batas 50 USDT',
			kind: 'boundary',
			status: 'ready',
			preconditions: funded,
			steps: ['Pilih Ethereum.', 'Ajukan penarikan sebesar 50.01 USDT.'],
			expected: 'Wallet menampilkan “Nominal melebihi batas maksimum” dan tidak membuat penarikan.',
			sources: [evidence(3)]
		},
		{
			title: 'Periksa batas minimum penarikan',
			kind: 'boundary',
			status: 'needs-clarification',
			preconditions: 'Simulasi menyediakan penerima valid dan saldo yang cukup.',
			steps: [
				'Konfirmasi nilai minimum dan aturan batasnya kepada PM sebelum memilih nominal uji.'
			],
			expected: null,
			sources: [evidence(4)]
		}
	]
};
