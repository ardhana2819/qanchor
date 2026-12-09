<script lang="ts">
	import ToolHelpLink from '#lib/tools/learn/ToolHelpLink.svelte';
	import { uiText } from '#lib/state/language.ts';
	import TxLookup from '#lib/tools/tx/TxLookup.svelte';
</script>

<svelte:head>
	<title>{$uiText('Tx lookup · QAnchor', 'Pencarian transaksi · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Tx lookup', 'Pencarian transaksi')}</h1>
	<p>
		{$uiText(
			"Look up a transaction on its network. The request goes from this browser straight to the network's endpoint, which you can change in Settings.",
			'Cari transaksi di jaringannya. Permintaan dikirim langsung dari browser ini ke endpoint jaringan, yang bisa kamu ubah di Pengaturan.'
		)}
	</p>
	<ToolHelpLink tool="/tx" />
</header>

<TxLookup />

<style>
	.page-header {
		margin-bottom: var(--space-8);
	}

	h1 {
		margin: 0;
		font-size: var(--text-xl);
		font-weight: 600;
		line-height: var(--leading-xl);
	}

	.page-header p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}
</style>
