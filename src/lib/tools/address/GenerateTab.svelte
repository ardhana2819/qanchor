<script lang="ts">
	import { resolve } from '$app/paths';
	import NextToolLink from '#lib/tools/learn/NextToolLink.svelte';
	import { uiLanguage, uiText } from '#lib/state/language.ts';
	import { onDestroy, onMount, tick } from 'svelte';
	import {
		CHAIN_NAMES,
		invalidVariantsFor,
		riskySamplesFor,
		type AddressRow,
		type RiskyId,
		type VariantId
	} from '#lib/core/chains/catalog.ts';
	import type { ChainId } from '#lib/core/chains/types.ts';
	import { notify } from '#lib/state/notify.svelte.ts';
	import { readTabResult, writeTabResult } from '#lib/state/tab-result.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import CheckboxGroup from '#lib/ui/CheckboxGroup.svelte';
	import CopyButton from '#lib/ui/CopyButton.svelte';
	import DataTable, { type Column } from '#lib/ui/DataTable.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Field from '#lib/ui/Field.svelte';
	import FormPanel from '#lib/ui/FormPanel.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import OutputToolbar from '#lib/ui/OutputToolbar.svelte';
	import Select from '#lib/ui/Select.svelte';
	import TextInput from '#lib/ui/TextInput.svelte';
	import {
		BITCOIN_NETWORKS,
		BITCOIN_TYPES,
		CHAIN_OPTIONS,
		countErrorMessage,
		parseCount,
		targetFor,
		visibleAddress,
		type BitcoinNetworkValue,
		type BitcoinTypeValue
	} from './form.ts';
	import { createAddressJobs } from './jobs.ts';
	import { decodeAddressBatch, type AddressBatch } from './tab-batch.ts';

	// Generate tab (FR-010 to FR-012, design S-02). The work runs in the address worker; this page
	// only sends the options and shows the rows (NFR-005).

	interface Row extends AddressRow {
		id: string;
		index: number;
	}

	let chain = $state<ChainId>('evm');
	let bitcoinType = $state<BitcoinTypeValue>('p2wpkh');
	let bitcoinNetwork = $state<BitcoinNetworkValue>('mainnet');
	let countText = $state('10');
	let invalid = $state<string[]>([]);
	let risky = $state<string[]>([]);

	const target = $derived(targetFor(chain, bitcoinType, bitcoinNetwork));
	const labels = $derived<Record<string, string>>({
		'Wrong EIP-55 checksum': $uiText('Wrong EIP-55 checksum', 'Checksum EIP-55 salah'),
		'Invalid character': $uiText('Invalid character', 'Karakter tidak valid'),
		'Wrong length': $uiText('Wrong length', 'Panjang salah'),
		'Corrupted checksum': $uiText('Corrupted checksum', 'Checksum diubah'),
		'Wrong network prefix': $uiText('Wrong network prefix', 'Awalan jaringan salah'),
		'Bech32/Bech32m mix-up': $uiText('Bech32/Bech32m mix-up', 'Pengodean Bech32/Bech32m tertukar'),
		'Mixed-case Bech32': $uiText('Mixed-case Bech32', 'Kapitalisasi Bech32 campur'),
		'Missing 0x prefix': $uiText('Missing 0x prefix', 'Tanpa awalan 0x'),
		'Look-alike from another chain': $uiText(
			'Look-alike from another chain',
			'Alamat serupa dari jaringan lain'
		),
		'Leading/trailing whitespace': $uiText(
			'Leading/trailing whitespace',
			'Spasi di awal atau akhir'
		),
		'Zero-width character': $uiText('Zero-width character', 'Karakter lebar nol'),
		'Empty string': $uiText('Empty string', 'String kosong'),
		'All-lowercase': $uiText('All-lowercase', 'Huruf kecil semua'),
		'Zero address': $uiText('Zero address', 'Alamat nol'),
		'Off-curve address': $uiText('Off-curve address', 'Alamat di luar kurva'),
		'EIP-55 checksum': $uiText('EIP-55 checksum', 'Checksum EIP-55'),
		'ed25519 public key': $uiText('ed25519 public key', 'Public key ed25519')
	});
	const labelFor = (label: string) => labels[label] ?? label;

	const invalidOptions = $derived(
		invalidVariantsFor(target).map(({ id, label }) => ({ value: id, label: labelFor(label) }))
	);
	const riskyOptions = $derived(
		riskySamplesFor(target).map(({ id, label }) => ({ value: id, label: labelFor(label) }))
	);
	// Only variants that apply to the current target count; others stay ticked but unused, so
	// switching back to the chain restores the choice.
	const selected = $derived([
		...invalid.filter((id) => invalidOptions.some((o) => o.value === id)),
		...risky.filter((id) => riskyOptions.some((o) => o.value === id))
	] as (VariantId | RiskyId)[]);
	const count = $derived(parseCount(countText));
	const countError = $derived(count === null ? countErrorMessage() : undefined);

	const jobs = createAddressJobs();
	let disposed = false;
	onDestroy(() => {
		disposed = true;
		jobs.dispose();
	});

	let batch = $state.raw<AddressBatch | null>(null);
	let generating = $state(false);
	let failure = $state<string | null>(null);
	let runs = $state(0);
	let output: HTMLElement | undefined = $state();
	let resultsHeading: HTMLHeadingElement | undefined = $state();
	const rows: Row[] = $derived(
		(batch?.rows ?? []).map((row) => ({ ...row, id: `${runs}-${row.index}` }))
	);
	const settingsChanged = $derived.by(() => {
		if (!batch) return false;
		if (JSON.stringify(target) !== JSON.stringify(batch.target)) return true;
		const settings = batch.settings;
		return (
			settings !== null &&
			(count !== settings.count ||
				selected.length !== settings.variants.length ||
				!selected.every((id) => settings.variants.includes(id)))
		);
	});
	const batchTarget = $derived(
		batch?.target.chain === 'bitcoin'
			? `Bitcoin · ${batch.target.type.toUpperCase()} · ${batch.target.network}`
			: batch
				? CHAIN_NAMES[batch.target.chain]
				: ''
	);

	onMount(() => {
		batch = readTabResult('address', decodeAddressBatch);
		if (!batch) return;
		chain = batch.target.chain;
		if (batch.target.chain === 'bitcoin') {
			bitcoinType = batch.target.type;
			bitcoinNetwork = batch.target.network;
		}
		if (!batch.settings) return;
		countText = String(batch.settings.count);
		const variants = batch.settings.variants;
		invalid = invalidVariantsFor(batch.target)
			.filter(({ id }) => variants.includes(id))
			.map(({ id }) => id);
		risky = riskySamplesFor(batch.target)
			.filter(({ id }) => variants.includes(id))
			.map(({ id }) => id);
	});

	const tally = $derived({
		valid: rows.filter((r) => r.validity === 'valid').length,
		invalid: rows.filter((r) => r.validity === 'invalid').length,
		risky: rows.filter((r) => r.validity === 'risky').length
	});

	async function generate(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (count === null || generating) return;
		generating = true;
		failure = null;
		const options = { target, count, variants: [...selected], language: $uiLanguage };
		try {
			const result = await jobs.generate(options);
			if (disposed) return;
			runs += 1;
			const generatedFor = options.target;
			batch = {
				rows: result.map((row, i) => ({ ...row, index: i + 1 })),
				target: generatedFor,
				settings: { count: options.count, variants: options.variants },
				filename:
					generatedFor.chain === 'bitcoin'
						? `addresses-bitcoin-${generatedFor.type}-${generatedFor.network}`
						: `addresses-${generatedFor.chain}`
			};
			writeTabResult('address', batch);
			notify.announce(
				$uiText('{1} {2} generated', '{1} {2} dihasilkan', [
					result.length,
					result.length === 1 ? 'address' : 'addresses'
				])
			);
		} catch (error) {
			failure = error instanceof Error ? error.message : String(error);
		} finally {
			generating = false;
		}
	}

	function clearResults(): void {
		batch = null;
		failure = null;
		writeTabResult('address', null);
		resultsHeading?.focus();
		notify.announce($uiText('Results cleared', 'Hasil dihapus'));
	}

	async function removeAddress(index: number, position: number): Promise<void> {
		if (!batch) return;
		const remaining = batch.rows.filter((row) => row.index !== index);
		batch = remaining.length ? { ...batch, rows: remaining } : null;
		writeTabResult('address', batch);
		notify.announce($uiText('Address {1} removed', 'Alamat {1} dihapus', [index]));
		await tick();
		const next = remaining[position] ?? remaining.at(-1);
		const control = next
			? output?.querySelector<HTMLButtonElement>(`[data-address-index="${next.index}"]`)
			: null;
		(control ?? resultsHeading)?.focus();
	}

	function plural(n: number, one: string, many: string): string {
		return `${n} ${n === 1 ? one : many}`;
	}

	const STATUS = $derived({
		valid: { variant: 'success', text: 'Valid' },
		invalid: { variant: 'danger', text: $uiText('Invalid', 'Tidak valid') },
		risky: { variant: 'warning', text: $uiText('Risky', 'Berisiko') }
	} as const);

	const columns: Column<Row>[] = $derived([
		{ key: 'index', label: '#', value: (row) => String(row.index), numeric: true },
		{
			key: 'address',
			label: $uiText('Address', 'Alamat'),
			value: (row) => visibleAddress(row.address),
			mono: true
		},
		{ key: 'status', label: 'Status', value: (row) => STATUS[row.validity].text, cell: status },
		{
			key: 'details',
			label: $uiText('Details', 'Detail'),
			value: (row) =>
				`${labelFor(row.label)}: ${$uiLanguage === 'id' ? (row.indonesianReason ?? row.reason) : row.reason}`,
			cell: details
		}
	]);
