<script lang="ts">
	import ToolHelp from '#lib/tools/learn/ToolHelp.svelte';
	import { uiText } from '#lib/state/language.ts';
	import { resolve } from '$app/paths';
	import RunList from '#lib/tools/runs/RunList.svelte';
	import Button from '#lib/ui/Button.svelte';
</script>

<svelte:head>
	<title>{$uiText('Test runs · QAnchor', 'Test Runs · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1>{$uiText('Test runs', 'Test Runs')}</h1>
		<p>
			{$uiText(
				'Your test cases run against a release, with a result per case, kept in this browser.',
				'Jalankan test case untuk suatu rilis dan catat hasil tiap case. Data disimpan di browser ini.'
			)}
		</p>
	</div>
	<Button
		variant="primary"
		href={resolve('/runs/new')}
		data-testid="runs-new"
		data-qa-tour="runs-new">{$uiText('New run', 'Run baru')}</Button
	>
</header>

<ToolHelp qa="runs" firstVisit />

<RunList />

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
