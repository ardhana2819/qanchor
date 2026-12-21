<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import {
		EXPORT_FORMATS,
		formatRecords,
		type ExportFormat,
		type ExportRecord
	} from '#lib/core/export/format.ts';
	import { clipboard } from '#lib/state/clipboard.svelte.ts';
	import Button from './Button.svelte';
	import Select from './Select.svelte';
	import { downloadText } from './download.ts';

	interface Props {
		/** Result count, e.g. "12 addresses". */
		summary: string;
		/** Every row, not only the ones on screen (FR-004 AC-2). */
		records: readonly ExportRecord[];
		/** Keys to export, in column order. */
		fields: readonly string[];
		/** File name without extension, e.g. "addresses-evm". */
		filename: string;
		/** Prefix for the toolbar's `data-testid`s, e.g. "address" (decisions 2026-11-16). */
		testIdPrefix: string;
		onclear?: () => void;
		clearDisabled?: boolean;
		exportDisabled?: boolean;
	}

	let {
		summary,
		records,
		fields,
		filename,
		testIdPrefix,
		onclear,
		clearDisabled = false,
		exportDisabled = false
	}: Props = $props();

	let format: ExportFormat = $state('csv');
	// Disabled until there is output (FR-012 AC-2, FR-083 AC-5).
	const empty = $derived(records.length === 0);
	const blocked = $derived(empty || exportDisabled);
	const mime = $derived(EXPORT_FORMATS.find((f) => f.value === format)!.mime);

	function copyAll(): void {
		void clipboard.copy(formatRecords(format, records, fields));
	}

	function download(): void {
		downloadText(`${filename}.${format}`, formatRecords(format, records, fields), mime);
	}
</script>

<div class="toolbar">
	<p class="summary" data-testid="{testIdPrefix}-result-count">{summary}</p>
	<div class="actions">
		{#if onclear}
			<Button size="sm" variant="ghost" disabled={empty || clearDisabled} onclick={onclear}>
				{$uiText('Clear results', 'Hapus hasil')}
			</Button>
		{/if}
		<Button size="sm" disabled={blocked} onclick={copyAll} data-testid="{testIdPrefix}-copy-all">
			{$uiText('Copy all', 'Salin semua')}
		</Button>
		<span class="format">
			<Select
				aria-label={$uiText('Export format', 'Format ekspor')}
				options={EXPORT_FORMATS}
				disabled={blocked}
				data-testid="{testIdPrefix}-export-format"
				bind:value={format}
			/>
		</span>
		<Button size="sm" disabled={blocked} onclick={download} data-testid="{testIdPrefix}-download">
			{$uiText('Download', 'Unduh')}
		</Button>
	</div>
</div>

<style>
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2) var(--space-4);
		margin-bottom: var(--space-3);
	}

	.summary {
		margin: 0;
		color: var(--color-text-muted);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}

	.format {
		width: 96px;
	}

	.format :global(select) {
		height: var(--control-sm);
		font-size: var(--text-xs);
	}
</style>
