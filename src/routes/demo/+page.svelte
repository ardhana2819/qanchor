<script lang="ts">
	import { uiLanguage, uiText } from '#lib/state/language.ts';
	import type { UiLanguage } from '#lib/core/i18n/language.ts';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { coverageRows } from '#lib/core/prd/coverage.ts';
	import { loadWithdrawalDemo } from '#lib/core/prd/demo-withdrawal.ts';
	import { snapshotsForRun } from '#lib/core/qa/run.ts';
	import { DEFAULT_PRIORITY, type CaseSnapshot, type TestCase } from '#lib/core/qa/types.ts';
	import PrdResults from '#lib/tools/generate/PrdResults.svelte';
	import PrdSteps from '#lib/tools/generate/PrdSteps.svelte';
	import { selectedText } from '#lib/tools/runs/present.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Callout from '#lib/ui/Callout.svelte';
	import FooterBar from '#lib/ui/FooterBar.svelte';

	const labels = $derived({
		source: $uiText('Source', 'Sumber'),
		requirements: $uiText('Requirements', 'Requirement'),
		cases: $uiText('Test cases', 'Test Cases'),
		coverage: 'Coverage',
		run: $uiText('Demo run', 'Run demo')
	});
	type Step = keyof typeof labels;
	const stepIds: readonly Step[] = ['source', 'requirements', 'cases', 'coverage', 'run'];
	type DemoCase = CaseSnapshot & Required<Pick<TestCase, 'provenance'>>;

	const fixture = $derived(readFixture($uiLanguage));
	let ready = $state(false);
	let step = $state<Step>('source');
	let heading = $state<HTMLHeadingElement>();
	let runCases = $state.raw<CaseSnapshot[] | null>(null);
	const selected = new SvelteSet<number>();
	const steps = $derived(
		stepIds.map((id) => ({
			id,
			label: labels[id],
			disabled: !ready || (id === 'run' && !runCases)
		}))
	);
	const readyCases = $derived(
		(fixture?.cases ?? []).flatMap((item, index): DemoCase[] => {
			if (item.status !== 'ready' || item.issues.length) return [];
			const id = `demo-case-${index + 1}`;
			return [
				{
					id,
					number: index + 1,
					title: item.title,
					preconditions: item.preconditions,
					steps: item.steps.map((action) => ({ action, expected: '' })),
					expected: item.expected,
					tags: ['demo'],
					priority: DEFAULT_PRIORITY,
					provenance: { analysisId: 'demo-withdrawal', draftKey: id, sources: item.sources }
				}
			];
		})
	);
	const coverage = $derived(coverageRows(fixture?.analysis.requirements ?? [], readyCases));
	const covered = $derived(coverage.filter((row) => row.cases.length > 0).length);
	const sameRun = $derived(
		runCases?.length === selected.size && runCases.every((item) => selected.has(item.number))
	);
	onMount(() => {
		ready = true;
	});

	function readFixture(language: UiLanguage): ReturnType<typeof loadWithdrawalDemo> | null {
		try {
			return loadWithdrawalDemo(language);
		} catch {
			return null;
		}
	}

	async function go(next: Step): Promise<void> {
		step = next;
		await tick();
		heading?.focus();
	}

	function toggle(number: number, checked: boolean): void {
		if (checked) selected.add(number);
		else selected.delete(number);
	}

	function startRun(): void {
		if (!selected.size) return;
		if (!sameRun)
			runCases = snapshotsForRun(readyCases.filter((item) => selected.has(item.number)));
		void go('run');
	}

	function reset(): void {
		selected.clear();
		runCases = null;
		void go('source');
	}

	function restore(event: PageTransitionEvent): void {
		if (event.persisted) reset();
	}
</script>

<svelte:head><title>{$uiText('Demo mode · QAnchor', 'Mode demo · QAnchor')}</title></svelte:head>
<svelte:window onpageshow={restore} />

