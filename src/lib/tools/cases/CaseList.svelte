<script lang="ts">
	import { priorityLabel } from '#lib/core/qa/label-copy.ts';
	import { uiLanguage } from '#lib/state/language.ts';
	import { uiText } from '#lib/state/language.ts';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { copyOfCase } from '#lib/core/qa/duplicate.ts';
	import {
		EMPTY_FILTER,
		filterCases,
		matchesFilter,
		type CaseFilter
	} from '#lib/core/qa/filter.ts';
	import { formatKey } from '#lib/core/qa/keys.ts';
	import type { TestCase } from '#lib/core/qa/types.ts';
	import { fullDateTime, relativeTime } from '#lib/core/relative-time.ts';
	import { notify } from '#lib/state/notify.svelte.ts';
	import { runs } from '#lib/state/runs.svelte.ts';
	import { testCases } from '#lib/state/test-cases.svelte.ts';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import DataTable, { type Column } from '#lib/ui/DataTable.svelte';
	import Dialog from '#lib/ui/Dialog.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import PriorityBadge from '#lib/ui/PriorityBadge.svelte';
	import TagChip from '#lib/ui/TagChip.svelte';
	import {
		countText,
		deleteBody,
		deletedText,
		duplicatedText,
		SAVE_ERRORS,
		visibleTags
	} from './present.ts';
	import CaseFilterBar from './CaseFilterBar.svelte';
	import { editCasePath, newRunFromCasesHref } from './navigation.ts';

	// Test cases (design 13.3 P2-01; FR-101, FR-102). The filter bar keeps the filter in the URL.

	let { newHref }: { newHref?: string } = $props();
	const id = $props.id();
	const runHintId = `${id}-run-hint`;
	const tableHintId = `${id}-table-hint`;

	let filter: CaseFilter = $state(EMPTY_FILTER);
	let filterBar: CaseFilterBar | undefined = $state();
	// Read once when the list is shown; "Updated" times do not tick (NFR-005).
	let now = $state(Date.now());

	let duplicating = $state(false);
	let deleteOpen = $state(false);
	let deleting: TestCase | null = $state(null);
	let removing = $state(false);

	const status = $derived(
		testCases.status === 'unavailable' || runs.status === 'unavailable'
			? 'unavailable'
			: testCases.status === 'ready' && runs.status === 'ready'
				? 'ready'
				: 'loading'
	);
	const matches = $derived(filterCases(testCases.list, filter));
	const filtering = $derived(matches.length !== testCases.list.length);

	onMount(() => {
		void Promise.all([testCases.load(), runs.load()]).then(() => (now = Date.now()));
	});

	// The count is read out while a filter is on, through the shell's one live region.
	$effect(() => {
		if (status !== 'ready' || !filtering) return;
		notify.announce(countText(matches.length, testCases.list.length));
	});

	async function duplicate(item: TestCase): Promise<void> {
		if (duplicating) return;
		duplicating = true;
		const created = await testCases.create(copyOfCase(item));
		duplicating = false;
		if (!created.ok) {
			notify.showToast(SAVE_ERRORS[created.error]);
			return;
		}
		notify.showToast(duplicatedText(created.value.number));
		// FR-102 AC-1: the copy opens in the editor.
		void goto(resolve(editCasePath(created.value.id, filter)));
	}

	function confirmDelete(item: TestCase, trigger: HTMLButtonElement): void {
		// Safari does not focus buttons on click, so set the dialog's return target explicitly.
		trigger.focus();
		deleting = item;
		deleteOpen = true;
	}

	async function remove(): Promise<void> {
		if (!deleting || removing) return;
		removing = true;
		const removed = await testCases.remove(deleting.id);
		removing = false;
		deleteOpen = false;
		notify.showToast(removed.ok ? deletedText(deleting.number) : SAVE_ERRORS[removed.error]);
		// The row and its Delete button are gone, so focus goes to the filter instead of the page.
		if (removed.ok) {
			await tick();
			filterBar?.focus();
		}
	}

	const columns: Column<TestCase>[] = $derived([
		{ key: 'key', label: $uiText('Key', 'ID'), value: (c) => formatKey(c.number), mono: true },
		{ key: 'title', label: $uiText('Title', 'Judul'), value: (c) => c.title, cell: titleCell },
		{
			key: 'priority',
			label: $uiText('Priority', 'Prioritas'),
			value: (c) => priorityLabel(c.priority, $uiText),
			cell: priorityCell
		},
		{ key: 'tags', label: $uiText('Tags', 'Tag'), value: (c) => c.tags.join(', '), cell: tagsCell },
		{
			key: 'steps',
			label: $uiText('Steps', 'Langkah'),
			value: (c) => String(c.steps.length),
			numeric: true
		},
		{
			key: 'updated',
			label: $uiText('Updated', 'Diperbarui'),
			value: (c) => relativeTime(c.updatedAt, now, $uiLanguage),
			cell: updatedCell
		}
	]);
