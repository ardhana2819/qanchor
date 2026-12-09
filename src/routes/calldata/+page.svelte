<script lang="ts">
	import ToolHelpLink from '#lib/tools/learn/ToolHelpLink.svelte';
	import { uiText } from '#lib/state/language.ts';
	import CalldataDecoder from '#lib/tools/calldata/CalldataDecoder.svelte';
</script>

<svelte:head>
	<title>{$uiText('Calldata decoder · QAnchor', 'Decoder calldata · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Calldata decoder', 'Decoder calldata')}</h1>
	<p>
		{$uiText(
			'Decode the input data of an EVM transaction into its function and arguments. Decoding runs in this browser; nothing is sent anywhere.',
			'Decode data input transaksi EVM untuk melihat fungsi dan argumennya. Prosesnya berlangsung di browser ini tanpa mengirim data.'
		)}
	</p>
	<ToolHelpLink tool="/calldata" />
</header>

<CalldataDecoder />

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
