<script lang="ts">
	import { resolve } from '$app/paths';
	import { uiText } from '#lib/state/language.ts';
	import type { GuidedTool } from './tool-guides.ts';

	let { tool }: { tool: GuidedTool } = $props();
</script>

<a href="{resolve('/guide')}#{tool.slice(1)}" target="_blank" rel="noopener">
	{$uiText('How to use', 'Cara pakai')}
	<span class="visually-hidden">{$uiText('(opens in a new tab)', '(dibuka di tab baru)')}</span>
</a>

<style>
	a {
		display: inline-block;
		margin-top: var(--space-2);
		color: var(--color-accent);
	}
</style>
