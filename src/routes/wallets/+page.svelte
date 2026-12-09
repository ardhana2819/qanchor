<script lang="ts">
	import ToolHelpLink from '#lib/tools/learn/ToolHelpLink.svelte';
	import { uiText } from '#lib/state/language.ts';
	import WalletTracker from '#lib/tools/wallets/WalletTracker.svelte';
</script>

<svelte:head>
	<title>{$uiText('Testnet wallets · QAnchor', 'Wallet testnet · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Testnet wallets', 'Wallet testnet')}</h1>
	<p>
		{$uiText(
			'Keep the testnet addresses you test with, each with a label and notes. Only public addresses are stored, in this browser; there is no field for a private key or seed phrase.',
			'Simpan alamat testnet untuk pengujian, lengkap dengan label dan catatan. Browser ini hanya menyimpan alamat publik dan tidak menyediakan kolom private key atau seed phrase.'
		)}
	</p>
	<ToolHelpLink tool="/wallets" />
</header>

<WalletTracker />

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
