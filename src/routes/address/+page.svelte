<script lang="ts">
	import ToolHelpLink from '#lib/tools/learn/ToolHelpLink.svelte';
	import { uiText } from '#lib/state/language.ts';
	import GenerateTab from '#lib/tools/address/GenerateTab.svelte';
	import ValidateTab from '#lib/tools/address/ValidateTab.svelte';
	import Tabs from '#lib/ui/Tabs.svelte';

	const TABS = $derived([
		{ id: 'generate', label: 'Generate' },
		{ id: 'validate', label: $uiText('Validate', 'Validasi') }
	] as const);

	let tab = $state<(typeof TABS)[number]['id']>('generate');
</script>

<svelte:head>
	<title>{$uiText('Address generator · QAnchor', 'Generator alamat · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Address generator', 'Generator alamat')}</h1>
	<p>
		{$uiText(
			'Valid and deliberately invalid addresses for testing address fields. No private key is shown or stored.',
			'Alamat valid dan alamat yang sengaja dibuat tidak valid untuk menguji kolom alamat. QAnchor tidak menampilkan atau menyimpan private key.'
		)}
	</p>
	<ToolHelpLink tool="/address" />
</header>

<Tabs label="Mode" tabs={TABS} bind:value={tab}>
	{#snippet panel(id)}
		<!-- Both stay mounted, so switching tabs keeps the generated rows and the pasted address. -->
		<div hidden={id !== 'generate'}><GenerateTab /></div>
		<div hidden={id !== 'validate'}><ValidateTab /></div>
	{/snippet}
</Tabs>

<style>
	.page-header {
		margin-bottom: var(--space-6);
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