</script>

{#snippet status(row: Row)}
	<Badge variant={STATUS[row.validity].variant}>{STATUS[row.validity].text}</Badge>
{/snippet}

{#snippet details(row: Row)}
	<span class="variant">{labelFor(row.label)}</span>
	<span class="reason"
		>{$uiLanguage === 'id' ? (row.indonesianReason ?? row.reason) : row.reason}</span
	>
{/snippet}

<FormPanel aria-label={$uiText('Address options', 'Opsi alamat')} onsubmit={generate}>
	<div class="grid" data-tour="address-inputs">
		<Field label={$uiText('Chain', 'Jaringan')}>
			{#snippet children(control)}
				<Select {...control} options={CHAIN_OPTIONS} bind:value={chain} />
			{/snippet}
		</Field>
		{#if chain === 'bitcoin'}
			<Field
				label={$uiText('Address type', 'Jenis alamat')}
				hint={$uiText(
					'Bitcoin encodes each type differently.',
					'Bitcoin memakai encoding berbeda untuk setiap jenis.'
				)}
			>
				{#snippet children(control)}
					<Select {...control} options={BITCOIN_TYPES} bind:value={bitcoinType} />
				{/snippet}
			</Field>
			<Field
				label={$uiText('Network', 'Jaringan')}
				hint={$uiText(
					'Testnet addresses use other prefixes.',
					'Alamat testnet memakai awalan yang berbeda.'
				)}
			>
				{#snippet children(control)}
					<Select {...control} options={BITCOIN_NETWORKS} bind:value={bitcoinNetwork} />
				{/snippet}
			</Field>
		{:else}
			<Field
				label={$uiText('Address type', 'Jenis alamat')}
				hint={$uiText(
					'This chain has one address type.',
					'Chain ini hanya memiliki satu jenis alamat.'
				)}
			>
				{#snippet children(control)}
					<Select
						{...control}
						disabled
						options={[{ value: 'standard', label: 'Standard' }]}
						value="standard"
					/>
				{/snippet}
			</Field>
			<Field
				label={$uiText('Network', 'Jaringan')}
				hint={$uiText(
					'Same encoding on mainnet and testnet.',
					'Encoding sama pada mainnet dan testnet.'
				)}
			>
				{#snippet children(control)}
					<Select
						{...control}
						disabled
						options={[{ value: 'any', label: 'Any network' }]}
						value="any"
					/>
				{/snippet}
			</Field>
		{/if}
		<Field
			label={$uiText('Valid addresses', 'Alamat valid')}
			hint={$uiText('1 to 500', '1 sampai 500')}
			error={countError}
		>
			{#snippet children(control)}
				<TextInput
					{...control}
					inputmode="numeric"
					data-testid="address-count"
					bind:value={countText}
				/>
			{/snippet}
		</Field>
	</div>

	<div class="variants">
		<CheckboxGroup
			legend={$uiText('Invalid variants', 'Varian tidak valid')}
			options={invalidOptions}
			columns={2}
			bind:group={invalid}
		/>
		{#if riskyOptions.length > 0}
			<CheckboxGroup
				legend={$uiText('Valid but risky', 'Valid tetapi berisiko')}
				options={riskyOptions}
				bind:group={risky}
			/>
		{/if}
	</div>

	{#snippet footer()}
		<span class="summary">
			{#if count === null}
				{$uiText('Enter a count to generate.', 'Masukkan jumlah alamat yang ingin dibuat.')}
			{:else}
				{$uiText(
					'{1}: {2} plus one row per selected variant.',
					'{1}: {2} ditambah satu baris untuk setiap varian terpilih.',
					[
						plural(count + selected.length, 'row', 'rows'),
						plural(count, 'valid address', 'valid addresses')
					]
				)}
			{/if}
		</span>
		<Button
			type="submit"
			variant="primary"
			loading={generating}
			disabled={count === null}
			data-testid="address-generate"
		>
			{generating ? $uiText('Generating…', 'Sedang membuat…') : $uiText('Generate', 'Buat')}
		</Button>
	{/snippet}
</FormPanel>

<section class="output" aria-labelledby="results" bind:this={output}>
	<div class="results-head" data-tour="address-results">
		<h2 id="results" tabindex="-1" bind:this={resultsHeading}>{$uiText('Results', 'Hasil')}</h2>
		{#if rows.length > 0}
			<span class="tally" data-testid="address-tally">
				<Badge variant="success">{tally.valid} valid</Badge>
				{#if tally.invalid > 0}<Badge variant="danger"
						>{$uiText('{1} invalid', '{1} tidak valid', [tally.invalid])}</Badge
					>{/if}
				{#if tally.risky > 0}<Badge variant="warning"
						>{$uiText('{1} risky', '{1} berisiko', [tally.risky])}</Badge
					>{/if}
			</span>
		{/if}
	</div>

	{#if failure}
		<div class="failure" data-testid="address-error">
			<Callout
				variant="danger"
				title={$uiText('Generation failed', 'Gagal membuat data')}
				role="alert"
			>
				<p>{failure}</p>
			</Callout>
		</div>
	{/if}

	{#if batch && (batch.settings === null || settingsChanged)}
		<div class="failure" data-testid="address-result-context">
			{#if batch.settings === null && !settingsChanged}
				<Callout
					variant="info"
					title={$uiText('Saved addresses · {1}', 'Alamat tersimpan · {1}', [batchTarget])}
				>
					{$uiText(
						'These addresses came from an earlier generation. The original options are unavailable.',
						'Alamat ini berasal dari hasil sebelumnya. Opsi awalnya tidak tersedia.'
					)}
				</Callout>
			{:else}
				<Callout
					variant="warning"
					title={$uiText('Previous results · {1}', 'Hasil sebelumnya · {1}', [batchTarget])}
				>
					{$uiText(
						'Generate with the current options to copy or download matching addresses.',
						'Buat alamat dengan opsi saat ini agar bisa menyalin atau mengunduh hasil yang sesuai.'
					)}
				</Callout>
			{/if}
		</div>
	{/if}

	<OutputToolbar
		summary={rows.length > 0 ? plural(rows.length, 'address', 'addresses') : 'No addresses yet'}
		records={rows.map((row) => ({
			address: row.address,
			chain: row.chain,
			type: row.type,
			network: row.network,
			validity: row.validity === 'risky' ? 'valid-but-risky' : row.validity,
			variantId: row.variantId,
			reason: row.reason
		}))}
		fields={['address', 'chain', 'type', 'network', 'validity', 'variantId', 'reason']}
		filename={batch?.filename ?? 'addresses'}
		testIdPrefix="address"
		onclear={clearResults}
		clearDisabled={generating}
		exportDisabled={settingsChanged}
	/>
	{#if rows.length > 0}
		<DataTable
			caption={$uiText('Generated addresses', 'Alamat yang dihasilkan')}
			{columns}
			{rows}
			rowKey={(row) => row.id}
			rowTestId="address-result-row"
		>
			{#snippet actions(row, position)}
				<CopyButton
					label={$uiText('Copy address {1}', 'Salin alamat {1}', [row.index])}
					value={row.address}
					disabled={settingsChanged}
					size="sm"
					data-testid="address-copy"
				/>
				<IconButton
					label={$uiText('Remove address {1}', 'Hapus alamat {1}', [row.index])}
					size="sm"
					data-address-index={row.index}
					disabled={generating}
					onclick={() => void removeAddress(row.index, position)}
				>
					<Icon name="cross" size={16} />
				</IconButton>
			{/snippet}
		</DataTable>
		<NextToolLink
			href={resolve('/checklists/[slug]', { slug: 'network-mismatch' })}
			label={$uiText('Network mismatch checklist', 'Checklist jaringan tidak cocok')}
			hint={$uiText(
				'Test the selected network as well as the address format.',
				'Uji jaringan yang dipilih dan format alamatnya.'
			)}
		/>
	{:else}
		<EmptyState>
			{$uiText(
				'Pick a chain and a count, then generate. Add invalid variants for negative tests.',
				'Pilih chain dan jumlah, lalu klik Generate. Tambahkan varian tidak valid untuk negative test.'
			)}
		</EmptyState>
	{/if}
</section>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--space-4);
	}

	.variants {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: var(--space-6);
		margin-top: var(--space-6);
	}

	.summary {
		color: var(--color-text-muted);
	}

	.output {
		margin-top: var(--space-8);
	}

	.results-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
		margin-bottom: var(--space-3);
	}

	h2 {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
		line-height: var(--leading-md);
	}

	.tally {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.failure {
		margin-bottom: var(--space-4);
	}

	.variant {
		display: block;
	}

	.reason {
		display: block;
		color: var(--color-text-muted);
		font-size: var(--text-xs);
		line-height: var(--leading-xs);
	}

	@media (max-width: 1023px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.variants {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 639px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
