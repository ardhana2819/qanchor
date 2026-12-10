<script lang="ts">
	import ToolHelp from '#lib/tools/learn/ToolHelp.svelte';
	import { uiText } from '#lib/state/language.ts';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import PrdCoverage from '#lib/tools/generate/PrdCoverage.svelte';
	import PrdWorkspace from '#lib/tools/generate/PrdWorkspace.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';

	let mounted = $state(false);
	const analysisId = $derived(mounted ? page.url.searchParams.get('analysis') : null);
	onMount(() => {
		mounted = true;
	});
</script>

<svelte:head>
	<title>{$uiText('Generate from PRD · QAnchor', 'Generate dari PRD · QAnchor')}</title>
</svelte:head>

<header>
	<div>
		<h1>{$uiText('Generate from PRD', 'Generate dari PRD')}</h1>
		<p>
			{$uiText(
				'Review a PRD, use ChatGPT prompts, and save source-linked test cases.',
				'Tinjau PRD, gunakan prompt ChatGPT, lalu simpan test case yang terhubung ke sumbernya.'
			)}
		</p>
	</div>
	<Button href={resolve('/demo')} target="_blank" rel="noopener">
		{$uiText('Try demo', 'Coba demo')}
		<Icon name="external" size={14} />
		<span class="visually-hidden">{$uiText('(opens in a new tab)', '(dibuka di tab baru)')}</span>
	</Button>
</header>

{#if analysisId}
	<ToolHelp qa="generate:coverage" />
	<div class="saved" data-qa-tour="prd-coverage-heading">
		<h2>Coverage</h2>
		<Button href={resolve('/generate')}>{$uiText('New PRD draft', 'Draf PRD baru')}</Button>
	</div>
	{#key analysisId}<PrdCoverage {analysisId} />{/key}
{:else}
	<PrdWorkspace autoGuide={mounted} />
{/if}

<style>
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-3);
		margin-bottom: var(--space-6);
	}
	h1 {
		margin: 0;
		font-size: var(--text-xl);
		line-height: var(--leading-xl);
		font-weight: 600;
	}
	p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}
	.saved {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		margin-block-end: var(--space-4);
	}
	h2 {
		margin: 0;
		font-size: var(--text-lg);
	}
</style>
