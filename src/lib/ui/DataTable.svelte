<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface Column<Row> {
		key: string;
		label: string;
		value: (row: Row) => string;
		/** Monospace and on one line: addresses, hashes, amounts (design principle 3). */
		mono?: boolean;
		/** Right-aligned with tabular figures. */
		numeric?: boolean;
		/** Custom cell content, e.g. a status badge; `value` stays the plain-text form. */
		cell?: Snippet<[Row]>;
		/** Custom header content, e.g. a Select all checkbox; `label` stays its plain-text form. */
		header?: Snippet;
	}

	/** Rows staggered one by one when results arrive; later rows appear with the last of them. */
	export const STAGGERED_ROWS = 12;

	/** Rows a stored list shows per frame as it loads or a filter widens (FR-101 AC-4). */
	export const ROWS_PER_FRAME = 50;
</script>

<script lang="ts" generics="Row">
	import { uiText } from '#lib/state/language.ts';
	import { untrack } from 'svelte';
	import { reveal } from './reveal.ts';

	interface Props {
		/** Names the table for screen readers (design section 9); visually hidden. */
		caption: string;
		columns: readonly Column<Row>[];
		rows: readonly Row[];
		/** Stable per result set: new keys are what make rows play the enter animation. */
		rowKey: (row: Row) => string;
		/** Last column, e.g. a copy button whose name includes the row ("Copy address 3"). */
		actions?: Snippet<[Row, number]>;
		actionsLabel?: string;
		scrollHintId?: string;
		/** `data-testid` on every body row, for owner-written automation (decisions 2026-11-16). */
		rowTestId?: string;
		/**
		 * Rows play the enter animation when a result set arrives (design 2.4). A stored list that is
		 * filtered turns it off: one keyed body then keeps the rows that stay, instead of rebuilding
		 * everything after the 12th row on each change (FR-101 AC-4).
		 */
		enter?: boolean;
		/**
		 * Rows it returns true for stay in the DOM, hidden. A filter over a long stored list then
		 * toggles rows instead of creating and removing them (FR-101 AC-4: 1,000 cases). Rows that
		 * start to pass are shown 50 per frame, so no single task does all of them.
		 */
		hidden?: (row: Row) => boolean;
	}

	let {
		caption,
		columns,
		rows,
		rowKey,
		actions,
		actionsLabel,
		scrollHintId,
		rowTestId,
		enter = true,
		hidden
	}: Props = $props();

	// Rows are created a step per frame, so no single task builds a long table (NFR-005: 500
	// generated addresses took one task of about 200 ms on CI). Without the enter animation, rows
	// that start to pass the filter are also shown a step per frame; rows already on show stay,
	// so the table never shrinks back. It scrolls inside a box of at most 640 px, so later steps
	// land off screen.
	let created = $state(ROWS_PER_FRAME);
	const createdRows = $derived(rows.slice(0, created));

	// A new result set starts again from one step. A stored list (no enter animation) keeps its
	// rows, so a filter or an edit never rebuilds them.
	$effect.pre(() => {
		if (enter && rows) created = ROWS_PER_FRAME;
	});

	// Two bodies so that at most 13 elements animate, however many rows there are: each of the
	// first 12 rows on its own, then everything after them as one block (design 2.4). Rows added
	// to that block in later frames appear without animating.
	const head = $derived(rows.slice(0, STAGGERED_ROWS));
	const rest = $derived(createdRows.slice(STAGGERED_ROWS));
	const passing = $derived(hidden ? rows.filter((item) => !hidden(item)) : rows);
	let shown = $state.raw(new Set<Row>());

	$effect.pre(() => {
		const before = untrack(() => shown);
		shown = reveal(passing, before, ROWS_PER_FRAME);
	});

	$effect(() => {
		if (created >= rows.length && (enter || shown.size >= passing.length)) return;
		const frame = requestAnimationFrame(() => {
			created += ROWS_PER_FRAME;
			shown = reveal(passing, shown, ROWS_PER_FRAME);
		});
		return () => cancelAnimationFrame(frame);
	});

	function scrollWithArrow(event: KeyboardEvent): void {
		const region = event.currentTarget as HTMLDivElement;
		if (event.target !== region || event.altKey || event.metaKey || event.ctrlKey) return;
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		if (region.scrollWidth <= region.clientWidth) return;

		// WebKit does not consistently scroll a focused region with the horizontal arrow keys.
		event.preventDefault();
		region.scrollLeft += event.key === 'ArrowRight' ? 48 : -48;
	}
