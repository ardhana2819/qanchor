<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import { clipboard } from '#lib/state/clipboard.svelte.ts';
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';

	// Selected on the next task: Safari places the caret at the start after the focus event,
	// which would undo a select() made inside the handler.
	function selectAll(field: HTMLTextAreaElement): void {
		setTimeout(() => field.select(), 0);
	}
</script>

<Dialog
	bind:open={() => clipboard.failed, (next) => (next ? undefined : clipboard.dismiss())}
	title={$uiText('Could not copy', 'Gagal menyalin')}
>
	<p>
		{$uiText('Select the value and copy it manually.', 'Pilih nilainya dan salin secara manual.')}
	</p>
	<!-- svelte-ignore a11y_autofocus -->
	<textarea
		aria-label={$uiText('Value to copy', 'Nilai yang akan disalin')}
		readonly
		autofocus
		rows={Math.min(8, clipboard.value.split('\n').length)}
		value={clipboard.value}
		onfocus={(event) => selectAll(event.currentTarget)}></textarea>
	{#snippet actions()}
		<Button onclick={() => clipboard.dismiss()}>{$uiText('Close', 'Tutup')}</Button>
	{/snippet}
</Dialog>

<style>
	textarea {
		width: 100%;
		margin-top: var(--space-3);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		color: var(--color-text);
		font-family: var(--font-mono);
		font-size: var(--text-mono);
		line-height: var(--leading-mono);
		resize: vertical;
		white-space: pre;
	}
</style>
