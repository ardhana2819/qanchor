<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, intro, children }: { title: string; intro: string; children: Snippet } = $props();
</script>

<svelte:head><title>{title} · QAnchor</title></svelte:head>

<article>
	<header>
		<h1>{title}</h1>
		<p>{intro}</p>
	</header>
	{@render children()}
</article>

<style>
	article {
		max-width: 760px;
		line-height: 1.65;
	}
	h1 {
		font-size: var(--text-xl);
		line-height: var(--leading-xl);
		margin: 0;
	}
	header p {
		color: var(--color-text-muted);
		margin: var(--space-2) 0 0;
	}
	article :global(section) {
		margin-top: var(--space-8);
	}
	article :global(h2),
	article :global(h3) {
		margin: 0;
		line-height: 1.35;
	}
	article :global(h2) {
		font-size: var(--text-lg);
	}
	article :global(h3) {
		font-size: var(--text-md);
	}
	article :global(p),
	article :global(ol),
	article :global(ul) {
		margin-block: var(--space-2);
	}
	article :global(li + li) {
		margin-top: var(--space-1);
	}
	article :global(a:not([class])) {
		color: var(--color-accent);
	}
</style>
