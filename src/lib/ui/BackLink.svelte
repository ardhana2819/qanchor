<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';

	let { href, label }: { href?: string; label: string } = $props();
</script>

<div class="back">
	<Button {href} disabled={!href} aria-label={label}>
		<span class="label">
			<Icon name="chevron-left" size={14} />
			<span>{$uiText('Back', 'Kembali')}</span>
		</span>
	</Button>
</div>

<style>
	.back {
		margin-bottom: var(--space-2);
	}

	.label {
		display: inline-flex;
		align-items: center;
	}
</style>
