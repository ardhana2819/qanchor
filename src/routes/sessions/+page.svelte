<script lang="ts">
	import ToolHelp from '#lib/tools/learn/ToolHelp.svelte';
	import { uiText } from '#lib/state/language.ts';
	import SessionList from '#lib/tools/sessions/SessionList.svelte';
</script>

<svelte:head>
	<title>{$uiText('Sessions · QAnchor', 'Sesi · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1 data-qa-tour="sessions-heading">{$uiText('Sessions', 'Sesi')}</h1>
	<p>
		{$uiText(
			'Timeboxed exploratory testing with a charter and findings, kept in this browser.',
			'Exploratory testing dengan timebox, charter, dan temuan yang disimpan di browser ini.'
		)}
	</p>
</header>

<ToolHelp qa="sessions" firstVisit />

<SessionList />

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
