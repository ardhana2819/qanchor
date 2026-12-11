<script lang="ts">
	import { uiLanguage, uiText } from '#lib/state/language.ts';
	import { onDestroy, onMount } from 'svelte';
	import { isoDate } from '#lib/core/dummy/dates.ts';
	import type { NpwpFormat, PhoneFormat, Realism } from '#lib/core/dummy/fields.ts';
	import { GENERATOR_VERSION, randomSeed } from '#lib/core/dummy/random.ts';
	import type { DummyRow } from '#lib/core/dummy/rows.ts';
	import {
		ADULT_AGES,
		defaultSettings,
		FIELD_IDS,
		PRESETS,
		settingsErrors,
		type FieldId,
		type Scenario,
		type Settings
	} from '#lib/core/dummy/settings.ts';
	import { notify } from '#lib/state/notify.svelte.ts';
	import { readTabResult, writeTabResult } from '#lib/state/tab-result.ts';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import CheckboxGroup from '#lib/ui/CheckboxGroup.svelte';
	import CopyButton from '#lib/ui/CopyButton.svelte';
	import DataTable, { type Column } from '#lib/ui/DataTable.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Field from '#lib/ui/Field.svelte';
	import FormPanel from '#lib/ui/FormPanel.svelte';
	import Progress from '#lib/ui/Progress.svelte';
	import Select from '#lib/ui/Select.svelte';
	import TextInput from '#lib/ui/TextInput.svelte';
	import ExportBar from './ExportBar.svelte';
	import {
		FIELD_OPTIONS,
		formErrors,
		NPWP_FORMATS,
		parseIsoDate,
		parseWhole,
		PHONE_FORMATS,
		REALISM_OPTIONS,
		today,
		type DummyResult
	} from './form.ts';
	import { createDummyJobs } from './jobs.ts';
	import { decodeDummyBatch, type DummyBatch } from './tab-batch.ts';

	// Dummy data page (FR-080 to FR-084, design S-09). Rows are generated in the dummy worker; this
	// page holds the form, shows progress and the first 100 rows, and builds exports on demand.

	/** Rows rendered in the preview; exports always cover every row (FR-080 AC-4). */
	const PREVIEW_ROWS = 100;
	const NOTED: readonly Scenario[] = ['name-edge-cases', 'invalid-formats', 'duplicate-nik'];

	const defaults = defaultSettings(today());
	let preset = $state<Scenario | ''>('');
	let fields = $state<string[]>([...defaults.fields]);
	let countText = $state(String(defaults.count));
	let seedText = $state('');
	let phoneFormat = $state<PhoneFormat>(defaults.phoneFormat);
	let npwpFormat = $state<NpwpFormat>(defaults.npwpFormat);
	let realism = $state<Realism>(defaults.realism);
	let minAgeText = $state(String(ADULT_AGES.min));
	let maxAgeText = $state(String(ADULT_AGES.max));
	let asOfText = $state(isoDate(defaults.asOf));

	const presetCopy = $derived({
		kyc: [
			$uiText('KYC happy path', 'Alur normal KYC'),
			'Orang dewasa dengan NIK yang cocok dengan alamat, tanggal lahir, dan jenis kelamin.'
		],
		underage: [
			$uiText('Underage', 'Di bawah umur'),
			'Usia 10–16 tahun, di bawah usia minimum KTP (17 tahun).'
		],
		'name-edge-cases': [
			$uiText('Name edge cases', 'Edge case nama'),
			'Nama satu kata, nama dengan apostrof, nama sangat panjang, dan nama bergelar.'
		],
		'invalid-formats': [
			$uiText('Invalid formats', 'Format tidak valid'),
			'Satu NIK atau nomor telepon yang salah per baris, beserta alasannya, untuk pengujian negatif.'
		],
		'duplicate-nik': [
			$uiText('Duplicate NIK', 'NIK duplikat'),
			'Setiap baris genap memakai NIK dari baris sebelumnya untuk menguji aturan keunikan.'
		]
	});
	const presetOptions = $derived([
		{ value: '', label: $uiText('None', 'Tidak ada') },
		...PRESETS.map(({ id, label }) => ({
			value: id,
			label: $uiLanguage === 'id' ? presetCopy[id][0] : label
		}))
	]);
	const chosenPreset = $derived(PRESETS.find((p) => p.id === preset));

	const settings: Settings = $derived({
		fields: FIELD_IDS.filter((id) => fields.includes(id)),
		count: parseWhole(countText),
		phoneFormat,
		npwpFormat,
		realism,
		ages: { min: parseWhole(minAgeText), max: parseWhole(maxAgeText) },
		asOf: parseIsoDate(asOfText),
		scenario: preset === '' ? null : preset
	});
	const errors = $derived(formErrors(settingsErrors(settings)));
	const valid = $derived(Object.keys(errors).length === 0);

	/** A preset sets fields and options, which stay editable (FR-084 AC-1). */
	function choosePreset(value: string): void {
		const chosen = PRESETS.find((p) => p.id === value);
		preset = chosen ? chosen.id : '';
		if (!chosen) return;
		const applied = chosen.apply(settings);
		fields = [...applied.fields];
		realism = applied.realism;
		minAgeText = String(applied.ages.min);
		maxAgeText = String(applied.ages.max);
	}

	const jobs = createDummyJobs();
	let disposed = false;
	onDestroy(() => {
		disposed = true;
		jobs.dispose();
	});

	let result = $state.raw<DummyResult | null>(null);
	let batch = $state.raw<DummyBatch | null>(null);
	let progress = $state<{ done: number; total: number } | null>(null);
	let failure = $state<string | null>(null);
	let runs = $state(0);
	let restoring = $state(false);
	let resultsHeading: HTMLHeadingElement | undefined = $state();

	onMount(() => {
		batch = readTabResult('dummy', decodeDummyBatch);
		if (batch) void generateBatch(batch, true);
	});

	function generate(event: SubmitEvent): void {
		event.preventDefault();
		if (!valid || progress) return;
		void generateBatch({
			version: GENERATOR_VERSION,
			settings,
			seed: seedText.trim() === '' ? randomSeed() : seedText.trim(),
			language: $uiLanguage
		});
	}

	async function generateBatch(run: DummyBatch, restore = false): Promise<void> {
		failure = null;
		restoring = restore;
		progress = { done: 0, total: run.settings.count };
		try {
			const rows = await jobs.generate(
				run.settings,
				run.seed,
				(done, total) => {
					progress = { done, total };
				},
				run.language
			);
			if (disposed) return;
			result = { settings: run.settings, seed: run.seed, rows };
			runs += 1;
			if (!restore) {
				batch = run;
				// Store the seed and options instead of serializing up to 10,000 rows.
				writeTabResult('dummy', run);
			}
			notify.announce(
				restore
					? $uiText('{1} restored', '{1} dipulihkan', [count(rows.length)])
					: $uiText('{1} generated', '{1} dihasilkan', [count(rows.length)])
			);
		} catch (error) {
			failure = error instanceof Error ? error.message : String(error);
		} finally {
			progress = null;
		}
	}

	function clearResults(): void {
		result = null;
		batch = null;
		failure = null;
		writeTabResult('dummy', null);
		resultsHeading?.focus();
		notify.announce($uiText('Results cleared', 'Hasil dihapus'));
	}

	function count(n: number): string {
		return $uiText('{1} {2}', '{1} baris', [
			n.toLocaleString($uiLanguage === 'id' ? 'id-ID' : 'en-US'),
			n === 1 ? 'row' : 'rows'
		]);
	}

	interface PreviewRow extends DummyRow {
		key: string;
	}

	const preview = $derived(
		(result?.rows ?? [])
			.slice(0, PREVIEW_ROWS)
			.map((row) => ({ ...row, key: `${runs}-${row.number}` }))
	);

	const COLUMNS: Readonly<Record<FieldId, Column<PreviewRow>>> = $derived({
		name: { key: 'name', label: $uiText('Full name', 'Nama lengkap'), value: (r) => r.person.name },
		gender: {
			key: 'gender',
			label: $uiText('Gender', 'Jenis kelamin'),
			value: (r) =>
				r.person.gender === 'male' ? $uiText('male', 'laki-laki') : $uiText('female', 'perempuan')
		},
		birthDate: {
			key: 'birthDate',
			label: $uiText('Birth date', 'Tanggal lahir'),
			value: (r) => r.person.birthDate,
			mono: true
		},
		nik: { key: 'nik', label: 'NIK', value: (r) => r.person.nik, mono: true },
		npwp: { key: 'npwp', label: 'NPWP', value: (r) => r.person.npwp, mono: true },
		phone: {
			key: 'phone',
			label: $uiText('Phone', 'Nomor telepon'),
			value: (r) => r.person.phone,
			mono: true
		},
		address: {
			key: 'address',
			label: $uiText('Address', 'Alamat'),
			value: (r) => r.person.address.full
		},
		bank: {
			key: 'bank',
			label: $uiText('Bank account', 'Rekening bank'),
			value: (r) => `${r.person.bank.name} (${r.person.bank.code}) ${r.person.bank.account}`,
			cell: bank
		}
	});

	const columns = $derived.by(() => {
		if (!result) return [];
		const { fields: shown, scenario } = result.settings;
		const list: Column<PreviewRow>[] = [
			{ key: 'number', label: '#', value: (r) => String(r.number), numeric: true },
			...FIELD_IDS.filter((id) => shown.includes(id)).map((id) => COLUMNS[id])
		];
		if (scenario && NOTED.includes(scenario)) {
			list.push({
				key: 'note',
				label: $uiText('Note', 'Catatan'),
				value: (r) => ($uiLanguage === 'id' ? (r.indonesianNote ?? r.note) : r.note) ?? ''
			});
		}
		return list;
	});

	const negative = $derived(
		result?.settings.scenario
			? PRESETS.find((p) => p.id === result!.settings.scenario)!.negative
			: false
	);
