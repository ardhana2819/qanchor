<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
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
	const label = $derived(stage === 'analysis' ? $uiText('analysis', 'analisis') : 'test case');

	async function copy(): Promise<void> {
		const copied = await clipboard.copy(
			prompt,
			$uiText('Prompt copied', 'Prompt disalin'),
			'inline'
		);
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
			label={$uiText('ChatGPT {1} prompt', 'Prompt {1} untuk ChatGPT', [label])}
			hint={$uiText(
				'Review the text, copy it to ChatGPT, then paste its result below.',
				'Tinjau teks, salin ke ChatGPT, lalu tempel hasilnya di bawah.'
			)}
		>
			{#snippet children(control)}
				<Textarea {...control} value={prompt} readonly mono rows={6} data-testid="prd-prompt" />
			{/snippet}
		</Field>
		<div class="actions">
			<Button onclick={copy} {disabled}
				>{$uiText('Copy {1} prompt', 'Salin prompt {1}', [label])}</Button
			>
			{#if manualCopy}<span role="status"
					>{$uiText(
						'Could not copy. Copy the prompt manually.',
						'Gagal menyalin. Salin prompt secara manual.'
					)}</span
				>{/if}
		</div>
	</div>
{/if}

<div bind:this={form} data-qa-tour={stage === 'analysis' ? 'prd-analysis' : 'prd-case-import'}>
	<FormPanel onsubmit={submit}>
		<Field
			label={$uiText('Paste ChatGPT {1} result', 'Tempel hasil {1} dari ChatGPT', [label])}
			{error}
		>
			{#snippet children(control)}
				<Textarea {...control} bind:value mono rows={4} {disabled} />
			{/snippet}
		</Field>
		{#snippet footer()}
			<span></span>
			<Button type="submit" variant="primary" disabled={disabled || !prompt || !value.trim()}>
				{$uiText('Import {1}', 'Impor {1}', [
					stage === 'analysis'
						? $uiText('analysis', 'analisis')
						: $uiText('test cases', 'test case')
				])}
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
