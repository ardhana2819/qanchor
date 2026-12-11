<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import { onDestroy, onMount, tick } from 'svelte';
	import { explorerTxUrl, NETWORKS, networkById, type Network } from '#lib/config/networks.ts';
	import { parseTxHash, TX_HASH_FORMAT } from '#lib/core/tx/hash.ts';
	import { resolveEndpoint, type Endpoint } from '#lib/net/endpoint.ts';
	import { lookupTx } from '#lib/net/lookup.ts';
	import type { LookupError } from '#lib/net/request.ts';
	import { endpointOverrides } from '#lib/state/endpoints.svelte.ts';
	import { notify } from '#lib/state/notify.svelte.ts';
	import { readTabResult, writeTabResult } from '#lib/state/tab-result.ts';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Field from '#lib/ui/Field.svelte';
	import FormPanel from '#lib/ui/FormPanel.svelte';
	import Select from '#lib/ui/Select.svelte';
	import TextInput from '#lib/ui/TextInput.svelte';
	import { errorCopy, utc } from './present.ts';
	import { decodeLookup, encodeLookup, type LookupSnapshot } from './tab-lookup.ts';
	import TxResultView from './TxResultView.svelte';

	// Tx lookup (FR-040, FR-042, FR-043, design S-05). One lookup at a time (EC-024); leaving the
	// page aborts it (FR-040 AC-5, NFR-019); nothing is requested without a submit (AC-6).

	const NETWORK_OPTIONS = NETWORKS.map((n) => ({ value: n.id, label: n.name }));

	interface Query {
		network: Network;
		endpoint: Endpoint;
		hash: string;
	}

	type Outcome =
		| { kind: 'result'; network: Network; snapshot: LookupSnapshot }
		| { kind: 'error'; query: Query; error: LookupError };

	let networkId = $state('eth');
	let hashInput = $state('');
	let hashError: string | undefined = $state();
	let running = $state<Query | null>(null);
	let outcome = $state.raw<Outcome | null>(null);
	let outcomeBox: HTMLElement | undefined = $state();
	let resultHeading: HTMLHeadingElement | undefined = $state();

	const network = $derived(networkById(networkId) as Network);
	const parsedHash = $derived(parseTxHash(network.chain, hashInput));
	const explorerUrl = $derived(parsedHash.ok ? explorerTxUrl(network, parsedHash.value) : null);

	// Overrides are read once; a lookup waits for them so it never goes to a default by mistake.
	let overridesRead: Promise<void> = Promise.resolve();
	let controller: AbortController | null = null;
	let destroyed = false;

	onMount(() => {
		overridesRead = endpointOverrides.load();
		const snapshot = readTabResult('tx', decodeLookup);
		const previousNetwork = snapshot && networkById(snapshot.networkId);
		if (snapshot && previousNetwork) {
			networkId = snapshot.networkId;
			hashInput = snapshot.hash;
			outcome = { kind: 'result', network: previousNetwork, snapshot };
		}
	});

	onDestroy(() => {
		destroyed = true;
		controller?.abort();
	});

	async function run(query: Omit<Query, 'endpoint'>): Promise<void> {
		if (running) return;
		await overridesRead;
		if (destroyed || running) return;
		const endpoint = resolveEndpoint(query.network, endpointOverrides.list);
		const current: Query = { ...query, endpoint };
		running = current;
		controller = new AbortController();
		const result = await lookupTx(current.network, endpoint, current.hash, {
			signal: controller.signal
		});
		// After an abort (the page was left) nothing may change (FR-040 AC-5).
		if (destroyed || (!result.ok && result.error.code === 'aborted')) return;
		running = null;
		controller = null;
		if (result.ok) {
			const snapshot: LookupSnapshot = {
				networkId: current.network.id,
				hash: current.hash,
				checkedAt: Date.now(),
				endpoint: { host: endpoint.host, isOverride: endpoint.isOverride },
				tx: result.value
			};
			outcome = { kind: 'result', network: current.network, snapshot };
			writeTabResult('tx', encodeLookup(snapshot));
			return;
		}
		outcome = { kind: 'error', query: current, error: result.error };
		// Focus moves to the error so keyboard and screen-reader users land on it (AC-6).
		await tick();
		outcomeBox?.querySelector<HTMLElement>('[role="alert"]')?.focus();
	}

	function submit(event: SubmitEvent): void {
		event.preventDefault();
		if (!parsedHash.ok) {
			// Checked before any request (FR-040 AC-4).
			hashError =
				parsedHash.error === 'empty'
					? $uiText('Paste a transaction hash.', 'Tempel hash transaksi.')
					: TX_HASH_FORMAT[network.chain];
			return;
		}
		void run({ network, hash: parsedHash.value });
	}

	function retry(): void {
		if (outcome?.kind === 'error')
			void run({ network: outcome.query.network, hash: outcome.query.hash });
	}

	function clearResults(): void {
		outcome = null;
		writeTabResult('tx', null);
		resultHeading?.focus();
		notify.announce($uiText('Results cleared', 'Hasil dihapus'));
	}

	const shown = $derived(
		outcome?.kind === 'error'
			? errorCopy(outcome.error, outcome.query.network, outcome.query.endpoint)
			: null
	);
