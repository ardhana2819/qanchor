<script lang="ts">
	import ToolHelp from '#lib/tools/learn/ToolHelp.svelte';
	import { uiText } from '#lib/state/language.ts';
	import ReleaseList from '#lib/tools/releases/ReleaseList.svelte';
</script>

<svelte:head>
	<title>{$uiText('Releases · QAnchor', 'Rilis · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Releases', 'Rilis')}</h1>
	<p>
		{$uiText(
			'Results of your runs and sessions rolled up per release, ready to copy as a summary.',
			'Hasil run dan sesi dihimpun per rilis. Ringkasannya siap disalin.'
		)}
	</p>
</header>

<ToolHelp qa="releases" firstVisit />

<div data-qa-tour="releases-list">
	<ReleaseList />
</div>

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
