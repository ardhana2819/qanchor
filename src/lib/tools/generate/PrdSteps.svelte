<script lang="ts" generics="Step extends string">
	import Button from '#lib/ui/Button.svelte';

	let {
		label,
		steps,
		current,
		onStep,
		qaGuide = false
	}: {
		label: string;
		steps: readonly { id: Step; label: string; disabled?: boolean }[];
		current: Step;
		onStep: (step: Step) => void;
		qaGuide?: boolean;
	} = $props();
</script>

<nav aria-label={label}>
	<ol>
		{#each steps as step (step.id)}
			<li>
				<Button
					size="sm"
					variant={current === step.id ? 'secondary' : 'ghost'}
					aria-current={current === step.id ? 'step' : undefined}
					data-qa-tour={qaGuide ? `prd-${step.id}-overview` : undefined}
					disabled={step.disabled}
					onclick={() => onStep(step.id)}>{step.label}</Button
				>
			</li>
		{/each}
	</ol>
</nav>

<style>
	ol {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0 0 var(--space-4);
		padding: 0;
		list-style: none;
	}
</style>
