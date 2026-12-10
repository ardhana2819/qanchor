<script lang="ts">
	import ToolHelp from '#lib/tools/learn/ToolHelp.svelte';
	import { uiText } from '#lib/state/language.ts';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { filterFromQuery } from '#lib/core/qa/filter.ts';
	import { newCaseHref } from '#lib/tools/cases/navigation.ts';
	import CaseList from '#lib/tools/cases/CaseList.svelte';
	import Button from '#lib/ui/Button.svelte';
	let mounted = $state(false);
	const newHref = $derived(
		mounted ? newCaseHref(filterFromQuery((page.shallow?.url ?? page.url).search)) : undefined
	);
	onMount(() => {
		mounted = true;
	});
</script>

<svelte:head>
	<title>{$uiText('Test cases · QAnchor', 'Test Cases · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1>{$uiText('Test cases', 'Test Cases')}</h1>
		<p>
			{$uiText(
				'Reusable checks with steps, expected results, tags, and a priority, kept in this browser.',
				'Pemeriksaan yang bisa digunakan ulang, dengan langkah, expected result, tag, dan prioritas. Semua disimpan di browser ini.'
			)}
		</p>
	</div>
	<Button
		variant="primary"
		href={newHref}
		disabled={!newHref}
		data-testid="cases-new"
		data-qa-tour="cases-new"
	>
		{$uiText('New test case', 'Test case baru')}
	</Button>
</header>

<ToolHelp qa="cases" firstVisit />

<CaseList {newHref} />

<style>
	.page-header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-4);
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
