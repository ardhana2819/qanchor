<script lang="ts">
	import ToolHelp from '#lib/tools/learn/ToolHelp.svelte';
	import { uiLanguage, uiText } from '#lib/state/language.ts';
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import type { Stage } from '#lib/core/prd/contract.ts';
	import {
		createPrdDraft,
		currentAnalysis,
		currentCases,
		editPrdRequirement,
		importPrdResult,
		preparePrdPrompt,
		updatePrdSource
	} from '#lib/core/prd/draft.ts';
	import type { TestCase } from '#lib/core/qa/types.ts';
	import { TEXT_MAX } from '#lib/core/qa/validation.ts';
	import { createPrdFileJobs } from '#lib/workers/prd-file-jobs.ts';
	import { storage } from '#lib/state/storage.svelte.ts';
	import { SAVE_ERRORS } from '#lib/tools/cases/present.ts';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import Dialog from '#lib/ui/Dialog.svelte';
	import Field from '#lib/ui/Field.svelte';
	import FooterBar from '#lib/ui/FooterBar.svelte';
	import FormPanel from '#lib/ui/FormPanel.svelte';
	import Textarea from '#lib/ui/Textarea.svelte';
	import PrdHandoff from './PrdHandoff.svelte';
	import PrdCoverage from './PrdCoverage.svelte';
	import PrdResults from './PrdResults.svelte';
	import PrdSteps from './PrdSteps.svelte';
	import { fileImportMessage, importMessage } from './present.ts';

	let { autoGuide }: { autoGuide: boolean } = $props();

	type Step = 'source' | 'requirements' | 'cases' | 'coverage';
	const steps: readonly { id: Step; label: string }[] = $derived([
		{ id: 'source', label: $uiText('Source', 'Sumber') },
		{ id: 'requirements', label: $uiText('Requirements', 'Requirement') },
		{ id: 'cases', label: $uiText('Test cases', 'Test Cases') },
		{ id: 'coverage', label: 'Coverage' }
	]);
	const uid = $props.id();

	let draft = $state.raw(createPrdDraft(''));
	let ready = $state(false);
	let step = $state<Step>('source');
	let heading = $state<HTMLHeadingElement>();
	let analysisPaste = $state('');
	let casePaste = $state('');
	let analysisError = $state('');
	let caseError = $state('');
	let editing = $state<string | null>(null);
	let statement = $state('');
	let editError = $state('');
	let selected = $state<number[]>([]);
	let savedCases = $state.raw(new Map<string, TestCase>());
	let saving = $state(false);
	let saveError = $state('');
	let announcement = $state('');
	let savedCount = $state<number | null>(null);
	const saveAnnouncement = $derived(
		savedCount === null
			? ''
			: $uiText('Saved {1} test {2}.', '{1} test case disimpan.', [
					savedCount,
					savedCount === 1 ? 'case' : 'cases'
				])
	);
	let discardOpen = $state(false);
	let pendingNavigation: { url: string | URL; state?: App.PageState } | null = null;
	let leaving = false;
	const fileJobs = createPrdFileJobs();
	let fileInput = $state<HTMLInputElement>();
	let filePending = $state(false);
	let fileStatus = $state('');
	let fileError = $state('');
	let fileErrorBox = $state<HTMLDivElement>();
	let fileRevision = 0;

	const analysis = $derived(currentAnalysis(draft));
	const allCases = $derived(draft.cases?.value ?? []);
	const activeCases = $derived(currentCases(draft));
	const savedRows = $derived(allCases.map((_, index) => savedCases.get(caseIdentity(index))));
	const analysisPrompt = $derived(ready ? preparePrdPrompt(draft, 'analysis', $uiLanguage) : null);
	const casesPrompt = $derived(ready ? preparePrdPrompt(draft, 'cases', $uiLanguage) : null);
	const dirty = $derived(Boolean(draft.source || analysisPaste || casePaste));
	const canOpenCases = $derived(Boolean(analysis?.requirements.length || draft.cases));
	const disabledSteps: Record<Step, boolean> = $derived({
		source: saving,
		requirements: saving || !draft.analysis,
		cases: saving || !canOpenCases || editing !== null,
		coverage: saving || !analysis?.requirements.length || editing !== null
	});

	onMount(() => {
		draft = createPrdDraft(crypto.randomUUID());
		ready = true;
		return cancelFileImport;
	});

	beforeNavigate((nav) => {
		if (leaving || (!dirty && !saving)) return;
		nav.cancel();
		if (saving || nav.willUnload || !nav.to) return;
		pendingNavigation = { url: nav.to.url };
		discardOpen = true;
	});

	async function discard(): Promise<void> {
		if (!pendingNavigation) return;
		const { url, state } = pendingNavigation;
		pendingNavigation = null;
		leaving = true;
		discardOpen = false;
		cancelFileImport();
		try {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- SvelteKit supplied the resolved URL.
			await goto(url, { state });
		} finally {
			leaving = false;
		}
	}

	function startRun(ids: string[]): void {
		pendingNavigation = { url: resolve('/runs/new'), state: { runCaseIds: ids } };
		discardOpen = true;
	}

	async function go(next: Step): Promise<void> {
		if (step === 'source' && next !== 'source' && filePending) cancelFileImport();
		step = next;
		await tick();
		heading?.focus();
	}

	function changeSource(source: string): void {
		draft = updatePrdSource(draft, source);
		analysisError = '';
		editing = null;
	}

	function cancelFileImport(): void {
		fileJobs.cancel();
		fileRevision++;
		filePending = false;
		fileStatus = '';
		fileError = '';
	}

	function editSource(source: string): void {
		cancelFileImport();
		changeSource(source);
	}

	async function chooseFile(input: HTMLInputElement): Promise<void> {
		const file = input.files?.[0];
		if (!file) return;
		input.value = '';
		const revision = ++fileRevision;
		filePending = true;
		fileStatus = $uiText('Reading {1}…', 'Membaca {1}…', [file.name]);
		fileError = '';
		const result = await fileJobs.read(file);
		if (revision !== fileRevision || !result) return;
		filePending = false;
		if (result.ok) {
			changeSource(result.value);
			fileStatus = $uiText(
				'Read {1}. Review the extracted text below.',
				'{1} berhasil dibaca. Tinjau hasil ekstraksi di bawah.',
				[file.name]
			);
			return;
		}
		fileStatus = '';
		fileError = fileImportMessage(result.error, file.name);
		await tick();
		if (revision === fileRevision && !discardOpen) {
			fileErrorBox?.querySelector<HTMLElement>('[role="alert"]')?.focus();
		}
	}

	function accept(stage: Stage): void {
		const result = importPrdResult(draft, stage, stage === 'analysis' ? analysisPaste : casePaste);
		if (!result.ok) {
			if (stage === 'analysis') analysisError = importMessage(result.error);
			else caseError = importMessage(result.error);
			return;
		}
		draft = result.value;
		selected = [];
		saveError = '';
		if (stage === 'analysis') {
			analysisError = '';
			editing = null;
			announcement = $uiText('Imported {1} requirements.', '{1} requirement diimpor.', [
				analysis?.requirements.length ?? 0
			]);
			void go('requirements');
		} else {
			caseError = '';
			announcement = $uiText('Imported {1} test case drafts.', '{1} draf test case diimpor.', [
				activeCases?.length ?? 0
			]);
			void go('cases');
		}
	}

	function beginEdit(id: string, initial: string): void {
		editing = id;
		statement = initial;
		editError = '';
		void tick().then(() =>
			document.getElementById(`${uid}-edit-${id}`)?.querySelector('textarea')?.focus()
		);
	}

	function finishEdit(id: string): void {
		editing = null;
		editError = '';
		void tick().then(() => document.getElementById(`${uid}-edit-button-${id}`)?.focus());
	}

	function saveEdit(event: SubmitEvent, id: string): void {
		event.preventDefault();
		const result = editPrdRequirement(draft, id, statement);
		if (!result.ok) {
			editError =
				result.error.kind === 'statement-too-long'
					? $uiText('Use at most {1} characters.', 'Gunakan maksimal {1} karakter.', [
							TEXT_MAX.toLocaleString('en')
						])
					: $uiText('Enter a requirement statement.', 'Masukkan pernyataan requirement.');
			document.getElementById(`${uid}-edit-${id}`)?.querySelector('textarea')?.focus();
			return;
		}
		if (draft !== result.value) selected = [];
		draft = result.value;
		finishEdit(id);
	}

	async function focusRequirement(id: string): Promise<void> {
		await go('requirements');
		document.getElementById(`${uid}-${id}`)?.focus();
	}

	function select(index: number, checked: boolean): void {
		announcement = '';
		savedCount = null;
		selected = checked ? [...selected, index] : selected.filter((item) => item !== index);
	}

	function caseIdentity(index: number): string {
		return JSON.stringify([draft.cases?.revision, allCases[index]]);
	}

	async function save(): Promise<void> {
		if (saving || !activeCases || !selected.length) return;
		saving = true;
		saveError = '';
		announcement = '';
		savedCount = null;
		const indexes = [...selected];
		try {
			const db = await storage.connect();
			const result = await db?.savePrdCases(draft, indexes, Date.now());
			if (!result?.ok) {
				const error = result?.error ?? 'unavailable';
				saveError =
					error === 'invalid-selection'
						? $uiText(
								'Review the current draft and select eligible cases.',
								'Tinjau draf aktif dan pilih test case yang memenuhi syarat.'
							)
						: SAVE_ERRORS[error];
				return;
			}
			savedCases = new Map([
				...savedCases,
				...indexes.map((row, index) => [caseIdentity(row), result.value[index]] as const)
			]);
			selected = [];
			savedCount = new Set(result.value.map((item) => item.id)).size;
		} catch {
			saveError = SAVE_ERRORS.failed;
		} finally {
			saving = false;
		}
	}
