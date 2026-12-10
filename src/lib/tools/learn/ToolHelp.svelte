<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { uiText } from '#lib/state/language.ts';
	import Button from '#lib/ui/Button.svelte';
	import type { GuidedTool } from './tool-guides.ts';
	import type { QaTour } from './qa-tour-steps.ts';
	import type { TourStep } from './tour-steps.ts';
	import type ToolTour from './ToolTour.svelte';

	type Props =
		| { tool: GuidedTool; qa?: never; firstVisit?: never }
		| { tool?: never; qa: QaTour; firstVisit?: boolean };

	let { tool, qa, firstVisit }: Props = $props();

	let Tour: typeof ToolTour | undefined = $state.raw();
	let steps: readonly TourStep[] = $state.raw([]);
	let loading = $state(false);
	let failed = $state(false);
	let open = $state(false);
	let trigger: HTMLElement | undefined = $state();
	let active = $state(false);
	let autoChecked = false;
	let previousScroll = 0;
	const section = $derived(tool ? tool.slice(1) : `qa-${qa?.split(':')[0]}`);
	const seenKey = $derived(`qanchor.tour.${section}.v1`);

	onMount(() => {
		active = true;
		return () => {
			active = false;
		};
	});

	$effect(() => {
		if (!active || autoChecked || (!tool && !firstVisit)) return;
		autoChecked = true;
		try {
			if (localStorage.getItem(seenKey) !== 'seen') {
				// Opt out of automatic help if the browser cannot remember that it has opened.
				localStorage.setItem(seenKey, 'seen');
				untrack(() => void showTour());
			}
		} catch {
			// The manual control remains available.
		}
	});

	async function showTour(): Promise<void> {
		if (loading) return;
		const blockchainTool = tool;
		const qaPage = qa;
		const loadSteps = qaPage
			? () => import('./qa-tour-steps.ts').then(({ qaTourSteps }) => qaTourSteps[qaPage])
			: blockchainTool
				? () => import('./tour-steps.ts').then(({ tourSteps }) => tourSteps[blockchainTool])
				: undefined;
		if (!loadSteps) return;
		failed = false;
		loading = true;
		try {
			const [module, currentSteps] = await Promise.all([import('./ToolTour.svelte'), loadSteps()]);
			if (!active) return;
			Tour = module.default;
			steps = currentSteps;
		} catch {
			if (active) failed = true;
			return;
		} finally {
			if (active) loading = false;
		}
		previousScroll = window.scrollY;
		open = true;
	}

	function closeTour(): void {
		open = false;
		window.scrollTo({ top: previousScroll, behavior: 'instant' });
		trigger?.querySelector('button')?.focus({ preventScroll: true });
	}
</script>

<div class="help" class:qa={qa !== undefined}>
	<span bind:this={trigger}>
		<Button variant="secondary" disabled={!active} {loading} onclick={showTour}>
			{loading ? $uiText('Loading tour…', 'Memuat tur…') : $uiText('How to use', 'Cara pakai')}
		</Button>
	</span>
	<Button variant="ghost" href="{resolve('/guide')}#{section}" target="_blank" rel="noopener">
		{$uiText('See documentation', 'Lihat dokumentasi')}
		<span class="visually-hidden">{$uiText('(opens in a new tab)', '(dibuka di tab baru)')}</span>
	</Button>
</div>
{#if failed}
	<p role="status">
		{$uiText(
			'The tour could not load. Try again or open the documentation.',
			'Tur gagal dimuat. Coba lagi atau buka dokumentasi.'
		)}
	</p>
{/if}
{#if open && Tour}
	<Tour {steps} onclose={closeTour} />
{/if}

<style>
	.help {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin-top: var(--space-3);
	}

	.help.qa {
		margin-block: var(--space-3) var(--space-6);
	}

	p {
		margin: var(--space-2) 0 0;
		color: var(--color-text-muted);
	}
</style>
