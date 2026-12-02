<script lang="ts">
	import PrdWorkspace from '#lib/tools/generate/PrdWorkspace.svelte';
</script>

<svelte:head>
	<title>Generate from PRD · QAnchor</title>
</svelte:head>

<header>
	<h1>Generate from PRD</h1>
	<p>Review a PRD, use ChatGPT prompts, and save source-linked test cases.</p>
</header>

<PrdWorkspace />

<style>
	header {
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
</style>
