<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import AmountTour from '#lib/tools/amounts/AmountTour.svelte';
	import Button from '#lib/ui/Button.svelte';
	import { uiText } from '#lib/state/language.ts';
	import AmountCases from '#lib/tools/amounts/AmountCases.svelte';

	let tourOpen = $state(false);
	let tourTrigger: HTMLElement | undefined = $state();
	let previousScroll = 0;
	const seenKey = 'qanchor.tour.amounts.v1';

	onMount(() => {
		try {
			if (localStorage.getItem(seenKey) === 'seen') return;
			localStorage.setItem(seenKey, 'seen');
		} catch {
			// Keep manual help available when the browser cannot remember a first visit.
			return;
		}
		openTour();
	});

	function openTour(): void {
		previousScroll = window.scrollY;
		tourOpen = true;
	}

	function closeTour(): void {
		tourOpen = false;
		window.scrollTo({ top: previousScroll, behavior: 'instant' });
		tourTrigger?.querySelector('button')?.focus({ preventScroll: true });
	}
</script>

<svelte:head>
	<title>{$uiText('Amount edge cases · QAnchor', 'Nominal edge case · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Amount edge cases', 'Nominal edge case')}</h1>
	<p>
		{$uiText(
			"Boundary and format inputs for an amount field, computed exactly from the token's decimals.",
			'Input batas dan variasi format nominal, dihitung secara presisi dari jumlah desimal token.'
		)}
	</p>
	<div class="help">
		<span bind:this={tourTrigger}>
			<Button variant="secondary" onclick={openTour}>{$uiText('How to use', 'Cara pakai')}</Button>
		</span>
		<Button variant="ghost" href="{resolve('/guide')}#amounts" target="_blank" rel="noopener">
			{$uiText('See documentation', 'Lihat dokumentasi')}
			<span class="visually-hidden">{$uiText('(opens in a new tab)', '(dibuka di tab baru)')}</span>
		</Button>
	</div>
</header>

<AmountCases />
{#if tourOpen}
	<AmountTour onclose={closeTour} />
{/if}

<style>
	.page-header {
		margin-bottom: var(--space-8);
	}

	.help {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin-top: var(--space-3);
	}

	h1 {
		margin: 0;
		font-size: var(--text-xl);
		font-weight: 600;
		line-height: var(--leading-xl);
	}

	.page-header p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}
</style>