</script>

{#snippet titleCell(item: TestCase)}
	<a class="title" href={resolve(editCasePath(item.id, filter))}>{item.title}</a>
{/snippet}

{#snippet priorityCell(item: TestCase)}
	<PriorityBadge priority={item.priority} />
{/snippet}

{#snippet tagsCell(item: TestCase)}
	{@const { shown, more } = visibleTags(item.tags)}
	<span class="tags" title={more > 0 ? item.tags.join(', ') : undefined}>
		{#each shown as tag (tag)}<TagChip {tag} />{/each}
		{#if more > 0}
			<span class="more"
				><span aria-hidden="true">+{more}</span><span class="visually-hidden"
					>{$uiText('and {1} more', 'dan {1} lainnya', [more])}</span
				></span
			>
		{/if}
	</span>
{/snippet}

{#snippet updatedCell(item: TestCase)}
	<time
		datetime={new Date(item.updatedAt).toISOString()}
		title={fullDateTime(item.updatedAt, $uiLanguage)}
		class="updated">{relativeTime(item.updatedAt, now, $uiLanguage)}</time
	>
{/snippet}

{#if status === 'loading'}
	<p class="muted" data-testid="cases-loading">
		{$uiText('Loading test cases…', 'Memuat test case…')}
	</p>
{:else if status === 'unavailable'}
	<div data-testid="cases-unavailable">
		<Callout variant="warning" title={$uiText('Storage unavailable', 'Penyimpanan tidak tersedia')}>
			{$uiText(
				'Test cases need storage, which is unavailable in this tab, for example in a private window. Nothing can be saved here.',
				'Test case memerlukan penyimpanan yang tidak tersedia di tab ini, misalnya saat memakai jendela privat. Perubahan tidak bisa disimpan di sini.'
			)}
		</Callout>
	</div>
{:else if testCases.list.length === 0}
	<div data-testid="cases-empty">
		<EmptyState>
			{$uiText(
				'No test cases yet. Write one, or create them from a checklist.',
				'Belum ada test case. Buat sendiri atau gunakan checklist.'
			)}
			{#snippet action()}
				<span class="empty-actions">
					<Button variant="primary" href={newHref} disabled={!newHref}
						>{$uiText('New test case', 'Test case baru')}</Button
					>
					<Button href={resolve('/checklists')} data-testid="cases-empty-checklists">
						{$uiText('Checklists', 'Checklist')}
					</Button>
				</span>
			{/snippet}
		</EmptyState>
	</div>
{:else}
	<CaseFilterBar
		bind:this={filterBar}
		bind:filter
		cases={testCases.list}
		href={(query) => (query === '' ? resolve('/cases') : resolve(`/cases?${query}`))}
		label={$uiText('Filter test cases', 'Filter test case')}
		testId="cases"
	/>

	<div class="toolbar">
		<p class="count" data-testid="cases-count">
			{countText(matches.length, testCases.list.length)}
		</p>
		{#if matches.length > 0}
			<div class="run-action">
				<Button
					size="sm"
					href={newRunFromCasesHref(filter)}
					aria-describedby={runHintId}
					data-testid="cases-new-run"
					data-qa-tour="cases-run"
				>
					{$uiText('New run with these', 'Buat run dari hasil ini')}
				</Button>
				<p id={runHintId} class="muted hint">
					{$uiText(
						matches.length === 1
							? 'Opens the picker with your current filters. One test case matches.'
							: 'Opens the picker with your current filters. Choose from {1} matching test cases.',
						'Membuka pemilih dengan filter saat ini. Pilih dari {1} test case yang cocok.',
						[matches.length]
					)}
				</p>
			</div>
		{/if}
	</div>

	{#if matches.length === 0}
		<div data-testid="cases-no-match">
			<EmptyState>
				{$uiText(
					'No test case matches these filters.',
					'Tidak ada test case yang cocok dengan filter.'
				)}
				{#snippet action()}
					<Button
						variant="ghost"
						size="sm"
						onclick={() => filterBar?.clear()}
						data-testid="cases-clear-filters"
					>
						{$uiText('Clear filters', 'Hapus semua filter')}
					</Button>
				{/snippet}
			</EmptyState>
		</div>
	{:else}
		<div class="table">
			<p class="muted hint scroll-hint" id={tableHintId}>
				{$uiText(
					'Scroll the table sideways for more columns and actions.',
					'Gulir tabel ke samping untuk melihat kolom dan tindakan lainnya.'
				)}
			</p>
			<DataTable
				caption={$uiText('Test cases', 'Test Cases')}
				scrollHintId={tableHintId}
				{columns}
				rows={testCases.list}
				rowKey={(c) => c.id}
				rowTestId="cases-row"
				enter={false}
				hidden={(c) => !matchesFilter(c, filter)}
			>
				{#snippet actions(item)}
					<span class="actions">
						<Button size="sm" onclick={() => duplicate(item)} data-testid="cases-duplicate">
							{$uiText('Duplicate', 'Duplikat')}<span class="visually-hidden">
								{formatKey(item.number)}</span
							>
						</Button>
						<Button
							variant="danger"
							size="sm"
							onclick={(event) => confirmDelete(item, event.currentTarget)}
							data-testid="cases-delete"
						>
							<Icon name="trash" size={14} />
							{$uiText('Delete', 'Hapus')}<span class="visually-hidden">
								{formatKey(item.number)}</span
							>
						</Button>
					</span>
				{/snippet}
			</DataTable>
		</div>
	{/if}
{/if}

<Dialog
	bind:open={deleteOpen}
	title={deleting ? $uiText('Delete {1}?', 'Hapus {1}?', [formatKey(deleting.number)]) : ''}
	destructive
>
	<p data-testid="cases-delete-runs">
		{deleting ? deleteBody(runs.runsWith(deleting.id).length) : ''}
	</p>
	{#snippet actions()}
		<!-- Cancel comes first and takes focus: deleting cannot be undone. -->
		<Button autofocus onclick={() => (deleteOpen = false)}>{$uiText('Cancel', 'Batal')}</Button>
		<Button variant="danger" loading={removing} onclick={remove} data-testid="cases-confirm-delete">
			{$uiText('Delete', 'Hapus')}
		</Button>
	{/snippet}
</Dialog>

<style>
	.muted {
		color: var(--color-text-muted);
	}

	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		margin: var(--space-6) 0 var(--space-2);
	}

	.count {
		margin: 0;
		color: var(--color-text-muted);
	}

	.run-action {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}

	.hint {
		margin: 0;
	}

	.table {
		container-type: inline-size;
	}

	.scroll-hint {
		display: none;
		margin-bottom: var(--space-2);
	}

	@container (width < 60.125rem) {
		.scroll-hint {
			display: block;
		}
	}

	.table :global(table) {
		table-layout: fixed;
		min-width: 60rem;
	}

	.table :global(th:nth-child(1)) {
		width: 5rem;
	}
	.table :global(th:nth-child(3)) {
		width: 6.75rem;
	}
	.table :global(th:nth-child(4)) {
		width: 12rem;
	}
	.table :global(th:nth-child(5)) {
		width: 5rem;
	}
	.table :global(th:nth-child(6)) {
		width: 7.5rem;
	}
	.table :global(th:nth-child(7)) {
		width: 12rem;
	}

	.title {
		display: block;
		color: var(--color-accent);
		font-weight: 500;
		text-decoration: none;
		overflow-wrap: anywhere;
	}

	.title:hover {
		text-decoration: underline;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1);
	}

	.more,
	.updated {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
		white-space: nowrap;
	}

	.actions {
		display: flex;
		gap: var(--space-2);
	}

	.empty-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-2);
	}
</style>
