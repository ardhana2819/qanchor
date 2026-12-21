<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import NextToolLink from '#lib/tools/learn/NextToolLink.svelte';
	import { uiLanguage, uiText } from '#lib/state/language.ts';
	import {
		generateAmountCases,
		type AmountCase,
		type AmountCases,
		type AmountParams
	} from '#lib/core/amount/cases.ts';
	import { notify } from '#lib/state/notify.svelte.ts';
	import { isRecord, readTabResult, writeTabResult } from '#lib/state/tab-result.ts';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import CopyButton from '#lib/ui/CopyButton.svelte';
	import DataTable, { type Column } from '#lib/ui/DataTable.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Field from '#lib/ui/Field.svelte';
	import FormPanel from '#lib/ui/FormPanel.svelte';
	import OutputToolbar from '#lib/ui/OutputToolbar.svelte';
	import Select from '#lib/ui/Select.svelte';
	import TextInput from '#lib/ui/TextInput.svelte';
	import {
		OPTIONAL_FIELDS,
		PRESET_OPTIONS,
		presetDecimals,
		readForm,
		type FormValues,
		type PresetId
	} from './form.ts';

	// Amount edge cases (FR-020 to FR-022, design S-03).

	interface Row extends AmountCase {
		id: string;
		index: number;
	}

	let preset = $state<PresetId>('custom');
	let values: FormValues = $state({ decimals: '', balance: '', fee: '', min: '', max: '' });
	type Result = AmountCases & { params: AmountParams; run: number };
	let result = $state.raw<Result | null>(null);
	let runs = 0;
	let resultsHeading: HTMLHeadingElement | undefined = $state();

	onMount(() => {
		const saved = readTabResult('amounts', (stored) => {
			if (
				!isRecord(stored) ||
				typeof stored.decimals !== 'string' ||
				typeof stored.balance !== 'string' ||
				typeof stored.fee !== 'string' ||
				typeof stored.min !== 'string' ||
				typeof stored.max !== 'string'
			)
				return null;
			const savedValues = {
				decimals: stored.decimals,
				balance: stored.balance,
				fee: stored.fee,
				min: stored.min,
				max: stored.max
			};
			const parsed = readForm(savedValues);
			if (!parsed.ok) return null;
			const savedPreset = PRESET_OPTIONS.find(({ value }) => value === stored.preset)?.value;
			return {
				values: savedValues,
				params: parsed.params,
				preset:
					savedPreset && presetDecimals(savedPreset) === parsed.params.decimals
						? savedPreset
						: ('custom' as const)
			};
		});
		if (!saved) return;
		values = saved.values;
		preset = saved.preset;
		result = { ...generateAmountCases(saved.params), params: saved.params, run: runs };
	});

	const form = $derived(readForm(values));
	const errors = $derived(form.ok ? {} : form.errors);
	const settingsChanged = $derived.by(() => {
		if (!result) return false;
		if (!form.ok) return true;
		const generated = result.params;
		const current = form.params;
		return (
			current.decimals !== generated.decimals ||
			OPTIONAL_FIELDS.some(({ key }) => current[key] !== generated[key])
		);
	});

	const displayed = $derived(
		result && ($uiLanguage === 'id' ? generateAmountCases(result.params, 'id') : result)
	);
	const categories = $derived({
		Decimals: $uiText('Decimals', 'Desimal'),
		Dust: 'Dust',
		Format: 'Format',
		'Comma vs dot': $uiText('Comma vs dot', 'Koma dan titik'),
		'Scientific notation': $uiText('Scientific notation', 'Notasi ilmiah'),
		'Balance and fee': $uiText('Balance and fee', 'Saldo dan biaya'),
		'Min and max': $uiText('Min and max', 'Minimum dan maksimum')
	});

	const rows: Row[] = $derived(
		(displayed?.cases ?? []).map((c, i) => ({ ...c, index: i + 1, id: `${result!.run}-${i}` }))
	);
	const omittedCount = $derived(
		(result?.omitted ?? []).reduce((sum, group) => sum + group.cases.length, 0)
	);

	// Spaces are invisible in a table cell, so they are shown as ␣. Copy and export keep the
	// literal string (FR-022 AC-1).
	const columns: Column<Row>[] = $derived([
		{ key: 'index', label: '#', value: (row) => String(row.index), numeric: true },
		{ key: 'input', label: 'Input', value: (row) => row.input.replaceAll(' ', '␣'), mono: true },
		{
			key: 'category',
			label: $uiText('Category', 'Kategori'),
			value: (row) => categories[row.category]
		},
		{ key: 'purpose', label: $uiText('Purpose', 'Tujuan'), value: (row) => row.purpose }
	]);

	function choosePreset(next: PresetId): void {
		preset = next;
		const decimals = presetDecimals(next);
		if (decimals !== null) values.decimals = String(decimals);
	}

	function onDecimalsInput(text: string): void {
		values.decimals = text;
		// A typed value that no longer matches the preset makes it a custom token.
		if (presetDecimals(preset) !== null && text.trim() !== String(presetDecimals(preset))) {
			preset = 'custom';
		}
	}

	function generate(event: SubmitEvent): void {
		event.preventDefault();
		if (!form.ok) return;
		runs += 1;
		result = { ...generateAmountCases(form.params), params: form.params, run: runs };
		writeTabResult('amounts', { ...$state.snapshot(values), preset });
		const n = result.cases.length;
		notify.announce($uiText('{1} generated', '{1} dihasilkan', [cases(n)]));
	}

	function clearResults(): void {
		result = null;
		writeTabResult('amounts', null);
		resultsHeading?.focus();
		notify.announce($uiText('Results cleared', 'Hasil dihapus'));
	}

	function cases(n: number): string {
		return $uiText('{1} {2}', '{1} kasus', [n, n === 1 ? 'case' : 'cases']);
	}