</script>

{#snippet bank(row: PreviewRow)}
	<span class="bank">{row.person.bank.name} ({row.person.bank.code})</span>
	<span class="mono">{row.person.bank.account}</span>
{/snippet}

<FormPanel aria-label={$uiText('Dummy data options', 'Opsi dummy data')} onsubmit={generate}>
	<div class="grid">
		<Field
			label="Preset"
			hint={(chosenPreset &&
				($uiLanguage === 'id' ? presetCopy[chosenPreset.id][1] : chosenPreset.description)) ??
				$uiText(
					'Sets fields and options; you can still change them.',
					'Mengisi kolom dan opsi. Semua pilihan masih bisa diubah.'
				)}
		>
			{#snippet children(control)}
				<Select
					{...control}
					options={presetOptions}
					value={preset}
					data-testid="dummy-preset"
					onchange={(event) => choosePreset(event.currentTarget.value)}
				/>
			{/snippet}
		</Field>
		<Field
			label={$uiText('Rows', 'Jumlah baris')}
			hint={$uiText('1 to 10,000', '1 sampai 10.000')}
			error={errors.count}
		>
			{#snippet children(control)}
				<TextInput
					{...control}
					inputmode="numeric"
					data-testid="dummy-count"
					bind:value={countText}
				/>
			{/snippet}
		</Field>
		<Field
			label="Seed"
			hint={$uiText(
				'Same seed, same rows. Leave empty for a random one.',
				'Seed yang sama menghasilkan baris yang sama. Kosongkan untuk memakai seed acak.'
			)}
		>
			{#snippet children(control)}
				<TextInput {...control} mono data-testid="dummy-seed-input" bind:value={seedText} />
			{/snippet}
		</Field>
		<Field
			label={$uiText('Ages as of', 'Usia per tanggal')}
			hint={$uiText(
				'YYYY-MM-DD. Saved with the seed.',
				'YYYY-MM-DD. Tanggal disimpan bersama seed.'
			)}
			error={errors.asOf}
		>
			{#snippet children(control)}
				<TextInput {...control} mono data-testid="dummy-as-of" bind:value={asOfText} />
			{/snippet}
		</Field>
		<Field label={$uiText('Youngest age', 'Usia termuda')} error={errors.ages}>
			{#snippet children(control)}
				<TextInput
					{...control}
					inputmode="numeric"
					data-testid="dummy-min-age"
					bind:value={minAgeText}
				/>
			{/snippet}
		</Field>
		<Field label={$uiText('Oldest age', 'Usia tertua')}>
			{#snippet children(control)}
				<TextInput
					{...control}
					inputmode="numeric"
					aria-invalid={errors.ages ? 'true' : undefined}
					data-testid="dummy-max-age"
					bind:value={maxAgeText}
				/>
			{/snippet}
		</Field>
		<Field label={$uiText('Phone format', 'Format nomor telepon')}>
			{#snippet children(control)}
				<Select
					{...control}
					options={PHONE_FORMATS}
					data-testid="dummy-phone-format"
					bind:value={phoneFormat}
				/>
			{/snippet}
		</Field>
		<Field label={$uiText('NPWP format', 'Format NPWP')}>
			{#snippet children(control)}
				<Select
					{...control}
					options={NPWP_FORMATS}
					data-testid="dummy-npwp-format"
					bind:value={npwpFormat}
				/>
			{/snippet}
		</Field>
		<Field
			label={$uiText('Identifier realism', 'Format identitas')}
			hint={$uiText('For NIK and phone numbers.', 'Untuk NIK dan nomor telepon.')}
		>
			{#snippet children(control)}
				<Select
					{...control}
					options={REALISM_OPTIONS}
					data-testid="dummy-realism"
					bind:value={realism}
				/>
			{/snippet}
		</Field>
	</div>

	{#if realism === 'non-colliding'}
		<div class="note" data-testid="dummy-realism-note">
			<Callout
				variant="warning"
				title={$uiText(
					'Stricter validators may reject these',
					'Validator yang lebih ketat bisa me-reject data ini'
				)}
			>
				<p>
					{$uiText(
						'NIKs use province code 00 and phones use the unallocated prefixes 0801 to 0803 and 0805, so no real person has them. A validator that checks region codes or operator prefixes may reject them.',
						'NIK memakai kode provinsi 00 dan nomor telepon memakai awalan 0801 sampai 0803 serta 0805 yang belum dialokasikan. Nomor tersebut bukan milik orang sungguhan. Validator yang memeriksa kode wilayah atau awalan operator bisa me-reject data ini.'
					)}
				</p>
			</Callout>
		</div>
	{/if}

	<div class="fields">
		<CheckboxGroup
			legend={$uiText('Fields', 'Kolom')}
			options={FIELD_OPTIONS}
			columns={2}
			error={errors.fields}
			bind:group={fields}
		/>
	</div>

	{#snippet footer()}
		<span class="summary">
			{#if Number.isInteger(settings.count) && settings.count >= 1}
				{$uiText('{1} with {2} {3}.', '{1} dengan {2} {3}.', [
					count(settings.count),
					settings.fields.length,
					settings.fields.length === 1 ? 'field' : 'fields'
				])}
			{:else}
				{$uiText('Enter a row count to generate.', 'Masukkan jumlah baris yang ingin dibuat.')}
			{/if}
		</span>
		<Button
			type="submit"
			variant="primary"
			loading={progress !== null}
			disabled={!valid}
			data-testid="dummy-generate"
		>
			{progress ? $uiText('Generating…', 'Sedang membuat…') : $uiText('Generate', 'Buat')}
		</Button>
	{/snippet}
</FormPanel>

<section class="output" aria-labelledby="results">
	<h2 id="results" tabindex="-1" bind:this={resultsHeading}>{$uiText('Results', 'Hasil')}</h2>

	{#if failure}
		<div class="block" data-testid="dummy-error">
			<Callout
				variant="danger"
				title={restoring
					? $uiText('Could not restore results', 'Gagal memulihkan hasil')
					: $uiText('Generation failed', 'Gagal membuat data')}
				role="alert"
			>
				<p>{failure}</p>
			</Callout>
		</div>
	{/if}

	{#if progress}
		<div class="block">
			<Progress
				label={restoring
					? $uiText('Restoring {1}…', 'Sedang memulihkan {1}…', [count(progress.total)])
					: $uiText('Generating {1}…', 'Sedang membuat {1}…', [count(progress.total)])}
				value={progress.done}
				max={progress.total}
				data-testid="dummy-progress"
			/>
		</div>
	{/if}

	{#if result}
		<div class="block" data-testid="dummy-fake-note">
			<Callout variant="info">
				<p>
					{$uiText(
						'Fake data for testing only. These people, NIKs, and accounts are generated and do not exist.',
						'Data fiktif untuk pengujian. Orang, NIK, dan rekening ini dibuat oleh sistem.'
					)}
				</p>
			</Callout>
		</div>
		{#if negative}
			<div class="block" data-testid="dummy-negative-note">
				<Callout
					variant="warning"
					title={$uiText('Negative-test data', 'Data untuk negative test')}
				>
					<p>
						{$uiText(
							'Every row is deliberately invalid. The Note column says why.',
							'Setiap baris sengaja dibuat tidak valid. Kolom Catatan menjelaskan alasannya.'
						)}
					</p>
				</Callout>
			</div>
		{/if}
		<dl class="run">
			<div>
				<dt>Seed</dt>
				<dd>
					<code data-testid="dummy-seed">{result.seed}</code>
					<CopyButton label={$uiText('Copy seed', 'Salin seed')} value={result.seed} size="sm" />
				</dd>
			</div>
			<div>
				<dt>{$uiText('Ages as of', 'Usia per tanggal')}</dt>
				<dd><code data-testid="dummy-run-as-of">{isoDate(result.settings.asOf)}</code></dd>
			</div>
			<div>
				<dt>Generator</dt>
				<dd><code>v{GENERATOR_VERSION}</code></dd>
			</div>
		</dl>
	{/if}

	<ExportBar {result} onclear={clearResults} canClear={batch !== null && !progress} />

	{#if result && result.rows.length > 0}
		<p class="shown" data-testid="dummy-row-count">
			{#if result.rows.length > PREVIEW_ROWS}
				{$uiText('Showing the first {1} of {2}.', 'Menampilkan {1} pertama dari {2}.', [
					PREVIEW_ROWS,
					count(result.rows.length)
				])}
			{:else}
				{$uiText('Showing all {1}.', 'Menampilkan seluruh {1}.', [count(result.rows.length)])}
			{/if}
		</p>
		<DataTable
			caption={$uiText('Generated dummy data', 'Dummy data yang dihasilkan')}
			{columns}
			rows={preview}
			rowKey={(row) => row.key}
			rowTestId="dummy-preview-row"
		/>
	{:else if !progress}
		<EmptyState
			>{$uiText(
				'Choose fields and a row count, then generate.',
				'Pilih kolom dan jumlah baris, lalu klik Generate.'
			)}</EmptyState
		>
	{/if}
</section>

<p class="credit">
	{$uiText('Region data:', 'Data wilayah:')}
	<a href="https://github.com/cahyadsn/wilayah" rel="noreferrer">Cahya DSN</a>, MIT.
</p>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--space-4);
	}

	.note,
	.fields {
		margin-top: var(--space-6);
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

	.block {
		margin-bottom: var(--space-4);
	}

	.run {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-6);
		margin: 0 0 var(--space-4);
	}

	.run div {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	dt {
		color: var(--color-text-muted);
	}

	dd {
		display: flex;
		align-items: center;
		gap: var(--space-1);
		margin: 0;
	}

	code,
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-mono);
	}

	.bank {
		display: block;
	}

	.shown {
		margin: 0 0 var(--space-3);
		color: var(--color-text-muted);
	}

	.credit {
		margin: var(--space-8) 0 0;
		color: var(--color-text-subtle);
		font-size: var(--text-xs);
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
