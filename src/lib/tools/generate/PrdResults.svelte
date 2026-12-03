<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ImportedCase } from '#lib/core/prd/contract.ts';
	import { formatKey } from '#lib/core/qa/keys.ts';
	import type { TestCase } from '#lib/core/qa/types.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import DataTable, { type Column } from '#lib/ui/DataTable.svelte';
	import { issueMessage } from './present.ts';

	interface Row {
		index: number;
		item: ImportedCase;
		saved?: TestCase;
	}

	let {
		cases,
		saved = [],
		selected = [],
		disabled = false,
		onSelect,
		caption = 'Draft test cases'
	}: {
		cases: readonly ImportedCase[];
		saved?: readonly (TestCase | undefined)[];
		selected?: readonly number[];
		disabled?: boolean;
		onSelect?: (index: number, checked: boolean) => void;
		caption?: string;
	} = $props();

	const rows = $derived(cases.map((item, index): Row => ({ item, index, saved: saved[index] })));
	const selectionColumn: Column<Row> = {
		key: 'select',
		label: 'Select',
		value: () => '',
		cell: selection
	};
	const detailColumns: Column<Row>[] = [
		{ key: 'case', label: 'Test case', value: ({ item }) => item.title, cell: details },
		{
			key: 'requirements',
			label: 'Requirements',
			value: ({ item }) =>
				[...new Set(item.sources.map((source) => source.requirementId).filter(Boolean))].join(
					', '
				) || 'None'
		},
		{ key: 'status', label: 'Source status', value: () => '', cell: status }
	];
</script>

{#snippet selection({ index, item, saved: record }: Row)}
	<input
		type="checkbox"
		aria-label={`Select ${item.title}`}
		checked={selected.includes(index)}
		disabled={disabled || !!record || item.issues.length > 0}
		onchange={(event) => onSelect?.(index, event.currentTarget.checked)}
	/>
{/snippet}

{#snippet details({ item }: Row)}
	<details>
		<summary>{item.title}</summary>
		<div class="content">
			{#if item.preconditions}<p><strong>Preconditions</strong> {item.preconditions}</p>{/if}
			{#if item.steps.length}
				<strong>Steps</strong>
				<ol>
					{#each item.steps as step, index (index)}<li>{step}</li>{/each}
				</ol>
			{/if}
			{#if item.expected}<p><strong>Expected result</strong> {item.expected}</p>{/if}
			{#each item.sources as source, index (index)}
				<p><code>{source.requirementId || 'Missing ID'}</code></p>
				<blockquote>{source.quote}</blockquote>
			{/each}
			{#if item.issues.length}
				<ul>
					{#each item.issues as issue, index (index)}<li>{issueMessage(issue)}</li>{/each}
				</ul>
			{/if}
		</div>
	</details>
	<span class="kind">{item.kind}</span>
{/snippet}

{#snippet status({ item, saved: record }: Row)}
	{#if record}
		<a href={resolve(`/cases/edit?id=${encodeURIComponent(record.id)}`)}
			>Open {formatKey(record.number)}</a
		>
	{:else if item.status === 'needs-clarification'}
		<Badge variant="warning">Needs clarification</Badge>
	{:else if item.issues.length}
		<Badge variant="danger">Needs review</Badge>
	{:else}
		<Badge variant="success">Verified sources</Badge>
	{/if}
{/snippet}

<DataTable
	{caption}
	{rows}
	columns={onSelect ? [selectionColumn, ...detailColumns] : detailColumns}
	rowKey={(row) => String(row.index)}
	enter={false}
/>

<style>
	details {
		min-width: 11rem;
		max-width: 34rem;
		white-space: normal;
		overflow-wrap: anywhere;
	}
	summary {
		color: var(--color-text);
		font-weight: 600;
		cursor: pointer;
	}
	.kind {
		display: block;
		margin-top: var(--space-1);
		color: var(--color-text-muted);
		text-transform: capitalize;
	}
	.content {
		padding: var(--space-2) 0;
	}
	strong {
		display: block;
	}
	p,
	ol,
	ul,
	blockquote {
		margin: var(--space-1) 0 var(--space-2);
	}
	ol,
	ul {
		padding-inline-start: var(--space-5);
	}
	blockquote {
		border-inline-start: 2px solid var(--color-border-strong);
		padding-inline-start: var(--space-2);
		white-space: pre-wrap;
	}
	code {
		font-family: var(--font-mono);
	}
</style>
