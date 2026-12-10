<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { uiText } from '#lib/state/language.ts';
	import Button from '#lib/ui/Button.svelte';
	import type { GuidedTool } from './tool-guides.ts';
	import type ToolTour from './ToolTour.svelte';

	let { tool }: { tool: GuidedTool } = $props();

	let Tour: typeof ToolTour | undefined = $state.raw();
	let loading = $state(false);
	let failed = $state(false);
	let open = $state(false);
	let trigger: HTMLElement | undefined = $state();
	let active = false;
	let previousScroll = 0;
	const seenKey = $derived(`qanchor.tour.${tool.slice(1)}.v1`);

	onMount(() => {
		active = true;
		try {
			if (localStorage.getItem(seenKey) !== 'seen') {
				// Opt out of automatic help if the browser cannot remember that it has opened.
				localStorage.setItem(seenKey, 'seen');
				void showTour();
			}
		} catch {
			// The manual control remains available.
		}
		return () => {
			active = false;
		};
	});

	async function showTour(): Promise<void> {
		if (loading) return;
		failed = false;
		if (!Tour) {
			loading = true;
			try {
				const module = await import('./ToolTour.svelte');
				if (!active) return;
				Tour = module.default;
			} catch {
				if (active) failed = true;
				return;
			} finally {
				if (active) loading = false;
			}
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

<div class="help">
	<span bind:this={trigger}>
		<Button variant="secondary" {loading} onclick={showTour}>
			{loading ? $uiText('Loading tour…', 'Memuat tur…') : $uiText('How to use', 'Cara pakai')}
		</Button>
	</span>
	<Button variant="ghost" href="{resolve('/guide')}#{tool.slice(1)}" target="_blank" rel="noopener">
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
	<Tour {tool} onclose={closeTour} />
{/if}

<style>
	.help {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin-top: var(--space-3);
	}

	p {
		margin: var(--space-2) 0 0;
		color: var(--color-text-muted);
	}
</style>
