<script lang="ts">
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

<section aria-label="PRD source">
	<h2>PRD source</h2>
	{#if loading}<p role="status">Loading reviewed requirements…</p>
	{:else if !snapshot}<p>
			Reviewed requirement wording is unavailable. The saved quotes are shown below.
		</p>
	{:else}
		<p>
			<a href={resolve(`/generate?analysis=${encodeURIComponent(snapshot.id)}`)}
				>Open PRD coverage</a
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
