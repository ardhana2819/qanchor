<script lang="ts">
	import { uiLanguage, uiText } from '#lib/state/language.ts';
	import { resolve } from '$app/paths';
	import { INDONESIAN_CHECKLISTS } from '#lib/content/checklists/id.ts';
	import ChecklistView from '#lib/tools/checklists/ChecklistView.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const checklist = $derived(
		$uiLanguage === 'id'
			? (INDONESIAN_CHECKLISTS.find(({ slug }) => slug === data.checklist.slug) ?? data.checklist)
			: data.checklist
	);
</script>

<svelte:head>
	<title>{$uiText('{1} checklist · QAnchor', 'Checklist {1} · QAnchor', [checklist.title])}</title>
</svelte:head>

<header class="page-header">
	<a class="back" href={resolve('/checklists')}>
		<span class="back-icon"><Icon name="chevron" size={14} /></span>
		{$uiText('Checklists', 'Checklist')}
	</a>
	<h1>{checklist.title}</h1>
	<p>{checklist.summary}</p>
</header>

<ChecklistView {checklist} />

<style>
	.page-header {
		margin-bottom: var(--space-6);
	}

	.back {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		margin-bottom: var(--space-2);
		color: var(--color-text-muted);
		font-size: var(--text-xs);
		text-decoration: none;
	}

	.back:hover {
		color: var(--color-text);
	}

	.back-icon {
		display: flex;
		transform: rotate(90deg);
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