</script>

<FormPanel aria-label={$uiText('Lookup', 'Pencarian transaksi')} onsubmit={submit} novalidate>
	<div class="grid">
		<Field label={$uiText('Network', 'Jaringan')}>
			{#snippet children(control)}
				<Select
					{...control}
					options={NETWORK_OPTIONS}
					bind:value={networkId}
					onchange={() => (hashError = undefined)}
					data-testid="tx-network"
					data-tour="tx-network"
				/>
			{/snippet}
		</Field>
		<Field
			label={$uiText('Transaction hash', 'Hash transaksi')}
			hint={$uiText(
				'The network cannot be told from the hash, so pick it first.',
				'Hash tidak menunjukkan jaringannya. Pilih jaringan terlebih dahulu.'
			)}
			error={hashError}
		>
			{#snippet children(control)}
				<TextInput
					{...control}
					mono
					bind:value={hashInput}
					oninput={() => (hashError = undefined)}
					autocomplete="off"
					spellcheck={false}
					data-testid="tx-hash"
					data-tour="tx-hash"
				/>
			{/snippet}
		</Field>
	</div>

	{#snippet footer()}
		<span class="summary" aria-live="polite" data-testid="tx-progress">
			{#if running}{$uiText('Asking {1}…', 'Menghubungi {1}…', [running.endpoint.host])}{/if}
		</span>
		<span class="actions">
			{#if explorerUrl}
				<!-- An external page: resolve() is for the app's own routes. -->
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					class="explorer"
					href={explorerUrl}
					target="_blank"
					rel="noopener noreferrer"
					data-testid="tx-explorer"
				>
					{$uiText('Open in explorer', 'Buka di explorer')}<span class="visually-hidden">
						{$uiText('(opens in a new tab)', '(dibuka di tab baru)')}</span
					>
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/if}
			<Button
				type="submit"
				variant="primary"
				loading={running !== null}
				data-testid="tx-lookup"
				data-tour="tx-lookup"
			>
				{running ? $uiText('Looking up…', 'Mencari…') : $uiText('Look up', 'Cari transaksi')}
			</Button>
		</span>
	{/snippet}
</FormPanel>

<!-- Not a labelled region: with aria-labelledby here, an axe scan crashed Playwright's Firefox
	once the error callout had focus (T-040). The h2 still heads the section. -->
<section class="output" bind:this={outcomeBox}>
	<div class="result-heading">
		<h2 id="results" data-tour="tx-result" tabindex="-1" bind:this={resultHeading}>
			{$uiText('Result', 'Hasil')}
		</h2>
		<Button
			size="sm"
			variant="ghost"
			disabled={outcome === null || running !== null}
			onclick={clearResults}
		>
			{$uiText('Clear results', 'Hapus hasil')}
		</Button>
	</div>
	{#if outcome?.kind === 'error' && shown}
		<div data-testid="tx-error">
			<Callout variant="danger" title={$uiText('Lookup failed', 'Pencarian gagal')} role="alert">
				<p>{shown.text}</p>
				{#if shown.hint}<p>{shown.hint}</p>{/if}
				{#snippet action()}
					<Button size="sm" onclick={retry} loading={running !== null} data-testid="tx-retry">
						{$uiText('Retry', 'Coba lagi')}
					</Button>
				{/snippet}
			</Callout>
		</div>
	{:else if outcome?.kind === 'result'}
		<p class="summary checked" data-testid="tx-last-checked">
			{$uiText('Last checked {1}', 'Terakhir dicek {1}', [utc(outcome.snapshot.checkedAt)])}
		</p>
		<TxResultView
			tx={outcome.snapshot.tx}
			network={outcome.network}
			endpoint={outcome.snapshot.endpoint}
			hash={outcome.snapshot.hash}
		/>
	{:else}
		<EmptyState>
			{$uiText(
				'Paste a transaction hash to look it up. Nothing is requested until you submit.',
				'Tempel hash transaksi untuk mencarinya. Permintaan baru dikirim setelah kamu klik Cari transaksi.'
			)}
		</EmptyState>
	{/if}
</section>

<style>
	.grid {
		display: grid;
		grid-template-columns: 14rem minmax(0, 1fr);
		gap: var(--space-4);
	}

	.summary {
		color: var(--color-text-muted);
	}

	.actions {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}

	.explorer {
		color: var(--color-accent);
	}

	.output {
		margin-top: var(--space-8);
	}

	.result-heading {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--space-2);
		margin-bottom: var(--space-3);
	}

	h2 {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
		line-height: var(--leading-md);
	}

	p {
		margin: 0;
	}

	p + p {
		margin-top: var(--space-2);
	}

	.checked {
		margin-bottom: var(--space-3);
		font-size: var(--text-xs);
	}

	@media (max-width: 767px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
