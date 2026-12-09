<script lang="ts">
	import ToolHelpLink from '#lib/tools/learn/ToolHelpLink.svelte';
	import { uiText } from '#lib/state/language.ts';
	import UnitConverter from '#lib/tools/units/UnitConverter.svelte';
</script>

<svelte:head>
	<title>{$uiText('Unit converter · QAnchor', 'Konversi satuan · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Unit converter', 'Konversi satuan')}</h1>
	<p>
		{$uiText(
			'Exact conversion between chain units. Type in any field and the others update.',
			'Konversi presisi antar satuan chain. Isi satu kolom dan kolom lain otomatis terisi.'
		)}
	</p>
	<ToolHelpLink tool="/units" />
</header>

<UnitConverter />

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
