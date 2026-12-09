<script lang="ts">
	import { resolve } from '$app/paths';
	import { uiText } from '#lib/state/language.ts';
	import GuideArticle from '#lib/tools/learn/GuideArticle.svelte';
	import Button from '#lib/ui/Button.svelte';

	const title = $derived($uiText('Blockchain QA', 'Dasar Blockchain & QA'));
</script>

<GuideArticle
	{title}
	intro={$uiText(
		'Follow a USDT withdrawal from the form to the blockchain, then practice reporting a bug.',
		'Ikuti proses penarikan USDT dari form sampai tercatat di blockchain, lalu latihan membuat bug report.'
	)}
>
	<section aria-labelledby="blockchain-basics">
		<h2 id="blockchain-basics">{$uiText('What is a blockchain?', 'Apa itu blockchain?')}</h2>
		<p>
			{$uiText(
				'A blockchain is a shared record that computers on the same network agree on. New entries such as transfers are grouped into blocks and linked to earlier blocks. When a withdrawal is sent to the network, you can use its transaction identifier, often called a hash, to find the public record.',
				'Blockchain adalah catatan bersama yang disepakati oleh komputer dalam satu jaringan. Catatan baru seperti transfer dikelompokkan ke dalam blok yang terhubung dengan blok sebelumnya. Saat penarikan dikirim ke jaringan, kamu bisa mencari catatan publiknya lewat ID transaksi, yang sering disebut hash.'
			)}
		</p>
	</section>

	<section aria-labelledby="withdrawal-checks">
		<h2 id="withdrawal-checks">
			{$uiText('What to test in a withdrawal', 'Apa yang diuji saat penarikan')}
		</h2>
		<ol>
			<li>
				<h3>{$uiText('Choose the destination network', 'Pilih jaringan tujuan')}</h3>
				<p>
					{$uiText(
						'An address identifies a destination on a network. EVM networks can use the same address format. Try an invalid address and an unsupported network, then check that the screen shows the chosen network before submission.',
						'Alamat menunjukkan tujuan di jaringan. Beberapa jaringan EVM memakai format alamat yang sama. Coba alamat tidak valid dan jaringan yang tidak didukung, lalu pastikan layar menampilkan jaringan yang dipilih sebelum penarikan dikirim.'
					)}
				</p>
				<a href={resolve('/checklists/[slug]', { slug: 'network-mismatch' })}
					>{$uiText('Network mismatch checklist', 'Checklist jaringan tidak cocok')}</a
				>
			</li>
			<li>
				<h3>{$uiText('Check the amount and fee', 'Periksa nominal dan biaya')}</h3>
				<p>
					{$uiText(
						'Decimals tell you how small a fraction the token can represent. Use the decimals for the token on the selected network. Test the minimum and maximum amounts, one smallest unit on either side of each limit, and insufficient balance for the fee. If the fee uses a different asset, check that balance separately.',
						'Jumlah desimal menentukan pecahan terkecil yang bisa dipakai token. Gunakan desimal token di jaringan yang dipilih. Uji nominal minimum dan maksimum, satu unit terkecil di bawah serta di atas masing-masing batas, dan kondisi saldo kurang untuk biaya. Kalau biaya dibayar dengan aset berbeda, periksa saldo aset itu secara terpisah.'
					)}
				</p>
				<a href={resolve('/amounts')}>{$uiText('Amount edge cases', 'Nominal edge case')}</a>
			</li>
			<li>
				<h3>{$uiText('Follow the transaction status', 'Ikuti status transaksi')}</h3>
				<p>
					{$uiText(
						'A sent transaction can be pending before it appears in a block. The app may wait for its required confirmation threshold before marking the withdrawal complete. Compare the app status with the record on the same network, and check what the app shows while pending, after a failure, and when the lookup service cannot be reached.',
						'Transaksi yang sudah dikirim bisa berstatus pending sampai tercatat di blok. Aplikasi bisa menunggu ambang konfirmasi yang ditentukan sebelum menandai penarikan selesai. Bandingkan status aplikasi dengan catatan di jaringan yang sama, lalu cek tampilan saat pending, setelah gagal, dan saat layanan pencarian tidak bisa dihubungi.'
					)}
				</p>
				<a href={resolve('/tx')}>{$uiText('Tx lookup', 'Pencarian transaksi')}</a>
			</li>
		</ol>
		<p>
			<a href={resolve('/checklists/[slug]', { slug: 'withdraw' })}
				>{$uiText('See the full Withdrawal checklist', 'Lihat checklist Penarikan lengkap')}</a
			>
		</p>
	</section>

	<section aria-labelledby="practice-withdrawal">
		<h2 id="practice-withdrawal">
			{$uiText('Practice with a 50 USDT withdrawal', 'Latihan penarikan 50 USDT')}
		</h2>
		<p>
			{$uiText(
				'The demo requirement allows withdrawals up to and including 50 USDT. At exactly 50 USDT on Ethereum, a valid request should be accepted and show Pending. The simulation rejects it as above the maximum.',
				'Requirement demo mengizinkan penarikan sampai dengan 50 USDT. Tepat di 50 USDT pada Ethereum, permintaan yang valid seharusnya diterima dan berstatus Pending. Simulasi justru me-Reject permintaan karena dianggap melebihi batas.'
			)}
		</p>
		<ol>
			<li>
				{$uiText('Open the demo, then go to Coverage.', 'Buka demo, lalu masuk ke Coverage.')}
			</li>
			<li>
				{$uiText(
					'Select the case for exactly 50 USDT and start the demo run.',
					'Pilih test case tepat 50 USDT, lalu mulai run demo.'
				)}
			</li>
			<li>
				{$uiText(
					'Mark the case Fail and create a bug report. Check that it includes the steps, the expected Pending status, and the actual rejection.',
					'Tandai test case sebagai Fail dan buat bug report. Pastikan laporan mencatat langkah reproduksi, status Pending yang diharapkan, dan pesan Reject yang muncul.'
				)}
			</li>
		</ol>
		<Button variant="primary" href={resolve('/demo')}>{$uiText('Try demo', 'Coba demo')}</Button>
		<p>
			<a href={resolve('/guide')}>{$uiText('Browse the QAnchor guide', 'Buka Panduan QAnchor')}</a>
		</p>
	</section>
</GuideArticle>
