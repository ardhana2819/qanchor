type Copy = readonly [english: string, indonesian: string];

interface ToolGuide {
	goal: Copy;
	input: Copy;
	check: Copy;
	next: Copy;
	nextLabel: Copy;
	nextRoute: '/cases/new' | '/units' | '/calldata' | '/tx' | '/checklists/[slug]';
	checklist?: 'network-mismatch';
}

export const toolGuides = {
	'/address': {
		goal: ['Test an address field', 'Uji kolom alamat'],
		input: [
			'In Generate, select EVM and generate a valid address and a wrong-length variant. Paste each into the address field you are testing.',
			'Di Generate, pilih EVM lalu buat alamat valid dan variasi dengan panjang yang salah. Tempel keduanya ke kolom alamat yang sedang diuji.'
		],
		check: [
			'Check that the form rejects the wrong length and accepts the valid format when other requirements are met. An EVM address format can match multiple networks. Check the selected network separately.',
			'Pastikan form me-Reject alamat dengan panjang yang salah dan menerima format valid saat syarat lain terpenuhi. Format alamat EVM bisa cocok di beberapa jaringan. Periksa jaringan yang dipilih secara terpisah.'
		],
		next: [
			'Add scenarios for choosing the wrong network.',
			'Tambahkan skenario ketika pengguna memilih jaringan yang salah.'
		],
		nextLabel: ['Network mismatch checklist', 'Checklist jaringan tidak cocok'],
		nextRoute: '/checklists/[slug]',
		checklist: 'network-mismatch'
	},
	'/amounts': {
		goal: ['Test a withdrawal amount limit', 'Uji batas nominal penarikan'],
		input: [
			'For a test token with 6 decimals and a maximum of 50, enter 6 for decimals and 50 for maximum, then generate inputs.',
			'Untuk token uji dengan 6 desimal dan maksimum 50, isi desimal dengan 6 dan maksimum dengan 50, lalu buat input uji.'
		],
		check: [
			'Try 49.999999, 50, and 50.000001 in the app under test. If the maximum is inclusive, 50 should pass when the other conditions are met.',
			'Coba 49.999999, 50, dan 50.000001 di aplikasi yang diuji. Jika batas maksimum inklusif, 50 harus diterima saat syarat lain terpenuhi.'
		],
		next: [
			'Save the boundary checks you want to repeat.',
			'Simpan pengujian batas yang ingin kamu ulang.'
		],
		nextLabel: ['Create a test case', 'Buat test case'],
		nextRoute: '/cases/new'
	},
	'/units': {
		goal: [
			'Compare a displayed amount with raw units',
			'Cocokkan nominal di UI dengan satuan mentah'
		],
		input: [
			'Choose Custom token, set 6 decimals, and enter 50 in the token amount field.',
			'Pilih Custom token, isi 6 desimal, lalu masukkan 50 di kolom token.'
		],
		check: [
			'The smallest-unit value should be 50000000. Compare the exact integer against the value used by the app or the token transfer.',
			'Nilai dalam satuan terkecil seharusnya 50000000. Cocokkan angka utuhnya dengan nilai yang dipakai aplikasi atau transfer token.'
		],
		next: [
			'If you have EVM token transfer calldata, decode it to see the raw amount.',
			'Kalau kamu punya calldata transfer token EVM, decode untuk melihat nominal mentahnya.'
		],
		nextLabel: ['Calldata decoder', 'Decoder calldata'],
		nextRoute: '/calldata'
	},
	'/tx': {
		goal: ['Check whether a transaction went through', 'Periksa apakah transaksi berhasil'],
		input: [
			'Choose the chain and network used by the app under test, then paste a public transaction hash. For practice, use a hash from a testnet transaction.',
			'Pilih chain dan jaringan yang dipakai aplikasi yang diuji, lalu tempel hash transaksi publik. Untuk latihan, pakai hash transaksi testnet.'
		],
		check: [
			'Compare the status, sender, recipient, and fee with the app. For token transfers, check the token transfer details separately. A connection error means the lookup could not finish.',
			'Bandingkan status, pengirim, penerima, dan biaya dengan aplikasi. Untuk transfer token, periksa detail transfer token secara terpisah. Error koneksi berarti pencarian belum berhasil diselesaikan.'
		],
		next: [
			'For an EVM result with input data, use Decode input to open the decoder with that data filled in.',
			'Kalau hasil transaksi EVM memuat data input, klik Decode input untuk membuka decoder dengan data yang sudah terisi.'
		],
		nextLabel: ['Calldata decoder', 'Decoder calldata'],
		nextRoute: '/calldata'
	},
	'/calldata': {
		goal: ['Inspect an EVM call', 'Periksa argumen transaksi EVM'],
		input: [
			'Paste the sample calldata below and select Decode. The decoder recognizes the built-in transfer(address,uint256) function.',
			'Tempel contoh calldata di bawah dan pilih Decode. Decoder mengenali fungsi bawaan transfer(address,uint256).'
		],
		check: [
			'The recipient should be 0x1111111111111111111111111111111111111111 and the raw amount should be 50000000. Compare both with the test case.',
			'Penerima seharusnya 0x1111111111111111111111111111111111111111 dan nominal mentahnya 50000000. Cocokkan keduanya dengan test case.'
		],
		next: [
			'Use the token’s decimals to convert the raw amount. In this example, 6 decimals gives 50 tokens.',
			'Pakai jumlah desimal token untuk mengonversi nominal mentah. Dalam contoh ini, 6 desimal menghasilkan 50 token.'
		],
		nextLabel: ['Unit converter', 'Konversi satuan'],
		nextRoute: '/units'
	},
	'/wallets': {
		goal: ['Keep testnet addresses ready for reuse', 'Siapkan alamat testnet untuk dipakai ulang'],
		input: [
			'Add a public address from a testnet wallet you already control. Select its network and give it a recognizable label such as QA recipient.',
			'Tambahkan alamat publik dari wallet testnet yang sudah kamu kontrol. Pilih jaringannya dan beri label yang mudah diingat, misalnya Penerima QA.'
		],
		check: [
			'Check the saved address and network before using them in a test. If you refresh the balance, read its timestamp and compare the value against that network.',
			'Periksa alamat dan jaringan yang tersimpan sebelum memakainya. Jika kamu memperbarui saldo, lihat waktu pengecekan dan bandingkan nilainya dengan jaringan tersebut.'
		],
		next: [
			'After you submit a testnet transaction in the app under test, look it up with its transaction hash.',
			'Setelah mengirim transaksi testnet dari aplikasi yang diuji, cari hasilnya dengan hash transaksi.'
		],
		nextLabel: ['Tx lookup', 'Pencarian transaksi'],
		nextRoute: '/tx'
	}
} satisfies Record<string, ToolGuide>;

export type GuidedTool = keyof typeof toolGuides;

export const transferExample =
	'0xa9059cbb' +
	'0000000000000000000000001111111111111111111111111111111111111111' +
	'0000000000000000000000000000000000000000000000000000000002faf080';