</script>

<FormPanel aria-label={$uiText('Token parameters', 'Parameter token')} onsubmit={generate}>
	<div class="grid">
		<Field label="Preset" hint={$uiText('Fills in the decimals.', 'Mengisi jumlah desimal.')}>
			{#snippet children(control)}
				<Select
					{...control}
					options={PRESET_OPTIONS}
					value={preset}
					data-testid="amounts-preset"
					onchange={(event) => choosePreset(event.currentTarget.value as PresetId)}
				/>
			{/snippet}
		</Field>
		<div data-amount-tour="decimals">
			<Field
				label={$uiText('Decimals', 'Desimal')}
				hint={$uiText('Whole number from 0 to 36.', 'Bilangan bulat dari 0 sampai 36.')}
				error={errors.decimals}
			>
				{#snippet children(control)}
					<TextInput
						{...control}
						inputmode="numeric"
						data-testid="amounts-decimals"
						value={values.decimals}
						oninput={(event) => onDecimalsInput(event.currentTarget.value)}
					/>
				{/snippet}
			</Field>
		</div>
	</div>
	<div class="grid optional">
		{#each OPTIONAL_FIELDS as field (field.key)}
			<div data-amount-tour={field.key === 'min' || field.key === 'max' ? 'limits' : undefined}>
				<Field
					label={field.label}
					hint={$uiText('Optional, in token units.', 'Opsional, dalam satuan token.')}
					error={errors[field.key]}
				>
					{#snippet children(control)}
						<TextInput
							{...control}
							mono
							inputmode="decimal"
							data-testid="amounts-{field.key}"
							bind:value={values[field.key]}
						/>
					{/snippet}
				</Field>
			</div>
		{/each}
	</div>
	{#snippet footer()}
		<span class="summary">
			{form.ok
				? $uiText('Decimals {1}', 'Desimal {1}', [form.params.decimals])
				: $uiText('Enter the decimals to generate.', 'Masukkan jumlah desimal untuk membuat data.')}
		</span>
		<Button
			type="submit"
			variant="primary"
			disabled={!form.ok}
			data-testid="amounts-generate"
			data-amount-tour="generate"
		>
			{$uiText('Generate', 'Buat')}
		</Button>
	{/snippet}
</FormPanel>

<section class="output" aria-labelledby="results">
	<h2 id="results" data-amount-tour="results" tabindex="-1" bind:this={resultsHeading}>
		{$uiText('Results', 'Hasil')}
	</h2>

	{#if settingsChanged}
		<div class="omitted" data-testid="amounts-previous-results">
			<Callout variant="warning" title={$uiText('Previous results', 'Hasil sebelumnya')}>
				{$uiText(
					'Generate with the current inputs to copy or download matching cases.',
					'Buat kasus dengan input saat ini agar bisa menyalin atau mengunduh hasil yang sesuai.'
				)}
			</Callout>
		</div>
	{/if}

	{#if result && result.omitted.length > 0}
		<div class="omitted" data-testid="amounts-omitted">
			<Callout variant="info" title={$uiText('{1} omitted', '{1} dilewati', [cases(omittedCount)])}>
				<ul>
					{#each displayed?.omitted ?? [] as group (group.cases.join())}
						<li>{group.cases.join(', ')}: {group.reason}</li>
					{/each}
				</ul>
			</Callout>
		</div>
	{/if}

	<OutputToolbar
		summary={result ? cases(rows.length) : $uiText('No cases yet', 'Belum ada kasus')}
		records={result?.cases.map((row) => ({ ...row })) ?? []}
		fields={['input', 'category', 'purpose']}
		filename={result ? `amount-cases-d${result.params.decimals}` : 'amount-cases'}
		testIdPrefix="amounts"
		onclear={clearResults}
		exportDisabled={settingsChanged}
	/>
	{#if rows.length > 0}
		<DataTable
			caption={$uiText('Edge-case amounts', 'Nominal edge case')}
			{columns}
			{rows}
			rowKey={(row) => row.id}
			rowTestId="amounts-result-row"
		>
			{#snippet actions(row)}
				<CopyButton
					label={$uiText('Copy input {1}', 'Salin input {1}', [row.index])}
					value={row.input}
					disabled={settingsChanged}
					size="sm"
					data-testid="amounts-copy"
				/>
			{/snippet}
		</DataTable>
		<NextToolLink
			href={resolve('/cases/new')}
			label={$uiText('Create a test case', 'Buat test case')}
			hint={$uiText(
				'Save a useful input and its expected result for the next run.',
				'Simpan input yang berguna dan expected result-nya untuk run berikutnya.'
			)}
		/>
	{:else}
		<EmptyState
			>{$uiText(
				"Enter the token's decimals to generate edge-case amounts.",
				'Masukkan jumlah desimal token untuk membuat nominal edge case.'
			)}</EmptyState
		>
	{/if}
</section>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--space-4);
	}

	.optional {
		margin-top: var(--space-4);
	}

	.summary {
		color: var(--color-text-muted);
	}

	.output {
		margin-top: var(--space-8);
	}

	h2 {
		margin: 0 0 var(--space-3);
		font-size: var(--text-md);
		font-weight: 600;
		line-height: var(--leading-md);
	}

	.omitted {
		margin-bottom: var(--space-4);
	}

	ul {
		margin: var(--space-1) 0 0;
		padding-left: var(--space-4);
	}

	@media (max-width: 1023px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 639px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
