import type { ToolEntry } from './tools.ts';

export const indonesianToolCopy = {
	'/address': [
		'Generator alamat',
		'Alamat valid dan yang sengaja dibuat tidak valid untuk EVM, Bitcoin, Solana, dan Tron, lengkap dengan alasan ketidakvalidannya.'
	],
	'/amounts': [
		'Nominal edge case',
		'Uji batas dan format nominal, termasuk desimal token, dust, biaya terhadap saldo, pemisah angka, dan batas input.'
	],
	'/units': [
		'Konversi satuan',
		'Konversi presisi antara wei, gwei, dan ether, sats dan BTC, lamports dan SOL, sun dan TRX, serta token dengan jumlah desimal pilihanmu.'
	],
	'/tx': [
		'Pencarian transaksi',
		'Periksa status, blok, pengirim, penerima, nominal, dan biaya transaksi EVM, Solana, Tron, atau Bitcoin langsung dari jaringan.'
	],
	'/calldata': [
		'Decoder calldata',
		'Lihat fungsi dan argumen calldata EVM dari signature, ABI JSON, atau fungsi token bawaan. Proses berlangsung di browser.'
	],
	'/wallets': [
		'Wallet testnet',
		'Beri label dan simpan alamat testnet di browser ini. Entri Bitcoin harus memakai alamat testnet. Private key tidak disimpan.'
	],
	'/dummy-data': [
		'Dummy data',
		'Buat nama, NIK, NPWP, nomor telepon, alamat, dan rekening fiktif dari seed, dengan preset serta ekspor CSV, JSON, atau SQL.'
	],
	'/checklists': [
		'Checklist',
		'Checklist pengujian untuk deposit, penarikan, swap, staking, jaringan tidak cocok, memo dan tag, serta saham. Bisa disalin sebagai Markdown.'
	],
	'/cases': [
		'Test Cases',
		'Test case yang bisa digunakan ulang, lengkap dengan langkah, expected result, tag, dan prioritas. Data tersimpan di browser dan dapat difilter berdasarkan tag.'
	],
	'/generate': [
		'Generate dari PRD',
		'Tinjau requirement, siapkan prompt ChatGPT, dan simpan test case yang terhubung ke sumber.'
	],
	'/runs': [
		'Test Runs',
		'Jalankan test case untuk rilis. Catat Pass, Fail, atau Blocked per case beserta actual result, issue terkait, dan ringkasan Markdown.'
	],
	'/sessions': [
		'Sesi',
		'Exploratory testing dengan timebox dan charter. Catat bug, pertanyaan, ide, dan catatan selama sesi.'
	],
	'/releases': [
		'Rilis',
		'Rekap run dan sesi per rilis, termasuk pass rate dari hasil terbaru per case, kegagalan terbuka, serta ringkasan Markdown.'
	],
	'/guide': [
		'Panduan QAnchor',
		'Mulai dari demo atau pilih tool Blockchain sesuai tujuan pengujian.'
	],
	'/blockchain-qa': [
		'Dasar Blockchain & QA',
		'Kenali alur penarikan dan latihan membuat bug report untuk pengujian blockchain.'
	]
} satisfies Partial<Record<ToolEntry['route'], readonly [string, string]>>;

export function localizedTools(entries: readonly ToolEntry[]): ToolEntry[] {
	return entries.map((entry) => {
		const copy = Object.hasOwn(indonesianToolCopy, entry.route)
			? indonesianToolCopy[entry.route as keyof typeof indonesianToolCopy]
			: undefined;
		return copy ? { ...entry, name: copy[0], description: copy[1] } : entry;
	});
}
