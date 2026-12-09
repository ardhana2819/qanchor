<script lang="ts">
	import ToolHelpLink from '#lib/tools/learn/ToolHelpLink.svelte';
	import { uiText } from '#lib/state/language.ts';
	import AmountCases from '#lib/tools/amounts/AmountCases.svelte';
</script>

<svelte:head>
	<title>{$uiText('Amount edge cases · QAnchor', 'Nominal edge case · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Amount edge cases', 'Nominal edge case')}</h1>
	<p>
		{$uiText(
			"Boundary and format inputs for an amount field, computed exactly from the token's decimals.",
			'Input batas dan variasi format nominal, dihitung secara presisi dari jumlah desimal token.'
		)}
	</p>
	<ToolHelpLink tool="/amounts" />
</header>

<AmountCases />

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
