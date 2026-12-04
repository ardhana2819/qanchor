<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import { resolve } from '$app/paths';
	import type { PrdAnalysisSnapshot, PrdCaseProvenance } from '#lib/core/prd/contract.ts';
	import { storage } from '#lib/state/storage.svelte.ts';

	let { provenance }: { provenance: PrdCaseProvenance } = $props();

	let snapshot = $state.raw<PrdAnalysisSnapshot | null>(null);
	let loading = $state(true);

	$effect(() => {
		const id = provenance.analysisId;
		let active = true;
		loading = true;
		snapshot = null;
		void (async () => {
			try {
				const db = await storage.connect();
				const result = await db?.readPrdSnapshot(id);
				if (active && result?.ok) snapshot = result.value;
			} catch {
				if (active) snapshot = null;
			} finally {
				if (active) loading = false;
			}
		})();
		return () => {
			active = false;
		};
	});
</script>

<section aria-label={$uiText('PRD source', 'Sumber PRD')}>
	<h2>{$uiText('PRD source', 'Sumber PRD')}</h2>
	{#if loading}<p role="status">
			{$uiText('Loading reviewed requirements…', 'Memuat requirement yang sudah ditinjau…')}
		</p>
	{:else if !snapshot}<p>
			{$uiText(
				'Reviewed requirement wording is unavailable. The saved quotes are shown below.',
				'Requirement yang sudah ditinjau tidak tersedia. Kutipan yang tersimpan ditampilkan di bawah.'
			)}
		</p>
	{:else}
		<p>
			<a href={resolve(`/generate?analysis=${encodeURIComponent(snapshot.id)}`)}
				>{$uiText('Open PRD coverage', 'Buka Coverage PRD')}</a
			>
		</p>
	{/if}
	{#each provenance.sources as source, index (index)}
		<div>
			<p>
				<code>{source.requirementId}</code>
				{snapshot?.requirements.find((item) => item.id === source.requirementId)?.statement ?? ''}
			</p>
			<blockquote>{source.quote}</blockquote>
		</div>
	{/each}
</section>

<style>
	section {
		margin-block: var(--space-5);
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		overflow-wrap: anywhere;
	}
	h2 {
		margin: 0 0 var(--space-3);
		font-size: var(--text-lg);
	}
	p {
		margin-block: var(--space-2);
	}
	code {
		font-family: var(--font-mono);
	}
	blockquote {
		margin: 0;
		padding-inline-start: var(--space-3);
		border-inline-start: 2px solid var(--color-border-strong);
		white-space: pre-wrap;
	}
</style>
