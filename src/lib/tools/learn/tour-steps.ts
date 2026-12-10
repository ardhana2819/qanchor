import type { GuidedTool } from './tool-guides.ts';

export interface TourStep {
	selector: string;
	fallbackSelector?: string;
	title: readonly [string, string];
	body: readonly [string, string];
	previewHeight?: number;
}

export const tourSteps: Record<GuidedTool, readonly TourStep[]> = {
	'/amounts': [
		{
			selector: '[data-amount-tour="decimals"]',
			title: ['Choose the token decimals', 'Pilih desimal token'],
			body: [
				'Use a preset to fill this in, or enter the decimals for the token on the network you are testing. A token with 6 decimals has a smallest unit of 0.000001.',
				'Pakai preset untuk mengisi otomatis, atau isi jumlah desimal token di jaringan yang kamu uji. Jika token punya 6 desimal, satu unit terkecilnya adalah 0.000001.'
			]
		},
		{
			selector: '[data-amount-tour="limits"]',
			title: ['Add the amount limits', 'Isi batas nominal'],
			body: [
				'Enter the minimum or maximum from your requirement. With 6 decimals and a maximum of 50, try 49.999999, 50, and 50.000001.',
				'Isi batas minimum atau maksimum dari requirement. Dengan 6 desimal dan maksimum 50, coba 49.999999, 50, dan 50.000001.'
			]
		},
		{
			selector: '[data-amount-tour="generate"]',
			title: ['Generate the test inputs', 'Buat input pengujian'],
			body: [
				'After the tour, enter valid decimals to enable Generate. QAnchor will produce inputs for amount boundaries and formats.',
				'Setelah tur, isi desimal yang valid untuk mengaktifkan Buat. QAnchor akan menyiapkan input untuk menguji batas nominal dan format angka.'
			]
		},
		{
			selector: '[data-amount-tour="results"]',
			previewHeight: 224,
			title: ['Review the results', 'Tinjau hasilnya'],
			body: [
				'The table appears here after you generate. Read each input and its purpose, then copy it into the app you are testing. Use your requirement to decide what should happen.',
				'Tabel muncul di sini setelah kamu klik Buat. Baca tiap input dan tujuannya, lalu salin ke aplikasi yang sedang diuji. Gunakan requirement untuk menentukan expected result.'
			]
		}
	],

	'/address': [
		{
			selector: '[role="tablist"]',
			title: ['Choose Generate or Validate', 'Pilih Generate atau Validasi'],
			body: [
				'Use Generate to create address inputs for tests. Switch to Validate when you already have an address and want to check its format.',
				'Pakai Generate untuk menyiapkan input alamat untuk pengujian. Pilih Validasi kalau kamu sudah punya alamat dan ingin memeriksa formatnya.'
			]
		},
		{
			selector: '[data-tour~="address-inputs"]',
			title: ['Set up an address check', 'Siapkan pengujian alamat'],
			body: [
				'In Generate, pick the chain, then choose the count or invalid variants you need. In Validate, paste a single public address.',
				'Di Generate, pilih jaringan lalu tentukan jumlah atau varian tidak valid yang dibutuhkan. Di Validasi, tempel satu alamat publik.'
			],
			previewHeight: 120
		},
		{
			selector: '[data-tour~="address-results"]',
			title: ['Read the result', 'Baca hasilnya'],
			body: [
				'Generate provides examples and the reason a variant is invalid or risky. Validate reports matching formats and any issues. An address format can match more than one network.',
				'Generate memberi contoh dan alasan sebuah varian tidak valid atau berisiko. Validasi menunjukkan format yang cocok dan masalah yang ditemukan. Satu format alamat bisa cocok dengan lebih dari satu jaringan.'
			],
			previewHeight: 142
		}
	],
	'/units': [
		{
			selector: '[data-tour="units-family"]',
			title: ['Choose a unit family', 'Pilih kelompok satuan'],
			body: [
				'Pick the chain you are testing or choose Custom token. For a custom token, use the decimals for that asset on the selected network.',
				'Pilih jaringan yang kamu uji, atau gunakan Custom token. Untuk token kustom, gunakan jumlah desimal aset di jaringan yang dipilih.'
			]
		},
		{
			selector: '[data-tour="units-values"]',
			title: ['Convert in either direction', 'Konversi dari satuan mana saja'],
			body: [
				'Enter a value in any unit. The other fields update automatically. For Ethereum, 1 ether equals 1000000000000000000 wei.',
				'Isi nominal di salah satu satuan. Kolom lain akan otomatis terisi. Pada Ethereum, 1 ether sama dengan 1000000000000000000 wei.'
			],
			previewHeight: 170
		},
		{
			selector: '[data-tour="units-format"]',
			title: ['Keep the value exact', 'Jaga nilai tetap presisi'],
			body: [
				'Use a dot as the decimal separator. Use the copy control beside a converted value when you need to compare it with the raw amount in a test.',
				'Gunakan titik sebagai pemisah desimal. Pakai tombol salin di samping hasil konversi saat ingin membandingkannya dengan nominal mentah dalam pengujian.'
			]
		}
	],
	'/tx': [
		{
			selector: '[data-tour="tx-network"]',
			title: ['Select the transaction network', 'Pilih jaringan transaksi'],
			body: [
				'Use the chain and network from the app under test. For example, choose Ethereum Sepolia for a transaction sent on that testnet.',
				'Pilih chain dan jaringan yang dipakai aplikasi yang diuji. Misalnya, pilih Ethereum Sepolia untuk transaksi yang dikirim di testnet tersebut.'
			]
		},
		{
			selector: '[data-tour="tx-hash"]',
			title: ['Paste a public transaction hash', 'Tempel hash transaksi publik'],
			body: [
				'Copy the transaction hash or signature from the app under test. The selected network determines the format QAnchor expects.',
				'Salin hash atau signature transaksi dari aplikasi yang diuji. Jaringan yang dipilih menentukan format yang diterima QAnchor.'
			]
		},
		{
			selector: '[data-tour="tx-lookup"]',
			title: ['Run the lookup', 'Jalankan pencarian'],
			body: [
				'After the tour, choose Look up to query the selected network. If the endpoint fails, check the error and retry when it is available.',
				'Setelah tur, pilih Cari transaksi untuk menghubungi jaringan yang dipilih. Jika endpoint bermasalah, baca pesan error dan coba lagi saat tersedia.'
			]
		},
		{
			selector: '[data-tour="tx-result"]',
			title: ['Compare the transaction details', 'Bandingkan detail transaksi'],
			body: [
				'Compare the network status and details with the app under test. For an EVM transaction with calldata, Decode input opens the decoder with that data filled in.',
				'Bandingkan status dan detail jaringan dengan aplikasi yang diuji. Untuk transaksi EVM dengan calldata, Decode input membuka decoder dengan data yang sudah terisi.'
			],
			previewHeight: 208
		}
	],
	'/calldata': [
		{
			selector: '[data-tour="calldata-input"]',
			title: ['Paste EVM calldata', 'Tempel calldata EVM'],
			body: [
				'Use the input data from an EVM transaction. The same data can be carried here using Decode input from Tx lookup.',
				'Gunakan data input dari transaksi EVM. Kamu juga bisa membawanya langsung ke sini lewat Decode input di Pencarian transaksi.'
			],
			previewHeight: 125
		},
		{
			selector: '[data-tour="calldata-abi"]',
			title: ['Add an ABI or signature if needed', 'Tambahkan ABI atau signature jika perlu'],
			body: [
				'Leave this field empty for supported token functions. For other calls, paste the contract ABI or a function signature.',
				'Kosongkan kolom ini untuk fungsi token yang didukung. Untuk pemanggilan fungsi lain, tempel ABI kontrak atau signature fungsinya.'
			],
			previewHeight: 125
		},
		{
			selector: '[data-tour="calldata-decode"]',
			title: ['Decode the input', 'Decode input transaksi'],
			body: [
				'After the tour, choose Decode. The decoder processes the data in your browser and shows errors for invalid input.',
				'Setelah tur, pilih Decode. Decoder memproses data di browser ini dan menampilkan error jika inputnya tidak valid.'
			]
		},
		{
			selector: '[data-tour="calldata-result"]',
			title: ['Check the function and arguments', 'Periksa fungsi dan argumen'],
			body: [
				'Compare the function and arguments with your test case. For an ERC-20 transfer, use the token decimals to convert the raw amount.',
				'Cocokkan fungsi dan argumennya dengan test case. Untuk transfer ERC-20, gunakan desimal token saat mengonversi nominal mentah.'
			],
			previewHeight: 208
		}
	],
	'/wallets': [
		{
			selector: '[data-tour="wallets-add"]',
			title: ['Add a public testnet address', 'Tambahkan alamat publik testnet'],
			body: [
				'After the tour, choose Add wallet. Pick the testnet and paste the public address, then add a label that makes it easy to identify later.',
				'Setelah tur, pilih Tambah wallet. Pilih testnet, tempel alamat publik, lalu beri label supaya mudah ditemukan lagi.'
			]
		},
		{
			selector: '[data-tour="wallets-list"]',
			title: ['Reuse addresses during testing', 'Pakai ulang alamat saat menguji'],
			body: [
				'Your saved wallets appear here. Check the network before copying an address. Use Refresh to check the balance when needed.',
				'Wallet yang disimpan muncul di sini. Periksa jaringan sebelum menyalin alamat. Pakai Perbarui untuk mengecek saldo saat dibutuhkan.'
			],
			previewHeight: 134
		}
	]
};