</script>

<ToolHelp qa={`generate:${step}`} firstVisit={autoGuide && step === 'source'} />

<PrdSteps
	qaGuide
	label={$uiText('PRD generator steps', 'Tahapan Generate dari PRD')}
	steps={steps.map((item) => ({ ...item, disabled: disabledSteps[item.id] }))}
	current={step}
	onStep={go}
/>

<p class="visually-hidden" role="status">{saveAnnouncement || announcement}</p>

{#if step === 'source'}
	<h2 tabindex="-1" bind:this={heading}>{$uiText('Source', 'Sumber')}</h2>
	<div class="source-panel">
		<div class="source-input" data-qa-tour="prd-source">
			<div class="choose-file">
				<input
					type="file"
					accept=".pdf,.docx,.md,.markdown"
					aria-label={$uiText('PRD file', 'File PRD')}
					hidden
					bind:this={fileInput}
					onchange={(event) => chooseFile(event.currentTarget)}
				/>
				<Button
					disabled={!ready}
					aria-describedby={`${uid}-file-formats`}
					onclick={() => fileInput?.click()}>{$uiText('Choose file', 'Pilih file')}</Button
				>
				<span id={`${uid}-file-formats`}
					>{$uiText('PDF, DOCX, or Markdown', 'PDF, DOCX, atau Markdown')}</span
				>
			</div>
			<p class="file-status" class:visually-hidden={!fileStatus} role="status">{fileStatus}</p>
			{#if fileError}
				<div bind:this={fileErrorBox}>
					<Callout variant="danger" role="alert">{fileError}</Callout>
				</div>
			{/if}
			<Field
				label={$uiText('PRD text or Markdown', 'Teks PRD atau Markdown')}
				error={analysisPrompt && !analysisPrompt.ok && draft.source.trim()
					? importMessage(analysisPrompt.error)
					: undefined}
				hint={$uiText(
					'Paste or review the text you want to include in the prompt.',
					'Tempel atau tinjau teks yang ingin disertakan dalam prompt.'
				)}
			>
				{#snippet children(control)}
					<Textarea
						{...control}
						disabled={!ready}
						rows={7}
						grow
						value={draft.source}
						oninput={(event) => editSource(event.currentTarget.value)}
					/>
				{/snippet}
			</Field>
		</div>
		{#if draft.analysis && !analysis}
			<Callout
				variant="warning"
				title={$uiText('Analysis is out of date', 'Analisis sudah tidak sesuai')}
				>{$uiText(
					'Import a new analysis after changing the source.',
					'Impor analisis baru setelah mengubah sumber.'
				)}</Callout
			>
		{/if}
		<PrdHandoff
			stage="analysis"
			prompt={analysisPrompt?.ok ? analysisPrompt.value.text : ''}
			bind:value={analysisPaste}
			error={analysisError}
			disabled={!analysisPrompt?.ok}
			onImport={() => accept('analysis')}
		/>
	</div>
{:else if step === 'requirements'}
	<h2 tabindex="-1" bind:this={heading}>{$uiText('Requirements', 'Requirement')}</h2>
	{#if !analysis}
		<Callout
			variant="warning"
			title={$uiText('Requirements are out of date', 'Requirement sudah tidak sesuai')}
			>{$uiText(
				'Return to Source and import a new analysis.',
				'Kembali ke Sumber dan impor analisis baru.'
			)}</Callout
		>
	{/if}
	<div class="review">
		<ul class="requirements" data-qa-tour="prd-requirements">
			{#each draft.analysis?.value.requirements ?? [] as requirement (requirement.id)}
				<li id={`${uid}-${requirement.id}`} tabindex="-1">
					<code>{requirement.id}</code>
					<p>{requirement.statement}</p>
					<details>
						<summary>{$uiText('Source quote', 'Kutipan sumber')}</summary>
						<blockquote>{requirement.quote}</blockquote>
					</details>
					{#if editing === requirement.id && analysis}
						<FormPanel onsubmit={(event) => saveEdit(event, requirement.id)}>
							<Field
								label={$uiText('Edit {1} statement', 'Edit pernyataan {1}', [requirement.id])}
								error={editError}
							>
								{#snippet children(control)}
									<div id={`${uid}-edit-${requirement.id}`}>
										<Textarea {...control} bind:value={statement} rows={3} />
									</div>
								{/snippet}
							</Field>
							{#snippet footer()}
								<Button onclick={() => finishEdit(requirement.id)}
									>{$uiText('Cancel', 'Batal')}</Button
								>
								<Button type="submit" variant="primary"
									>{$uiText('Apply edit', 'Terapkan perubahan')}</Button
								>
							{/snippet}
						</FormPanel>
					{:else if analysis}
						<Button
							id={`${uid}-edit-button-${requirement.id}`}
							size="sm"
							variant="ghost"
							onclick={() => beginEdit(requirement.id, requirement.statement)}
							>Edit {requirement.id}</Button
						>
					{/if}
				</li>
			{:else}
				<li>
					{$uiText(
						'No requirements were found. Review the source and try another analysis.',
						'Tidak ada requirement yang ditemukan. Tinjau sumber dan coba analisis lagi.'
					)}
				</li>
			{/each}
		</ul>
		<aside data-qa-tour="prd-questions" aria-labelledby={`${uid}-questions`}>
			<h3 id={`${uid}-questions`}>{$uiText('PM questions', 'Pertanyaan untuk PM')}</h3>
			<ul>
				{#each draft.analysis?.value.questions ?? [] as question, index (index)}
					<li>
						<Button
							size="sm"
							variant="ghost"
							onclick={() => focusRequirement(question.requirementId)}
							>{question.requirementId}</Button
						>
						{question.question}
					</li>
				{:else}<li>
						{$uiText(
							'No PM questions in this analysis.',
							'Tidak ada pertanyaan untuk PM dalam analisis ini.'
						)}
					</li>{/each}
			</ul>
		</aside>
	</div>
	<FooterBar>
		{#snippet actions()}
			<Button onclick={() => go('source')}>{$uiText('Back to Source', 'Kembali ke Sumber')}</Button>
			<Button
				variant="primary"
				disabled={!analysis?.requirements.length || editing !== null}
				onclick={() => go('cases')}
				>{$uiText('Continue to test cases', 'Lanjut ke test case')}</Button
			>
		{/snippet}
	</FooterBar>
{:else if step === 'cases'}
	<h2 tabindex="-1" bind:this={heading}>{$uiText('Test cases', 'Test Cases')}</h2>
	{#if draft.cases && !activeCases}
		<Callout
			variant="warning"
			title={$uiText('Test cases are out of date', 'Test case sudah tidak sesuai')}
			>{$uiText(
				'Import test cases from the current prompt before saving.',
				'Impor test case dari prompt saat ini sebelum menyimpan.'
			)}</Callout
		>
	{/if}
	{#if casesPrompt?.ok}
		<PrdHandoff
			stage="cases"
			prompt={casesPrompt.value.text}
			bind:value={casePaste}
			error={caseError}
			disabled={saving}
			onImport={() => accept('cases')}
		/>
	{:else}
		<Callout variant="info"
			>{$uiText(
				'Review current requirements before preparing a test case prompt.',
				'Tinjau requirement terbaru sebelum menyiapkan prompt test case.'
			)}</Callout
		>
	{/if}
	{#if draft.cases}
		<div class="results" data-qa-tour="prd-case-results">
			{#if allCases.length}
				<PrdResults
					cases={allCases}
					saved={savedRows}
					{selected}
					disabled={!activeCases ||
						saving ||
						storage.status === 'unavailable' ||
						storage.status === 'outdated'}
					onSelect={select}
				/>
			{:else}<p>
					{$uiText(
						'No test case drafts were returned.',
						'Tidak ada draf test case yang dihasilkan.'
					)}
				</p>{/if}
			{#if storage.status === 'unavailable' || storage.status === 'outdated'}
				<Callout
					variant="warning"
					title={$uiText('Storage unavailable', 'Penyimpanan tidak tersedia')}
					>{$uiText(
						'Test cases cannot be saved in this tab. Keep the results or copy them before reloading.',
						'Test case tidak bisa disimpan di tab ini. Simpan hasil di tempat lain atau salin sebelum memuat ulang.'
					)}</Callout
				>
			{/if}
			{#if saveError}<Callout variant="danger" role="alert">{saveError}</Callout>{/if}
			<FooterBar>
				{#snippet status()}<span
						>{saveAnnouncement || $uiText('{1} selected', '{1} terpilih', [selected.length])}</span
					>{/snippet}
				{#snippet actions()}
					<Button
						variant="primary"
						loading={saving}
						disabled={!activeCases ||
							!selected.length ||
							storage.status === 'unavailable' ||
							storage.status === 'outdated'}
						onclick={save}
					>
						{saving
							? $uiText('Saving…', 'Menyimpan…')
							: $uiText('Save selected cases', 'Simpan test case terpilih')}
					</Button>
				{/snippet}
			</FooterBar>
		</div>
	{/if}
{:else}
	<h2 tabindex="-1" bind:this={heading} data-qa-tour="prd-coverage-heading">Coverage</h2>
	<PrdCoverage
		analysisId={activeCases ? draft.cases?.revision : undefined}
		draftAnalysis={analysis}
		onRun={startRun}
	/>
{/if}

<Dialog
	bind:open={discardOpen}
	title={$uiText('Discard this PRD draft?', 'Buang draf PRD ini?')}
	destructive
>
	<p>
		{$uiText(
			'The source text and unsaved review will be lost. Saved test cases will stay in Test cases.',
			'Teks sumber dan hasil review yang belum disimpan akan hilang. Test case yang sudah disimpan tetap tersedia di Test Cases.'
		)}
	</p>
	{#snippet actions()}
		<Button onclick={() => (discardOpen = false)}>{$uiText('Keep editing', 'Lanjut edit')}</Button>
		<Button variant="danger" onclick={discard}>{$uiText('Discard draft', 'Buang draf')}</Button>
	{/snippet}
</Dialog>

<style>
	h2 {
		margin: 0 0 var(--space-4);
		font-size: var(--text-lg);
	}
	h3 {
		margin: 0 0 var(--space-2);
		font-size: var(--text-md);
	}
	.source-input {
		display: grid;
		gap: var(--space-3);
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		box-shadow: var(--shadow-panel);
	}
	.choose-file {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
	.choose-file span,
	.file-status {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
	}
	.file-status {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.source-panel,
	.results {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
	}
	.results {
		margin-block-start: var(--space-5);
	}
	.review {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: var(--space-5);
		margin-block: var(--space-4);
	}
	.requirements,
	aside {
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
	}
	.requirements,
	aside ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.requirements li,
	aside {
		padding: var(--space-4);
		overflow-wrap: anywhere;
	}
	.requirements li + li,
	aside li + li {
		border-top: 1px solid var(--color-border);
	}
	.requirements p {
		margin-block: var(--space-1) var(--space-2);
	}
	aside li + li {
		margin-top: var(--space-2);
		padding-top: var(--space-2);
	}
	code {
		font-family: var(--font-mono);
		color: var(--color-text-muted);
	}
	summary {
		cursor: pointer;
		color: var(--color-text-muted);
	}
	blockquote {
		margin: var(--space-2) 0;
		padding-inline-start: var(--space-3);
		border-inline-start: 2px solid var(--color-border-strong);
		white-space: pre-wrap;
	}
	@media (width < 640px) {
		.review {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
