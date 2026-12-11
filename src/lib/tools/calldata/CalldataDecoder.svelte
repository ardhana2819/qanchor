<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve as resolvePath } from '$app/paths';
	import NextToolLink from '#lib/tools/learn/NextToolLink.svelte';
	import { uiText } from '#lib/state/language.ts';
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import {
		dataWords,
		decodeCall,
		splitCalldata,
		type DataWord,
		type DecodeError,
		type DecodedCall
	} from '#lib/core/abi/decode.ts';
	import { functionSignature, parseAbiOrSignature } from '#lib/core/abi/parse.ts';
	import { builtinFunction } from '#lib/core/abi/selectors.ts';
	import { notify } from '#lib/state/notify.svelte.ts';
	import { isRecord, readTabResult, writeTabResult } from '#lib/state/tab-result.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import CopyButton from '#lib/ui/CopyButton.svelte';
	import DataTable, { type Column } from '#lib/ui/DataTable.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Field from '#lib/ui/Field.svelte';
	import FormPanel from '#lib/ui/FormPanel.svelte';
	import Textarea from '#lib/ui/Textarea.svelte';
	import {
		argumentRows,
		CALLDATA_COPY,
		decodeErrorCopy,
		extraBytesCopy,
		type ArgumentRow
	} from './present.ts';

	// Calldata decoder (FR-050 to FR-053, design S-06). Everything runs in this page: an unknown
	// selector is shown as raw words and never looked up online (FR-051 AC-2, EC-015).

	type Outcome =
		| {
				kind: 'decoded';
				call: DecodedCall;
				source: 'abi' | 'signature' | { standards: string; note?: string };
		  }
		| { kind: 'no-selector' }
		| { kind: 'unknown'; selector: string; words: DataWord[] }
		| { kind: 'error'; error: DecodeError };

	let calldataInput = $state('');
	let abiInput = $state('');
	let calldataError: string | undefined = $state();
	let abiError: string | undefined = $state();
	let outcome = $state<Outcome | null>(null);
	/** Bumped on every decode, so the table replays its enter animation for a new result. */
	let run = $state(0);
	let form: HTMLElement | undefined = $state();
	let output: HTMLElement | undefined = $state();
	let resultHeading: HTMLHeadingElement | undefined = $state();

	onMount(() => {
		// Hand-off from tx lookup (FR-053): the input arrives in history state, not in the URL.
		const handed = page.state.calldata;
		if (handed) {
			const destination = page.url.href;
			calldataInput = handed;
			void decode();
			// Consume the hand-off so it cannot restore an older result after Clear or another decode.
			void tick().then(() => {
				if (page.url.href === destination && page.state.calldata === handed) {
					// eslint-disable-next-line svelte/no-navigation-without-resolve -- replace the current app URL
					return goto(destination, {
						shallow: true,
						replace: true,
						state: { ...page.state, calldata: undefined }
					});
				}
			});
			return;
		}
		const saved = readTabResult('calldata', (value) =>
			isRecord(value) && typeof value.calldata === 'string' && typeof value.abi === 'string'
				? { calldata: value.calldata, abi: value.abi }
				: null
		);
		if (saved) {
			calldataInput = saved.calldata;
			abiInput = saved.abi;
			void decode(true);
		}
	});

	async function decode(restoring = false): Promise<void> {
		const calldata = splitCalldata(calldataInput);
		calldataError = undefined;
		abiError = undefined;
		if (!calldata.ok && calldata.error !== 'no-selector') {
			calldataError = calldata.error === 'empty' ? CALLDATA_COPY.empty : CALLDATA_COPY.format;
		}
		const abi = abiInput.trim() === '' ? null : parseAbiOrSignature(abiInput, $uiText);
		if (abi && !abi.ok) abiError = abi.error;
		if (calldataError || abiError) {
			// Nothing is decoded while an input is invalid (FR-052 AC-1, AC-5).
			outcome = null;
			if (!restoring) writeTabResult('calldata', null);
			if (restoring) return;
			await tick();
			form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		run++;
		outcome = resolve(calldata, abi);
		if (!restoring) {
			writeTabResult(
				'calldata',
				outcome.kind === 'error' ? null : { calldata: calldataInput, abi: abiInput }
			);
		}
		if (outcome.kind === 'error') {
			if (restoring) return;
			await tick();
			output?.querySelector<HTMLElement>('[role="alert"]')?.focus();
		}
	}

	function resolve(
		calldata: ReturnType<typeof splitCalldata>,
		abi: ReturnType<typeof parseAbiOrSignature> | null
	): Outcome {
		if (!calldata.ok) return { kind: 'no-selector' };
		if (abi?.ok) {
			const decoded = decodeCall(abi.value, calldata.value);
			const source = /^[[{]/.test(abiInput.trim()) ? 'abi' : 'signature';
			return decoded.ok
				? { kind: 'decoded', call: decoded.value, source }
				: { kind: 'error', error: decoded.error };
		}
		const builtin = builtinFunction(calldata.value.selector);
		if (!builtin) {
			return {
				kind: 'unknown',
				selector: calldata.value.selector,
				words: dataWords(calldata.value.data)
			};
		}
		const decoded = decodeCall([builtin.fn], calldata.value);
		return decoded.ok
			? {
					kind: 'decoded',
					call: decoded.value,
					source: { standards: builtin.standards, note: builtin.note }
				}
			: { kind: 'error', error: decoded.error };
	}

	function submit(event: SubmitEvent): void {
		event.preventDefault();
		void decode();
	}

	function clearResults(): void {
		outcome = null;
		writeTabResult('calldata', null);
		resultHeading?.focus();
		notify.announce($uiText('Results cleared', 'Hasil dihapus'));
	}

	const rows = $derived(
		outcome?.kind === 'decoded' ? argumentRows(outcome.call.fn.inputs, outcome.call.args) : []
	);

	const argumentColumns: Column<ArgumentRow>[] = $derived([
		{ key: 'index', label: '#', value: (row) => String(row.index), numeric: true },
		{ key: 'name', label: $uiText('Name', 'Nama'), value: (row) => row.name, mono: true },
		{ key: 'type', label: $uiText('Type', 'Jenis'), value: (row) => row.type, mono: true },
		{ key: 'value', label: $uiText('Value', 'Nilai'), value: (row) => row.value, mono: true }
	]);

	const wordColumns: Column<DataWord & { index: number }>[] = [
		{ key: 'index', label: '#', value: (row) => String(row.index), numeric: true },
		{
			key: 'offset',
			label: 'Offset',
			value: (row) => `0x${row.offset.toString(16).padStart(2, '0')}`,
			mono: true
		},
		{ key: 'word', label: 'Word', value: (row) => row.hex, mono: true }
	];
</script>

<div bind:this={form}>
	<FormPanel aria-label="Decoder" onsubmit={submit} novalidate>
		<div class="fields">
			<Field
				label="Calldata"
				hint={$uiText(
					'Hex input data of an EVM transaction, with or without 0x.',
					'Data input heksadesimal transaksi EVM, dengan atau tanpa 0x.'
				)}
				error={calldataError}
			>
				{#snippet children(control)}
					<Textarea
						{...control}
						mono
						rows={5}
						bind:value={calldataInput}
						oninput={() => (calldataError = undefined)}
						data-testid="calldata-input"
						data-tour="calldata-input"
					/>
				{/snippet}
			</Field>
			<Field
				label={$uiText('ABI or signature (optional)', 'ABI atau signature (opsional)')}
				hint={$uiText(
					'A signature such as transfer(address,uint256), or a JSON ABI. Without one, the built-in list of ERC-20, ERC-721, and ERC-1155 transfers and approvals is used.',
					'Gunakan signature seperti transfer(address,uint256) atau ABI JSON. Jika kosong, QAnchor memakai daftar transfer dan approval ERC-20, ERC-721, dan ERC-1155 bawaan.'
				)}
				error={abiError}
			>
				{#snippet children(control)}
					<Textarea
						{...control}
						mono
						rows={4}
						bind:value={abiInput}
						oninput={() => (abiError = undefined)}
						data-testid="calldata-abi"
						data-tour="calldata-abi"
					/>
				{/snippet}
			</Field>
		</div>

		{#snippet footer()}
			<span class="summary"
				>{$uiText(
					'Ctrl+Enter (⌘+Enter on Mac) decodes from either field.',
					'Ctrl+Enter (⌘+Enter di Mac) menjalankan decode dari kedua kolom.'
				)}</span
			>
			<Button
				type="submit"
				variant="primary"
				data-testid="calldata-decode"
				data-tour="calldata-decode">Decode</Button
			>
		{/snippet}
	</FormPanel>
</div>

<!-- Not a labelled region, like tx lookup: see the note there (T-040). -->
<section class="output" bind:this={output}>
	<div class="result-heading">
		<h2 data-tour="calldata-result" tabindex="-1" bind:this={resultHeading}>
			{$uiText('Result', 'Hasil')}
		</h2>
		<Button size="sm" variant="ghost" disabled={outcome === null} onclick={clearResults}>
			{$uiText('Clear results', 'Hapus hasil')}
		</Button>
	</div>
	{#if outcome === null}
		<EmptyState>
			{$uiText(
				'Paste calldata to decode it. Add an ABI or a signature for functions outside the built-in list.',
				'Tempel calldata untuk menjalankan decode. Tambahkan ABI atau signature untuk fungsi di luar daftar bawaan.'
			)}
		</EmptyState>
	{:else if outcome.kind === 'no-selector'}
		<div data-testid="calldata-no-selector">
			<Callout variant="info">{CALLDATA_COPY.noSelector}</Callout>
		</div>
	{:else if outcome.kind === 'error'}
		{@const copy = decodeErrorCopy(outcome.error)}
		<div data-testid="calldata-error">
			<Callout variant="danger" title={copy.title} role="alert">{copy.text}</Callout>
		</div>
	{:else if outcome.kind === 'unknown'}
		<div class="stack" data-testid="calldata-unknown">
			<Callout variant="info" title={$uiText('Unknown selector', 'Selector tidak dikenal')}>
				<span class="mono">{outcome.selector}</span>
				{$uiText(
					'is not in the built-in list, and no online lookup is made. Add an ABI or a signature to decode the arguments.',
					'tidak ada dalam daftar bawaan. Tambahkan ABI atau signature untuk menampilkan argumennya. Pencarian online tidak digunakan.'
				)}
			</Callout>
			<dl class="facts">
				<div>
					<dt>Selector</dt>
					<dd class="mono">{outcome.selector}</dd>
				</div>
				<div>
					<dt>{$uiText('Argument data', 'Data argumen')}</dt>
					<dd>{$uiText('{1} words', '{1} word', [outcome.words.length])}</dd>
				</div>
			</dl>
			{#if outcome.words.length > 0}
				{#key run}
					<DataTable
						caption={$uiText('Argument data in 32-byte words', 'Data argumen dalam word 32 byte')}
						columns={wordColumns}
						rows={outcome.words.map((word, i) => ({ ...word, index: i + 1 }))}
						rowKey={(row) => String(row.index)}
						rowTestId="calldata-word-row"
					>
						{#snippet actions(row)}
							<CopyButton
								label={$uiText('Copy word {1}', 'Salin word {1}', [row.index])}
								value={row.hex}
								size="sm"
							/>
						{/snippet}
					</DataTable>
				{/key}
			{/if}
		</div>
	{:else}
		{@const call = outcome.call}
		{@const signature = functionSignature(call.fn)}
		{@const source = outcome.source}
		<div class="stack" data-testid="calldata-result">
			<div class="function">
				<span class="mono signature" data-testid="calldata-signature">{signature}</span>
				<CopyButton
					label={$uiText('Copy signature', 'Salin signature')}
					value={signature}
					size="sm"
				/>
				<Badge variant="neutral">
					{source === 'abi'
						? $uiText('Your ABI', 'ABI milikmu')
						: source === 'signature'
							? $uiText('Your signature', 'Signature milikmu')
							: $uiText('Built-in · {1}', 'Bawaan · {1}', [source.standards])}
				</Badge>
			</div>
			<dl class="facts">
				<div>
					<dt>{$uiText('Function', 'Fungsi')}</dt>
					<dd data-testid="calldata-function">{call.fn.name}</dd>
				</div>
				<div>
					<dt>Selector</dt>
					<dd class="mono" data-testid="calldata-selector">{call.selector}</dd>
				</div>
				<div>
					<dt>{$uiText('Arguments', 'Argumen')}</dt>
					<dd>{call.args.length}</dd>
				</div>
			</dl>
			{#if typeof source === 'object' && source.note}
				<Callout variant="info"
					>{$uiText(source.note, 'Pada ERC-721, argumen terakhir berisi ID token.')}</Callout
				>
			{/if}
			{#if call.extraBytes > 0}
				<div data-testid="calldata-extra">
					<Callout variant="warning">{extraBytesCopy(call.extraBytes)}</Callout>
				</div>
			{/if}
			{#if rows.length > 0}
				{#key run}
					<DataTable
						caption={$uiText('Arguments', 'Argumen')}
						columns={argumentColumns}
						{rows}
						rowKey={(row) => row.key}
						rowTestId="calldata-arg-row"
					>
						{#snippet actions(row)}
							<CopyButton
								label={$uiText('Copy {1}', 'Salin {1}', [row.name || `argument ${row.index}`])}
								value={row.value}
								size="sm"
							/>
						{/snippet}
					</DataTable>
				{/key}
			{:else}
				<p class="muted">
					{$uiText('This function takes no arguments.', 'Fungsi ini tidak menerima argumen.')}
				</p>
			{/if}
			{#if signature === 'transfer(address,uint256)'}
				<NextToolLink
					href={resolvePath('/units')}
					label={$uiText('Unit converter', 'Konversi satuan')}
					hint={$uiText(
						'For an ERC-20 transfer, convert the raw amount with the token’s decimals.',
						'Untuk transfer ERC-20, konversi nominal mentah memakai jumlah desimal token.'
					)}
				/>
			{/if}
		</div>
	{/if}
</section>

<style>
	.fields {
		display: grid;
		gap: var(--space-4);
	}

	.summary,
	.muted {
		color: var(--color-text-muted);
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

	.stack {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	.function {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}

	.signature {
		overflow-wrap: anywhere;
	}

	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-mono);
	}

	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-8);
		margin: 0;
	}

	.facts dt {
		color: var(--color-text-muted);
		font-size: var(--text-xs);
	}

	.facts dd {
		margin: 0;
	}

	p {
		margin: 0;
	}
</style>
