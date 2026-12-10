<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import type { Analysis } from '#lib/core/prd/contract.ts';
	import { coverageRows } from '#lib/core/prd/coverage.ts';
	import { formatKey } from '#lib/core/qa/keys.ts';
	import type { TestCase } from '#lib/core/qa/types.ts';
	import { CASES_PER_RUN_MAX } from '#lib/core/qa/validation.ts';
	import { storage } from '#lib/state/storage.svelte.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import FooterBar from '#lib/ui/FooterBar.svelte';
	import { selectedText } from '#lib/tools/runs/present.ts';

	let {
		analysisId,
		draftAnalysis = null,
		onRun
	}: {
		analysisId?: string;
		draftAnalysis?: Analysis | null;
		onRun?: (ids: string[]) => void;
	} = $props();

	let saved = $state.raw<Analysis | null>(null);
	let cases = $state.raw<readonly TestCase[]>([]);
	let loading = $state(true);
	let failed = $state(false);
	let starting = $state(false);
	let uncoveredOnly = $state(false);
	let notice = $state('');
	const selected = new SvelteSet<string>();
	const visibleCounts = new SvelteMap<string, number>();
	const CASES_PER_PAGE = 20;
	let readRevision = 0;

	const rows = $derived(coverageRows((saved ?? draftAnalysis)?.requirements ?? [], cases));
	const covered = $derived(rows.filter((row) => row.cases.length > 0).length);
	const shown = $derived(uncoveredOnly ? rows.filter((row) => row.cases.length === 0) : rows);

	onMount(() => {
		void refresh();
		return () => {
			readRevision++;
		};
	});

	async function refresh(): Promise<boolean> {
		const revision = ++readRevision;
		if (!analysisId) {
			loading = false;
			return true;
		}
		const id = analysisId;
		const result = await storage
			.connect()
			.then((db) => db?.readPrdAnalysis(id))
			.catch(() => undefined);
		if (revision !== readRevision) return false;
		loading = false;
		failed = !result?.ok;
		if (!result?.ok) return false;
		if (result.value) saved = result.value.snapshot;
		const next = result.value?.cases ?? [];
		const current = new Set(next.map((item) => item.id));
		let removed = 0;
		for (const id of selected) {
			if (current.has(id)) continue;
			selected.delete(id);
			removed++;
		}
		cases = next;
		if (removed)
			notice = $uiText(
				'Unavailable test cases were removed from the selection.',
				'Test case yang tidak tersedia dikeluarkan dari pilihan.'
			);
		return true;
	}

	function refreshOnFocus(): void {
		if (!starting) void refresh();
	}

	function toggle(item: TestCase, checked: boolean): void {
		notice = '';
		if (checked && selected.size < CASES_PER_RUN_MAX) selected.add(item.id);
		if (!checked) selected.delete(item.id);
	}

	async function start(): Promise<void> {
		if (starting || !selected.size) return;
		starting = true;
		const requested = [...selected];
		try {
			if (!(await refresh()) || !selected.size) return;
			// New run validates the original IDs again and reports any case that vanished.
			if (onRun) onRun(requested);
			else await goto(resolve('/runs/new'), { state: { runCaseIds: requested } });
		} finally {
			starting = false;
		}
	}
</script>

<svelte:window onfocus={refreshOnFocus} />