<header>
	<h1>{$uiText('Demo mode', 'Mode demo')}</h1>
	{#if fixture}<Button size="sm" disabled={!ready} onclick={reset}>Reset demo</Button>{/if}
</header>

<div class="banner">
	<Callout variant="info" title={$uiText('Demo data', 'Data demo')}>
		{$uiText(
			'Review prepared results and simulate a test run. Changes stay in this demo tab until you reset or leave.',
			'Tinjau hasil yang sudah disiapkan dan simulasikan test run. Perubahan tersimpan di tab demo sampai kamu me-reset atau meninggalkan halaman.'
		)}
	</Callout>
</div>

{#if !fixture}
	<Callout variant="danger" role="alert" title={$uiText('Demo unavailable', 'Demo tidak tersedia')}>
		{$uiText('The prepared results could not be loaded.', 'Hasil yang disiapkan gagal dimuat.')}
		{#snippet action()}<Button size="sm" href={resolve('/generate')}
				>{$uiText('Generate from PRD', 'Generate dari PRD')}</Button
			>{/snippet}
	</Callout>
{:else}
	<PrdSteps label={$uiText('Demo steps', 'Tahapan demo')} {steps} current={step} onStep={go} />
	<h2 tabindex="-1" bind:this={heading}>{labels[step]}</h2>

	{#if step === 'source'}
		<pre class="source panel">{fixture.source}</pre>
		<FooterBar>
			{#snippet actions()}
				<Button variant="primary" disabled={!ready} onclick={() => go('requirements')}
					>{$uiText('Review requirements', 'Tinjau requirement')}</Button
				>
			{/snippet}
		</FooterBar>
	{:else if step === 'requirements'}
		<div class="review">
			<ul class="requirements panel" role="list">
				{#each fixture.analysis.requirements as requirement (requirement.id)}
					<li id={`demo-${requirement.id}`} tabindex="-1">
						<code>{requirement.id}</code>
						<p>{requirement.statement}</p>
						<details>
							<summary>{$uiText('Source quote', 'Kutipan sumber')}</summary>
							<blockquote>{requirement.quote}</blockquote>
						</details>
					</li>
				{/each}
			</ul>
			<aside aria-labelledby="demo-pm-questions" class="panel">
				<h3 id="demo-pm-questions">{$uiText('PM questions', 'Pertanyaan untuk PM')}</h3>
				<ul role="list">
					{#each fixture.analysis.questions as question, index (index)}
						<li>
							<Button
								size="sm"
								variant="ghost"
								onclick={() => document.getElementById(`demo-${question.requirementId}`)?.focus()}
								>{question.requirementId}</Button
							>
							{question.question}
						</li>
					{/each}
				</ul>
			</aside>
		</div>
		<FooterBar>
			{#snippet actions()}
				<Button variant="primary" onclick={() => go('cases')}
					>{$uiText('Review test cases', 'Tinjau test case')}</Button
				>
			{/snippet}
		</FooterBar>
	{:else if step === 'cases'}
		<PrdResults
			cases={fixture.cases}
			caption={$uiText('Prepared test cases', 'Test case yang disiapkan')}
		/>
		<FooterBar>
			{#snippet actions()}
				<Button variant="primary" onclick={() => go('coverage')}
					>{$uiText('View coverage', 'Lihat Coverage')}</Button
				>
			{/snippet}
		</FooterBar>
	{:else if step === 'coverage'}
		<p class="hint">
			{$uiText('{1} of {2} requirements covered', '{1} dari {2} requirement tercakup', [
				covered,
				coverage.length
			])}
		</p>
		<ul
			class="coverage panel"
			aria-label={$uiText('Requirement coverage', 'Coverage requirement')}
			role="list"
		>
			{#each coverage as row (row.id)}
				<li>
					<div>
						<div class="coverage-status">
							<code>{row.id}</code>
							<Badge variant={row.cases.length ? 'success' : 'neutral'}
								>{row.cases.length
									? $uiText('Covered', 'Tercakup')
									: $uiText('Uncovered', 'Belum tercakup')}</Badge
							>
						</div>
						<p>{row.statement}</p>
					</div>
					{#if row.cases.length}
						<ul
							class="coverage-cases"
							aria-label={$uiText('Ready test cases for {1}', 'Test case yang siap untuk {1}', [
								row.id
							])}
						>
							{#each row.cases as item (item.id)}<li>{item.title}</li>{/each}
						</ul>
					{:else}
						<span class="hint"
							>{$uiText('No ready test cases', 'Belum ada test case yang siap')}</span
						>
					{/if}
				</li>
			{/each}
		</ul>
		<fieldset class="case-picker panel">
			<legend>{$uiText('Choose cases for the demo run', 'Pilih test case untuk run demo')}</legend>
			{#each readyCases as item (item.id)}
				<label
					><input
						type="checkbox"
						checked={selected.has(item.number)}
						onchange={(event) => toggle(item.number, event.currentTarget.checked)}
					/>
					{item.title}</label
				>
			{/each}
		</fieldset>
		<FooterBar>
			{#snippet status()}
				<span role="status"
					>{selected.size
						? selectedText(selected.size)
						: $uiText(
								'Select at least one ready case.',
								'Pilih setidaknya satu test case yang siap.'
							)}</span
				>
			{/snippet}
			{#snippet actions()}
				<Button variant="primary" disabled={!selected.size} onclick={startRun}>
					{sameRun
						? $uiText('Resume demo run', 'Lanjutkan run demo')
						: runCases
							? $uiText('Start new demo run', 'Mulai run demo baru')
							: $uiText('Start demo run', 'Mulai run demo')}
				</Button>
			{/snippet}
		</FooterBar>
	{/if}

	{#if runCases}
		<div hidden={step !== 'run'}>
			{#await import('#lib/tools/demo/DemoRun.svelte')}
				<p role="status">{$uiText('Loading demo run…', 'Memuat run demo…')}</p>
			{:then { default: DemoRun }}
				{#key runCases}<DemoRun cases={runCases} sampleFailure={fixture.sampleFailure} />{/key}
			{:catch}
				<Callout
					variant="danger"
					role="alert"
					title={$uiText('Demo run unavailable', 'Run demo tidak tersedia')}
				>
					{$uiText(
						'Reload the demo to try again. Reloading clears this session.',
						'Muat ulang demo untuk mencoba lagi. Memuat ulang akan menghapus sesi ini.'
					)}
					{#snippet action()}<Button size="sm" onclick={() => location.reload()}
							>{$uiText('Reload demo', 'Muat ulang demo')}</Button
						>{/snippet}
				</Callout>
			{/await}
		</div>
	{/if}
{/if}

<style>
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		margin-block-end: var(--space-4);
	}
	h1 {
		margin: 0;
		font-size: var(--text-xl);
	}
	h2 {
		margin: 0 0 var(--space-4);
		font-size: var(--text-lg);
	}
	h3 {
		margin: 0 0 var(--space-2);
		font-size: var(--text-md);
	}
	.banner {
		margin-block-end: var(--space-4);
	}
	.panel {
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
	}
	.source {
		margin: 0;
		padding: var(--space-4);
		font: inherit;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.review {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	.requirements,
	aside ul,
	.coverage {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.requirements > li,
	aside {
		padding: var(--space-4);
	}
	.requirements > li + li {
		border-block-start: 1px solid var(--color-border);
	}
	.requirements p {
		margin: var(--space-1) 0 var(--space-2);
	}
	summary {
		cursor: pointer;
		color: var(--color-text-muted);
	}
	blockquote {
		margin: var(--space-2) 0;
		padding-inline-start: var(--space-3);
		border-inline-start: 2px solid var(--color-border-strong);
	}
	code {
		font-family: var(--font-mono);
		color: var(--color-text-muted);
	}
	.hint {
		color: var(--color-text-muted);
	}
	.coverage > li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: var(--space-4);
		padding: var(--space-3) var(--space-4);
	}
	.coverage > li + li {
		border-block-start: 1px solid var(--color-border);
	}
	.coverage p {
		margin: var(--space-1) 0 0;
	}
	.coverage-status {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	.coverage-cases {
		margin: 0;
		padding-inline-start: var(--space-4);
	}
	.case-picker {
		display: grid;
		gap: var(--space-2);
		min-inline-size: 0;
		margin: var(--space-4) 0 0;
		padding: var(--space-3) var(--space-4);
	}
	.case-picker legend {
		padding-inline: var(--space-1);
		font-weight: 600;
	}
	.case-picker label {
		display: flex;
		align-items: baseline;
		gap: var(--space-2);
	}
	.case-picker input {
		flex: none;
		margin: 0;
		accent-color: var(--color-accent);
	}
	@media (width < 640px) {
		.review,
		.coverage > li {
			grid-template-columns: minmax(0, 1fr);
		}
		.coverage > li {
			gap: var(--space-2);
		}
	}
</style>
