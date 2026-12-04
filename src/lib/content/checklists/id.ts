import type { Checklist } from './types.ts';

export const INDONESIAN_CHECKLISTS: readonly Checklist[] = [
	{
		slug: 'deposit',
		title: 'Deposit',
		summary:
			'Alur deposit crypto dari tampilan alamat hingga saldo masuk, termasuk konfirmasi dan nominal batas.',
		sections: [
			{
				heading: 'Alamat deposit',
				items: [
					'Halaman deposit hanya menampilkan alamat untuk aset dan jaringan yang dipilih.',
					'Alamat yang disalin sama persis dengan alamat yang ditampilkan, tanpa spasi di awal atau akhir.',
					'Kode QR menghasilkan alamat yang sama persis dengan yang ditampilkan.',
					'Nama jaringan dan standar token, misalnya ERC-20 atau TRC-20, tampil di samping alamat.',
					'Saat jaringan diganti, alamat ikut berubah atau halaman menjelaskan bahwa alamat dipakai bersama di beberapa jaringan.',
					'Aset yang sedang ditangguhkan untuk deposit menampilkan pemberitahuan dan menyembunyikan alamat.',
					'Jika pembuatan alamat baru didukung, deposit ke alamat lama tetap masuk ke saldo.'
				]
			},
			{
				heading: 'Deteksi dan konfirmasi',
				items: [
					'Deposit muncul sebagai Pending dalam waktu yang ditentukan setelah transaksi disiarkan.',
					'Deposit berstatus Pending menampilkan hash transaksi, nominal, jaringan, dan jumlah konfirmasi.',
					'Saldo baru bertambah setelah jumlah konfirmasi yang disyaratkan tercapai.',
					'Jumlah konfirmasi yang ditampilkan sesuai konfigurasi jaringan.',
					'Transaksi yang dibatalkan jaringan atau diganti sebelum konfirmasi tidak masuk ke saldo.',
					'Deposit melalui pemanggilan kontrak terdeteksi atau tercatat sebagai fitur yang tidak didukung.',
					'Dua deposit dalam blok yang sama masuk sebagai dua entri terpisah.'
				]
			},
			{
				heading: 'Nominal',
				items: [
					'Deposit di bawah minimum tidak masuk ke saldo, dan alasannya ditampilkan.',
					'Deposit tepat pada batas minimum masuk ke saldo.',
					'Deposit dengan jumlah desimal maksimum token, misalnya 18, masuk tanpa pembulatan.',
					'Token dengan 6 desimal seperti USDT masuk dengan skala yang benar tanpa selisih faktor 10^12.',
					'Nominal dust mengikuti kebijakan yang didokumentasikan, baik dimasukkan, ditahan, maupun diabaikan.',
					'Nominal yang masuk sama dengan nominal on-chain dikurangi biaya deposit yang didokumentasikan.'
				]
			},
			{
				heading: 'Deposit yang tidak didukung',
				items: [
					'Token yang tidak terdaftar untuk alamat itu tidak masuk ke saldo dan mengikuti proses pemulihan yang didokumentasikan.',
					'Deposit pada jaringan yang tidak didukung mengikuti proses pemulihan yang didokumentasikan.',
					'Deposit dari alamat yang terkena sanksi atau ditandai mengikuti proses penahanan kepatuhan.'
				]
			},
			{
				heading: 'Riwayat dan notifikasi',
				items: [
					'Deposit muncul di riwayat dengan status, nominal, jaringan, hash transaksi, dan waktu.',
					'Hash transaksi mengarah ke explorer jaringan yang tepat.',
					'Notifikasi dikirim satu kali saat deposit masuk ke saldo, tanpa pengiriman ulang pada setiap konfirmasi.',
					'Riwayat deposit bisa difilter menurut aset dan status.'
				]
			}
		]
	},
	{
		slug: 'withdraw',
		title: 'Penarikan',
		summary:
			'Penarikan crypto mencakup validasi alamat dan nominal, biaya, batas, keamanan, dan status.',
		sections: [
			{
				heading: 'Alamat',
				items: [
					'Alamat valid untuk jaringan yang dipilih diterima.',
					'Sistem me-reject alamat dari chain lain dan menampilkan jaringan yang seharusnya.',
					'Sistem me-reject alamat EVM dengan checksum EIP-55 yang salah.',
					'Alamat EVM yang seluruhnya memakai huruf kecil diterima.',
					'Sistem me-reject alamat testnet di mainnet dan alamat mainnet di testnet.',
					'Spasi pada awal atau akhir alamat dihapus atau input di-reject sebelum dikirim.',
					'Sistem me-reject alamat yang memuat karakter tak terlihat seperti zero-width space.',
					'Sistem me-reject alamat yang terlalu pendek atau terlalu panjang.',
					'Penarikan ke alamat deposit sendiri mengikuti aturan yang didokumentasikan, baik diblokir maupun diproses sebagai transfer internal.',
					'Entri buku alamat mengisi alamat dan jaringan sekaligus.'
				]
			},
			{
				heading: 'Nominal',
				items: [
					'Sistem me-reject nominal di bawah minimum penarikan dan menampilkan nilai minimum.',
					'Nominal yang sama dengan saldo tersedia dikurangi biaya diterima.',
					'Sistem me-reject nominal di atas saldo tersedia.',
					'Nominal dengan terlalu banyak desimal di-reject atau dipotong sesuai aturan yang didokumentasikan.',
					'Sistem me-reject nominal nol dan negatif.',
					'Koma sebagai pemisah desimal diterima atau di-reject dengan petunjuk sesuai aturan yang didokumentasikan.',
					'Sistem me-reject notasi ilmiah seperti 1e-6.',
					'Tombol Max mengisi saldo setelah dikurangi biaya.',
					'Dana yang terkunci dalam order terbuka atau staking tidak dihitung dalam saldo tersedia.'
				]
			},
			{
				heading: 'Biaya dan nominal yang diterima',
				items: [
					'Biaya jaringan ditampilkan sebelum konfirmasi dalam satuan aset dan fiat jika didukung.',
					'Nominal yang diterima sama dengan nominal input dikurangi biaya, atau biaya dibebankan terpisah sesuai keterangan.',
					'Perubahan biaya antara pratinjau dan konfirmasi ditampilkan dan perlu dikonfirmasi ulang.',
					'Sistem me-reject biaya yang lebih besar dari nominal penarikan.'
				]
			},
			{
				heading: 'Batas dan keamanan',
				items: [
					'Batas harian penarikan diterapkan dan sisa batasnya ditampilkan.',
					'Penarikan memerlukan faktor kedua seperti OTP, email, atau passkey sesuai konfigurasi.',
					'Sistem me-reject OTP yang salah atau kedaluwarsa dan tidak membuat penarikan.',
					'Entri buku alamat baru mengikuti masa tunggu yang didokumentasikan.',
					'Penarikan diblokir selama periode yang ditentukan setelah perubahan kata sandi atau 2FA.',
					'Klik dua kali pada tombol Konfirmasi hanya membuat satu penarikan.'
				]
			},
			{
				heading: 'Status dan riwayat',
				items: [
					'Penarikan melewati status yang didokumentasikan, seperti Pending, Processing, Completed, Failed, atau Cancelled.',
					'Penarikan Pending bisa dibatalkan dan seluruh saldo dikembalikan.',
					'Penarikan gagal mengembalikan saldo, termasuk biaya yang belum terpakai.',
					'Penarikan selesai menampilkan hash transaksi dengan tautan ke explorer yang tepat.',
					'Pengguna mendapat notifikasi saat penarikan selesai atau gagal.'
				]
			}
		]
	},
	{
		slug: 'swap',
		title: 'Swap',
		summary:
			'Swap dan konversi token mencakup penawaran, slippage, allowance, saldo, dan penanganan kegagalan.',
		sections: [
			{
				heading: 'Pasangan dan nominal',
				items: [
					'Hanya pasangan yang didukung yang bisa dipilih, dan pasangan lain ditandai tidak didukung.',
					'Pemilihan token yang sama pada kedua sisi diblokir.',
					'Tombol tukar membalik pasangan token dan menghitung ulang penawaran.',
					'Sistem me-reject nominal di bawah minimum pasangan dan menampilkan nilai minimum.',
					'Sistem me-reject nominal di atas saldo.',
					'Nominal dengan desimal melebihi dukungan token asal di-reject atau dipotong sesuai aturan.',
					'Max memakai seluruh saldo token dan menyisakan gas untuk koin native.'
				]
			},
			{
				heading: 'Penawaran',
				items: [
					'Penawaran menampilkan kurs, nominal yang diterima, biaya, dan dampak harga.',
					'Kurs ditampilkan dalam dua arah dan nilainya saling berkebalikan.',
					'Penawaran kedaluwarsa setelah waktu yang ditetapkan dan harus diperbarui sebelum konfirmasi.',
					'Konfirmasi penawaran kedaluwarsa diblokir atau mendapat penawaran baru agar kurs lama tidak dipakai.',
					'Dampak harga di atas ambang yang didokumentasikan memunculkan peringatan.',
					'Mengubah nominal memperbarui penawaran dan membatalkan permintaan yang masih menunggu untuk nominal lama.'
				]
			},
			{
				heading: 'Slippage',
				items: [
					'Toleransi slippage bawaan ditampilkan dan bisa diubah.',
					'Sistem me-reject slippage sebesar 0 atau di atas batas maksimum.',
					'Minimum yang diterima sama dengan nominal penawaran setelah dikurangi toleransi slippage.',
					'Swap dengan hasil di bawah minimum gagal tanpa membelanjakan token asal, kecuali gas.'
				]
			},
			{
				heading: 'Allowance untuk swap on-chain',
				items: [
					'Token dengan allowance yang kurang meminta approval sebelum swap.',
					'Nominal approval ditampilkan dan pilihan nominal tepat tersedia jika default-nya tanpa batas.',
					'Jika approval di-reject, swap tidak dimulai dan saldo tetap sama.',
					'Token yang perlu me-reset allowance ke nol terlebih dahulu, seperti USDT di Ethereum, ditangani sesuai kebutuhannya.'
				]
			},
			{
				heading: 'Eksekusi dan hasil',
				items: [
					'Swap yang berhasil mengurangi nominal aset asal dan menambah nominal yang diterima sesuai riwayat.',
					'Swap yang gagal atau di-revert mengembalikan token asal dan menampilkan alasannya.',
					'Swap yang di-reject di wallet ditampilkan dengan status Cancelled.',
					'Klik dua kali pada tombol Swap hanya mengirim satu swap.',
					'Catatan swap menampilkan kedua nominal, kurs yang dipakai, biaya, dan hash transaksi atau ID order.'
				]
			}
		]
	},
	{
		slug: 'staking',
		title: 'Staking',
		summary:
			'Produk staking dan earn mencakup pendaftaran, reward, masa penguncian dan unbonding, serta pencairan.',
		sections: [
			{
				heading: 'Detail produk',
				items: [
					'Setiap produk menampilkan aset, APR atau APY, serta jenis suku bunga tetap atau variabel.',
					'Masa penguncian, periode unbonding, dan jadwal reward ditampilkan sebelum mendaftar.',
					'Nominal stake minimum dan maksimum ditampilkan.',
					'Pendaftaran ditutup untuk produk yang habis kuota atau dijeda.'
				]
			},
			{
				heading: 'Pendaftaran',
				items: [
					'Sistem me-reject nominal di bawah minimum stake dan menampilkan nilai minimum.',
					'Sistem me-reject nominal di atas saldo tersedia atau sisa kuota produk.',
					'Nominal stake dipindahkan dari saldo tersedia ke saldo staking.',
					'Estimasi reward sebelum konfirmasi sesuai dengan suku bunga, nominal, dan periode.',
					'Syarat produk harus disetujui sebelum pendaftaran pertama.'
				]
			},
			{
				heading: 'Reward',
				items: [
					'Reward masuk sesuai jadwal dan dalam aset yang disebutkan.',
					'Reward pertama mulai dihitung pada tanggal yang didokumentasikan meski berbeda dari tanggal pendaftaran.',
					'Reward hanya dihitung atas nominal yang sedang di-stake, tanpa saldo Pending atau unbonding.',
					'Auto-compounding menambahkan reward ke nominal staking jika aktif.',
					'Riwayat reward menampilkan tanggal dan nominal setiap pembayaran.'
				]
			},
			{
				heading: 'Pencairan dan unbonding',
				items: [
					'Pencairan sebelum masa kunci berakhir diblokir atau menampilkan penalti sebelum konfirmasi.',
					'Dana yang dicairkan tidak tersedia selama periode unbonding dan ditandai Unbonding.',
					'Reward tidak bertambah selama unbonding kecuali aturan yang didokumentasikan menyatakan lain.',
					'Setelah unbonding, seluruh pokok kembali ke saldo tersedia.',
					'Pencairan sebagian membuat sisa saldo tetap di-stake dan menghasilkan reward.'
				]
			},
			{
				heading: 'Edge case',
				items: [
					'Perubahan suku bunga berlaku sejak tanggal yang didokumentasikan dan ditampilkan kepada peserta yang sudah aktif.',
					'Slashing atau penalti validator tercermin pada saldo dan dijelaskan di riwayat.',
					'Dua kali staking pada produk yang sama menampilkan satu posisi gabungan atau dua posisi sesuai aturan.'
				]
			}
		]
	},
	{
		slug: 'network-mismatch',
		title: 'Jaringan tidak cocok',
		summary:
			'Token yang sama di beberapa jaringan, termasuk pemilihan, peringatan, dan pemulihan jika jaringan salah.',
		sections: [
			{
				heading: 'Memilih jaringan',
				items: [
					'Pengguna wajib memilih jaringan secara eksplisit untuk deposit dan penarikan.',
					'Setiap opsi jaringan menampilkan nama, standar token, biaya, dan estimasi waktu tiba.',
					'Jaringan yang sedang dalam pemeliharaan ditandai tidak tersedia dan tidak bisa dipilih.',
					'Alamat yang ditampilkan pada halaman deposit merupakan alamat untuk jaringan yang dipilih.'
				]
			},
			{
				heading: 'Penarikan ke alamat yang tidak cocok',
				items: [
					'Sistem me-reject alamat Tron saat jaringan EVM dipilih.',
					'Sistem me-reject alamat EVM saat jaringan Tron dipilih.',
					'Alamat EVM diterima di setiap jaringan EVM yang tersedia dengan peringatan bahwa penerima harus mendukung jaringan itu.',
					'Sistem me-reject jenis alamat Bitcoin yang tidak didukung jaringan, misalnya Taproot jika belum didukung.',
					'Menempel alamat yang cocok dengan jaringan lain memunculkan saran untuk memilih jaringan tersebut.'
				]
			},
			{
				heading: 'Token sama dengan kontrak berbeda',
				items: [
					'USDT di Ethereum, Tron, BNB Smart Chain, dan jaringan lain ditampilkan sebagai opsi terpisah.',
					'Deposit token dari alamat kontrak di luar allowlist tidak masuk ke saldo.',
					'Jumlah desimal token mengikuti jaringan, misalnya USDT 6 di Ethereum dan 18 di BNB Smart Chain.',
					'Saldo token multijaringan ditampilkan sebagai total atau per jaringan sesuai aturan yang didokumentasikan.'
				]
			},
			{
				heading: 'Pemulihan',
				items: [
					'Deposit pada chain yang didukung tetapi jaringan yang salah mengikuti proses permintaan pemulihan yang didokumentasikan.',
					'Permintaan pemulihan menampilkan biaya dan waktu pemrosesan yang diperkirakan.',
					'Dana yang dikirim ke alamat pada jaringan yang tidak didukung tercatat tidak dapat dipulihkan, dan peringatan tampil sebelum pengiriman.'
				]
			}
		]
	},
	{
		slug: 'memo-tag',
		title: 'Memo dan tag (XRP, XLM, TON)',
		summary:
			'Jaringan dengan alamat bersama yang membutuhkan destination tag, memo, atau komentar agar saldo masuk ke akun yang tepat.',
		sections: [
			{
				heading: 'Deposit',
				items: [
					'Halaman deposit menampilkan memo atau tag di samping alamat, dengan tombol salin tersendiri.',
					'Peringatan menjelaskan bahwa deposit bisa hilang atau tertunda jika memo atau tag tidak disertakan.',
					'Memo atau tag unik untuk setiap pengguna dan tetap sama saat halaman dibuka kembali.',
					'Deposit dengan memo atau tag yang benar masuk ke saldo pengguna yang tepat.',
					'Deposit tanpa memo atau tag tidak masuk otomatis dan mengikuti alur pemulihan.',
					'Deposit dengan memo atau tag milik pengguna lain masuk ke saldo pengguna tersebut.'
				]
			},
			{
				heading: 'Destination tag XRP',
				items: [
					'Destination tag menerima bilangan bulat dari 0 sampai 4294967295.',
					'Sistem me-reject tag di atas 4294967295, tag negatif, dan tag yang mengandung huruf.',
					'Tag dengan nol di awal di-reject atau dinormalisasi dan hasil normalisasinya ditampilkan.',
					'Penarikan tanpa destination tag diblokir jika alamat tujuan mewajibkannya.'
				]
			},
			{
				heading: 'Memo Stellar (XLM)',
				items: [
					'Jenis memo, teks atau ID, bisa dilihat atau dipilih, dan jenis yang dikirim sesuai tampilan.',
					'Sistem me-reject memo teks lebih dari 28 byte dengan menghitung byte untuk teks non-ASCII.',
					'Memo ID hanya menerima bilangan bulat.',
					'Penarikan tanpa memo menampilkan peringatan atau diblokir jika alamat tujuan mewajibkannya.'
				]
			},
			{
				heading: 'Komentar TON',
				items: [
					'Komentar dikirim sebagai teks dan nilainya sama persis dengan yang ditampilkan.',
					'Spasi pada awal atau akhir komentar dihapus atau input di-reject sesuai aturan yang didokumentasikan.',
					'Penarikan ke alamat exchange tanpa komentar menampilkan peringatan.'
				]
			},
			{
				heading: 'Penarikan',
				items: [
					'Kolom memo atau tag hanya ditampilkan untuk jaringan yang menggunakannya.',
					'Kolom memo atau tag bersifat opsional hanya jika jaringan mengizinkannya dan peringatan ditampilkan.',
					'Halaman konfirmasi menampilkan alamat bersama memo atau tag.',
					'Memo atau tag tampil di samping alamat pada riwayat penarikan.'
				]
			}
		]
	},
	{
		slug: 'stocks',
		title: 'Saham',
		summary:
			'Fitur perdagangan saham mencakup jam bursa, jenis order, saham pecahan, dan aksi korporasi.',
		sections: [
			{
				heading: 'Jam bursa',
				items: [
					'Status pasar, seperti buka, tutup, pre-market, atau after-hours, mengikuti kalender bursa dalam zona waktu pengguna.',
					'Market order saat pasar tutup di-reject atau diantrekan sampai pasar buka, sesuai aturan yang didokumentasikan.',
					'Limit order saat pasar tutup diterima dan tetap Pending sampai pasar buka.',
					'Perdagangan pre-market dan after-hours tersedia hanya untuk jenis order yang didokumentasikan untuk sesi tersebut.',
					'Hari libur bursa dan jadwal penutupan lebih awal diperhitungkan.',
					'Perubahan daylight saving time menggeser jam buka dan tutup yang ditampilkan dengan benar.'
				]
			},
			{
				heading: 'Order',
				items: [
					'Sistem me-reject order beli yang melebihi daya beli sebelum dikirim.',
					'Sistem me-reject order jual yang melebihi jumlah saham yang dimiliki.',
					'Sistem me-reject harga limit di luar rentang harga yang didokumentasikan.',
					'Order Pending bisa dibatalkan, lalu dana atau saham yang ditahan dilepas.',
					'Order yang terisi sebagian menampilkan jumlah yang terisi dan sisanya.',
					'Konfirmasi order menunjukkan estimasi total termasuk biaya.'
				]
			},
			{
				heading: 'Saham pecahan',
				items: [
					'Pembelian pecahan berdasarkan nominal, misalnya 10 USD, menghasilkan jumlah pecahan yang sesuai.',
					'Pembelian pecahan berdasarkan jumlah menerima desimal hingga batas yang didokumentasikan.',
					'Sistem me-reject jumlah di bawah minimum saham pecahan.',
					'Order pecahan hanya tersedia untuk saham dan jenis order yang mendukungnya.',
					'Menjual seluruh saham termasuk pecahan membuat saldo saham menjadi nol.',
					'Saham pecahan menerima dividen secara proporsional dengan bagian yang dimiliki.'
				]
			},
			{
				heading: 'Aksi korporasi',
				items: [
					'Setelah forward split, jumlah saham dikalikan dan biaya per saham dibagi dengan rasio split.',
					'Setelah reverse split, jumlah saham dibagi dan pecahan yang muncul dipertahankan atau diganti tunai sesuai aturan.',
					'Dividen tunai masuk pada tanggal pembayaran kepada pemegang saham yang tercatat setelah dipotong pajak yang berlaku.',
					'Perubahan ticker atau nama tetap mempertahankan kepemilikan, dasar biaya, dan riwayat.',
					'Saham yang delisting menampilkan status serta opsi yang didokumentasikan seperti jual, transfer, atau tahan.',
					'Order Pending pada saham yang terkena aksi korporasi dibatalkan atau disesuaikan sesuai aturan.'
				]
			},
			{
				heading: 'Portofolio dan riwayat',
				items: [
					'Laba rugi belum terealisasi sama dengan nilai pasar dikurangi dasar biaya.',
					'Laba rugi terealisasi setelah penjualan dihitung dengan metode biaya yang didokumentasikan, misalnya FIFO atau rata-rata.',
					'Riwayat perdagangan menampilkan setiap eksekusi dengan waktu, harga, jumlah, dan biaya.'
				]
			}
		]
	}
];
