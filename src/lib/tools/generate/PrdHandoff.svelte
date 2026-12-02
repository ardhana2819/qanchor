<script lang="ts">
	import { tick } from 'svelte';
	import type { Stage } from '#lib/core/prd/contract.ts';
	import { clipboard } from '#lib/state/clipboard.svelte.ts';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import FormPanel from '#lib/ui/FormPanel.svelte';
	import Textarea from '#lib/ui/Textarea.svelte';

	let {
		stage,
		prompt,
		value = $bindable(''),
		error,
		disabled,
		onImport
	}: {
		stage: Stage;
		prompt: string;
		value: string;
		error: string;
		disabled: boolean;
		onImport: () => void;
	} = $props();

	let form: HTMLDivElement;
	let preview = $state<HTMLDivElement>();
	let manualCopy = $state(false);
	const label = $derived(stage === 'analysis' ? 'analysis' : 'test case');

	async function copy(): Promise<void> {
		const copied = await clipboard.copy(prompt, 'Prompt copied', 'inline');
		if (copied) {
			manualCopy = false;
			return;
		}
		manualCopy = true;
		await tick();
		const field = preview?.querySelector('textarea');
		field?.focus();
		field?.select();
	}

	async function submit(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (disabled) return;
		onImport();
		await tick();
		form?.querySelector<HTMLTextAreaElement>('[aria-invalid="true"]')?.focus();
	}
</script>

{#if prompt}
	<div class="prompt" bind:this={preview}>
		<Field
			label={`ChatGPT ${label} prompt`}
			hint="Review the text, copy it to ChatGPT, then paste its result below."
		>
			{#snippet children(control)}
				<Textarea {...control} value={prompt} readonly mono rows={6} data-testid="prd-prompt" />
			{/snippet}
		</Field>
		<div class="actions">
			<Button onclick={copy} {disabled}>Copy {label} prompt</Button>
			{#if manualCopy}<span role="status">Could not copy. Copy the prompt manually.</span>{/if}
		</div>
	</div>
{/if}

<div bind:this={form}>
	<FormPanel onsubmit={submit}>
		<Field label={`Paste ChatGPT ${label} result`} {error}>
			{#snippet children(control)}
				<Textarea {...control} bind:value mono rows={4} {disabled} />
			{/snippet}
		</Field>
		{#snippet footer()}
			<span></span>
			<Button type="submit" variant="primary" disabled={disabled || !prompt || !value.trim()}>
				Import {stage === 'analysis' ? 'analysis' : 'test cases'}
			</Button>
		{/snippet}
	</FormPanel>
</div>

<style>
	.prompt {
		display: grid;
		gap: var(--space-3);
		margin-block-end: var(--space-4);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
	}
	.actions span {
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}
</style>
