<script lang="ts">
	import { uiText } from '#lib/state/language.ts';

	let { href, label, hint }: { href: string; label: string; hint: string } = $props();
</script>

<p>
	{hint}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass a resolved path -->
	<a {href} target="_blank" rel="noopener">
		{$uiText('Next: {1}', 'Lanjut ke: {1}', [label])}
		<span class="visually-hidden">{$uiText('(opens in a new tab)', '(dibuka di tab baru)')}</span>
	</a>
</p>

<style>
	p {
		margin: var(--space-4) 0 0;
		color: var(--color-text-muted);
	}
	a {
		color: var(--color-accent);
	}
</style>
