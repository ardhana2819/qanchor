<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import { SvelteMap } from 'svelte/reactivity';
	import type { loadWithdrawalDemo } from '#lib/core/prd/demo-withdrawal.ts';
	import { buildBugReport } from '#lib/core/qa/report.ts';
	import { countsInWords, countStatuses } from '#lib/core/qa/run.ts';
	import type { CaseSnapshot, ResultStatus } from '#lib/core/qa/types.ts';
	import { TEXT_MAX } from '#lib/core/qa/validation.ts';
	import BugReportDialog from '#lib/tools/runs/BugReportDialog.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import ResultControl from '#lib/ui/ResultControl.svelte';
	import Textarea from '#lib/ui/Textarea.svelte';

	let {
		cases,
		sampleFailure
	}: {
		cases: readonly CaseSnapshot[];
		sampleFailure: ReturnType<typeof loadWithdrawalDemo>['sampleFailure'];
	} = $props();

	const runId = 'demo';
	const outcomes = new SvelteMap<number, ResultStatus>();
	const actuals = new SvelteMap<number, string>();
	const summary = $derived(
		countsInWords(
			countStatuses(
				runId,
				cases,
				Array.from(outcomes, ([caseNumber, status]) => ({ runId, caseNumber, status }))
			),
			$uiText
		)
	);
	let reportCase: CaseSnapshot | undefined;
	let dialog: BugReportDialog | undefined = $state();

	function actualFor(item: CaseSnapshot): string {
		return (
			actuals.get(item.number) ??
			(item.title === sampleFailure.caseTitle ? sampleFailure.actual : '')
		);
	}

	function buildReport() {
		if (!reportCase || outcomes.get(reportCase.number) !== 'fail') return null;
		const actual = actualFor(reportCase).trim();
		if (!actual) return null;
		return buildBugReport(
			{
				name: $uiText('USDT withdrawal demo', 'Demo penarikan USDT'),
				release: '',
				environment: sampleFailure.environment
			},
			reportCase,
			{ actual, failedStep: null, notes: '' },
			$uiText
		);
	}
</script>

<p class="summary" role="status">{summary}</p>
<div class="cases">
	{#each cases as item (item.id)}
		<article aria-labelledby={`demo-run-${item.number}`}>
			<h3 id={`demo-run-${item.number}`}>{item.title}</h3>
			<dl>
				<dt>{$uiText('Preconditions', 'Prasyarat')}</dt>
				<dd>{item.preconditions}</dd>
				<dt>{$uiText('Steps', 'Langkah')}</dt>
				<dd>
					<ol>
						{#each item.steps as step, index (index)}<li>{step.action}</li>{/each}
					</ol>
				</dd>
				<dt>{$uiText('Expected result', 'Hasil yang diharapkan')}</dt>
				<dd>{item.expected}</dd>
			</dl>
			<ResultControl
				legend={$uiText('Result of {1}', 'Hasil untuk {1}', [item.title])}
				value={outcomes.get(item.number) ?? null}
				onchange={(status) => outcomes.set(item.number, status)}
			/>
			{#if outcomes.get(item.number) === 'fail'}
				<div class="failure">
					<Field
						label={$uiText('Actual result', 'Hasil aktual')}
						hint={$uiText(
							'Enter a simulated result to create a bug report.',
							'Masukkan hasil simulasi untuk membuat bug report.'
						)}
					>
						{#snippet children(control)}
							<Textarea
								{...control}
								rows={2}
								grow
								maxlength={TEXT_MAX}
								value={actualFor(item)}
								oninput={(event) => actuals.set(item.number, event.currentTarget.value)}
							/>
						{/snippet}
					</Field>
					<Button
						variant="secondary"
						disabled={!actualFor(item).trim()}
						onclick={(event) => {
							event.currentTarget.focus();
							reportCase = item;
							dialog?.show();
						}}>{$uiText('Create bug report', 'Buat bug report')}</Button
					>
				</div>
			{/if}
		</article>
	{/each}
</div>

<BugReportDialog
	bind:this={dialog}
	source={{
		title: $uiText('Bug report · Demo data', 'Bug report · Data demo'),
		noun: 'result',
		build: buildReport
	}}
	shots={[]}
	preparing={false}
	rememberFormat={false}
/>

<style>
	.summary {
		color: var(--color-text-muted);
	}
	.cases,
	.failure {
		display: grid;
		gap: var(--space-4);
	}
	article {
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
	}
	h3 {
		margin: 0;
		font-size: var(--text-md);
	}
	dl {
		margin: var(--space-3) 0 var(--space-4);
	}
	dt {
		font-weight: 600;
	}
	dd {
		margin: 0 0 var(--space-2);
	}
	ol {
		margin: 0;
		padding-inline-start: var(--space-4);
	}
	.failure {
		margin-block-start: var(--space-4);
		justify-items: start;
	}
	.failure > :global(.field) {
		width: 100%;
	}
</style>
