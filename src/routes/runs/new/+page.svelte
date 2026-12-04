<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import NewRun from '#lib/tools/runs/NewRun.svelte';
</script>

<svelte:head>
	<title>{$uiText('New run · QAnchor', 'Run baru · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('New run', 'Run baru')}</h1>
	<p>
		{$uiText(
			'Name the run, then pick the test cases it covers.',
			'Beri nama run, lalu pilih test case yang ingin dijalankan.'
		)}
	</p>
</header>

<NewRun />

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