{#if loading}
	<p role="status">{$uiText('Loading coverage…', 'Memuat Coverage…')}</p>
{:else if failed}
	<Callout
		variant="danger"
		role="alert"
		title={$uiText('Coverage unavailable', 'Coverage tidak tersedia')}
	>
		{$uiText('The saved test cases could not be loaded.', 'Test case yang tersimpan gagal dimuat.')}
		{#snippet action()}<Button size="sm" onclick={() => refresh()}
				>{$uiText('Retry', 'Coba lagi')}</Button
			>{/snippet}
	</Callout>
{:else if rows.length === 0}
	<EmptyState
		>{$uiText(
			'No reviewed requirements are available for this analysis.',
			'Tidak ada requirement yang sudah ditinjau untuk analisis ini.'
		)}</EmptyState
	>
{:else}
	<div class="options" data-qa-tour="prd-coverage-matrix">
		<label
			><input type="checkbox" bind:checked={uncoveredOnly} />
			{$uiText('Uncovered only', 'Hanya yang belum tercakup')}</label
		>
		<span role="status"
			>{$uiText(
				'{1} of {2} requirements shown · {3} covered',
				'{1} dari {2} requirement ditampilkan · {3} tercakup',
				[shown.length, rows.length, covered]
			)}</span
		>
	</div>
	{#if shown.length === 0}
		<EmptyState
			>{$uiText(
				'Every reviewed requirement has at least one saved test case.',
				'Setiap requirement yang sudah ditinjau memiliki setidaknya satu test case tersimpan.'
			)}</EmptyState
		>
	{:else}
		<div class="matrix">
			<table aria-label={$uiText('Requirement coverage', 'Coverage requirement')}>
				<thead
					><tr
						><th scope="col">Requirement</th><th scope="col">Coverage</th><th scope="col"
							>{$uiText('Saved test cases', 'Test case tersimpan')}</th
						></tr
					></thead
				>
				<tbody>
					{#each shown as row (row.id)}
						<tr>
							<th scope="row"><code>{row.id}</code> {row.statement}</th>
							<td
								><Badge variant={row.cases.length ? 'success' : 'neutral'}
									>{row.cases.length
										? $uiText('Covered', 'Tercakup')
										: $uiText('Uncovered', 'Belum tercakup')}</Badge
								></td
							>
							<td>
								{#if row.cases.length}
									{@const visible = visibleCounts.get(row.id) ?? CASES_PER_PAGE}
									<ul>
										{#each row.cases.slice(0, visible) as item (item.id)}
											<li>
												<input
													type="checkbox"
													aria-label={$uiText('Select {1} {2}', 'Pilih {1} {2}', [
														formatKey(item.number),
														item.title
													])}
													checked={selected.has(item.id)}
													disabled={starting ||
														(selected.size >= CASES_PER_RUN_MAX && !selected.has(item.id))}
													onchange={(event) => toggle(item, event.currentTarget.checked)}
												/>
												<a href={resolve(`/cases/edit?id=${encodeURIComponent(item.id)}`)}
													><code>{formatKey(item.number)}</code> {item.title}</a
												>
											</li>
										{/each}
									</ul>
									{#if row.cases.length > CASES_PER_PAGE}
										<Button
											size="sm"
											disabled={visible >= row.cases.length}
											aria-label={$uiText(
												'Show more test cases for {1}',
												'Tampilkan lebih banyak test case untuk {1}',
												[row.id]
											)}
											onclick={() => visibleCounts.set(row.id, visible + CASES_PER_PAGE)}
										>
											{visible < row.cases.length
												? $uiText(
														'Show more ({1} of {2})',
														'Tampilkan lebih banyak ({1} dari {2})',
														[visible, row.cases.length]
													)
												: $uiText('Showing all {1}', 'Menampilkan seluruh {1}', [row.cases.length])}
										</Button>
									{/if}
								{:else}
									<span aria-label={$uiText('No saved test cases', 'Belum ada test case tersimpan')}
										>—</span
									>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	{#if !covered}
		<p class="hint">
			{$uiText(
				'Save a linked test case to cover a requirement and make it available for a run.',
				'Simpan test case yang terkait agar requirement tercakup dan test case bisa dijalankan.'
			)}
		</p>
	{/if}
	{#if notice}<p class="hint" role="status">{notice}</p>{/if}
	<FooterBar>
		{#snippet status()}
			<span role="status"
				>{selectedText(selected.size)}{selected.size >= CASES_PER_RUN_MAX
					? $uiText(' · Run limit reached', ' · Batas jumlah test case tercapai')
					: ''}</span
			>
		{/snippet}
		{#snippet actions()}
			<Button
				variant="primary"
				loading={starting}
				disabled={!selected.size}
				onclick={start}
				data-qa-tour="prd-coverage-run"
				>{starting
					? $uiText('Checking cases…', 'Memeriksa test case…')
					: $uiText('Start run', 'Mulai run')}</Button
			>
		{/snippet}
	</FooterBar>
{/if}

<style>
	.options {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3) var(--space-5);
		margin-block-end: var(--space-3);
	}
	.options label,
	li {
		display: flex;
		align-items: baseline;
		gap: var(--space-2);
	}
	.options span,
	.hint {
		color: var(--color-text-muted);
	}
	input {
		flex: none;
		width: 16px;
		height: 16px;
		margin: 0;
		accent-color: var(--color-accent);
	}
	.matrix {
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		overflow: hidden;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}
	th,
	td {
		padding: var(--space-3);
		text-align: start;
		vertical-align: top;
		border-block-end: 1px solid var(--color-border);
		overflow-wrap: anywhere;
	}
	thead {
		background: var(--color-surface-raised);
	}
	tbody tr:last-child > * {
		border-block-end: 0;
	}
	thead th:nth-child(2) {
		width: 110px;
	}
	tbody th {
		font-weight: 500;
	}
	ul {
		display: grid;
		gap: var(--space-2);
		list-style: none;
		padding: 0;
		margin: 0;
	}
	li a {
		min-width: 0;
	}
	td :global(button) {
		margin-block-start: var(--space-2);
	}
	@media (max-width: 639px) {
		th,
		td {
			padding: var(--space-2);
		}
		thead th:nth-child(2) {
			width: 90px;
		}
	}
</style>