</script>

{#snippet row(item: Row, index: number, staggered: boolean, isHidden = hidden?.(item))}
	<!-- --i drives the stagger delay; a style attribute is allowed by the CSP (ADR-007). -->
	<tr
		class:enter={staggered}
		style:--i={staggered ? index : undefined}
		hidden={isHidden}
		data-testid={rowTestId}
	>
		{#each columns as column (column.key)}
			<td class:mono={column.mono} class:numeric={column.numeric}>
				{#if column.cell}{@render column.cell(item)}{:else}{column.value(item)}{/if}
			</td>
		{/each}
		{#if actions}<td class="actions">{@render actions(item, index)}</td>{/if}
	</tr>
{/snippet}

<!-- Scrolls on its own, so a wide or long table never makes the page scroll sideways. It is
     focusable so keyboard users can scroll it (WCAG 2.1.1, axe scrollable-region-focusable). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	class="scroll"
	role="region"
	aria-label={caption}
	aria-describedby={scrollHintId}
	tabindex="0"
	onkeydown={scrollWithArrow}
>
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				{#each columns as column (column.key)}
					<th scope="col" class:numeric={column.numeric}>
						{#if column.header}{@render column.header()}{:else}{column.label}{/if}
					</th>
				{/each}
				{#if actions}<th scope="col"
						><span class="visually-hidden">{actionsLabel ?? $uiText('Actions', 'Tindakan')}</span
						></th
					>{/if}
			</tr>
		</thead>
		{#if enter}
			<tbody>
				{#each head as item, index (rowKey(item))}
					{@render row(item, index, true)}
				{/each}
			</tbody>
			{#if rest.length > 0}
				{#key rowKey(rest[0])}
					<tbody class="enter" style:--i={STAGGERED_ROWS - 1}>
						{#each rest as item, offset (rowKey(item))}
							{@render row(item, STAGGERED_ROWS + offset, false)}
						{/each}
					</tbody>
				{/key}
			{/if}
		{:else}
			<tbody>
				{#each createdRows as item, index (rowKey(item))}
					{@render row(item, index, false, !shown.has(item))}
				{/each}
			</tbody>
		{/if}
	</table>
</div>

<style>
	.scroll {
		position: relative;
		max-height: min(70vh, 640px);
		overflow: auto;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
	}

	.scroll:focus-visible {
		outline-offset: -2px;
	}

	table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0;
	}

	th {
		position: sticky;
		top: 0;
		z-index: 1;
		height: 40px;
		padding: 0 var(--space-3);
		border-bottom: 1px solid var(--color-border);
		background: var(--color-surface);
		color: var(--color-text-muted);
		font-size: var(--text-xs);
		font-weight: 500;
		text-align: left;
		white-space: nowrap;
	}

	td {
		padding: var(--space-2) var(--space-3);
		border-bottom: 1px solid var(--color-border);
		vertical-align: top;
	}

	tbody:last-child tr:last-child td {
		border-bottom: 0;
	}

	tr:hover td {
		background: var(--color-surface-raised);
	}

	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-mono);
		white-space: nowrap;
	}

	.numeric {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.actions {
		width: 1%;
		padding-block: var(--space-1);
		white-space: nowrap;
	}

	/* Results enter (design 2.4): runs once when the element is inserted. */
	.enter {
		animation: enter var(--duration-base) var(--ease-out) backwards;
		animation-delay: calc(var(--i) * var(--stagger-step));
	}

	@keyframes enter {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}
</style>
