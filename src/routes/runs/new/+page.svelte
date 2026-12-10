<script lang="ts">
	import ToolHelp from '#lib/tools/learn/ToolHelp.svelte';
	import { uiText } from '#lib/state/language.ts';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { caseListPath } from '#lib/tools/cases/navigation.ts';
	import BackLink from '#lib/ui/BackLink.svelte';
	import NewRun from '#lib/tools/runs/NewRun.svelte';

	let mounted = $state(false);
	const fromCases = $derived(mounted ? page.url.searchParams.get('fromCases') : null);
	const backPath = $derived(fromCases === null ? '/runs' : caseListPath(fromCases));
	onMount(() => {
		mounted = true;
	});
</script>

<svelte:head>
	<title>{$uiText('New run · QAnchor', 'Run baru · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<BackLink
		href={mounted ? resolve(backPath) : undefined}
		label={fromCases === null
			? $uiText('Back to test runs', 'Kembali ke Test Runs')
			: $uiText('Back to test cases', 'Kembali ke Test Cases')}
	/>
	<h1 data-qa-tour="run-new-heading">{$uiText('New run', 'Run baru')}</h1>
	<p>
		{$uiText(
			'Name the run, then pick the test cases it covers.',
			'Beri nama run, lalu pilih test case yang ingin dijalankan.'
		)}
	</p>
</header>

<ToolHelp qa="runs:new" />

<NewRun {backPath} />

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
