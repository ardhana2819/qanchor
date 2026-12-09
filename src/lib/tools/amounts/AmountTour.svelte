<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { uiText } from '#lib/state/language.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';

	let { onclose }: { onclose: () => void } = $props();

	const steps = [
		{
			target: 'decimals',
			title: ['Choose the token decimals', 'Pilih desimal token'],
			body: [
				'Use a preset to fill this in, or enter the decimals for the token on the network you are testing. A token with 6 decimals has a smallest unit of 0.000001.',
				'Pakai preset untuk mengisi otomatis, atau isi jumlah desimal token di jaringan yang kamu uji. Jika token punya 6 desimal, satu unit terkecilnya adalah 0.000001.'
			]
		},
		{
			target: 'limits',
			title: ['Add the amount limits', 'Isi batas nominal'],
			body: [
				'Enter the minimum or maximum from your requirement. With 6 decimals and a maximum of 50, try 49.999999, 50, and 50.000001.',
				'Isi batas minimum atau maksimum dari requirement. Dengan 6 desimal dan maksimum 50, coba 49.999999, 50, dan 50.000001.'
			]
		},
		{
			target: 'generate',
			title: ['Generate the test inputs', 'Buat input pengujian'],
			body: [
				'After the tour, enter valid decimals to enable Generate. QAnchor will produce inputs for amount boundaries and formats.',
				'Setelah tur, isi desimal yang valid untuk mengaktifkan Buat. QAnchor akan menyiapkan input untuk menguji batas nominal dan format angka.'
			]
		},
		{
			target: 'results',
			title: ['Review the results', 'Tinjau hasilnya'],
			body: [
				'The table appears here after you generate. Read each input and its purpose, then copy it into the app you are testing. Use your requirement to decide what should happen.',
				'Tabel muncul di sini setelah kamu klik Buat. Baca tiap input dan tujuannya, lalu salin ke aplikasi yang sedang diuji. Gunakan requirement untuk menentukan expected result.'
			]
		}
	] as const;

	interface Spotlight {
		left: number;
		top: number;
		width: number;
		height: number;
	}

	const uid = $props.id();
	const inset = 12;
	const clearance = 12;
	const padding = 6;
	let dialog: HTMLDialogElement | undefined = $state();
	let card: HTMLElement | undefined = $state();
	let heading: HTMLHeadingElement | undefined = $state();
	let mounted = $state(false);
	let index = $state(0);
	const step = $derived(steps[index]);
	let spotlight: Spotlight | undefined = $state();
	let cardLeft = $state(inset);
	let cardTop = $state(inset);

	onMount(() => {
		dialog?.showModal();
		mounted = true;
	});

	$effect(() => {
		if (!mounted || !card) return;
		const panel = card;
		const targets = [
			...document.querySelectorAll<HTMLElement>(`[data-amount-tour="${step.target}"]`)
		];
		const resultsStep = step.target === 'results';
		const measure = () => {
			const { clientWidth: width, clientHeight: height } = document.documentElement;
			const rects = targets.map((target) => target.getBoundingClientRect());
			const panelWidth = panel.offsetWidth;
			const panelHeight = panel.offsetHeight;
			if (!rects.length) {
				spotlight = undefined;
				cardLeft = (width - panelWidth) / 2;
				cardTop = (height - panelHeight) / 2;
				return;
			}
			const left = Math.max(0, Math.min(...rects.map((rect) => rect.left)) - padding);
			const top = Math.max(0, Math.min(...rects.map((rect) => rect.top)) - padding);
			const right = Math.min(width, Math.max(...rects.map((rect) => rect.right)) + padding);
			const bottom = Math.min(
				height,
				resultsStep ? top + 224 : Math.max(...rects.map((rect) => rect.bottom)) + padding
			);
			spotlight =
				right > left && bottom > top
					? { left, top, width: right - left, height: bottom - top }
					: undefined;

			const side = right + clearance + panelWidth <= width - inset;
			const below = bottom + clearance + panelHeight <= height - inset;
			const preferredTop = side ? top : below ? bottom + clearance : top - clearance - panelHeight;
			cardLeft = side
				? right + clearance
				: Math.max(inset, Math.min(left, width - panelWidth - inset));
			cardTop = Math.max(inset, Math.min(preferredTop, height - panelHeight - inset));
		};

		targets[0]?.scrollIntoView({ block: 'center', behavior: 'instant' });
		measure();
		let active = true;
		void tick().then(() => {
			if (active) heading?.focus({ preventScroll: true });
		});
		const observer = new ResizeObserver(measure);
		observer.observe(panel);
		for (const target of targets) observer.observe(target);
		window.addEventListener('resize', measure);
		window.addEventListener('scroll', measure, { passive: true });
		return () => {
			active = false;
			observer.disconnect();
			window.removeEventListener('resize', measure);
			window.removeEventListener('scroll', measure);
		};
	});

	function next(): void {
		if (index === steps.length - 1) dialog?.close();
		else index += 1;
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="{uid}-title"
	aria-describedby="{uid}-description"
	{onclose}
>
	{#if spotlight}
		<div
			class="spotlight"
			aria-hidden="true"
			style:left="{spotlight.left}px"
			style:top="{spotlight.top}px"
			style:width="{spotlight.width}px"
			style:height="{spotlight.height}px"
		></div>
	{:else}
		<div class="shade" aria-hidden="true"></div>
	{/if}
	<section class="card" bind:this={card} style:left="{cardLeft}px" style:top="{cardTop}px">
		<div class="top">
			<p class="progress">
				{$uiText('Step {1} of {2}', 'Langkah {1} dari {2}', [index + 1, steps.length])}
			</p>
			<Button
				size="sm"
				variant="ghost"
				aria-label={$uiText('Close tour', 'Tutup tur')}
				onclick={() => dialog?.close()}
			>
				<Icon name="cross" size={16} />
			</Button>
		</div>
		<h2 id="{uid}-title" tabindex="-1" bind:this={heading}>
			{$uiText(step.title[0], step.title[1])}
		</h2>
		<p id="{uid}-description" class="description">{$uiText(step.body[0], step.body[1])}</p>
		<div class="actions">
			<Button disabled={index === 0} onclick={() => (index -= 1)}
				>{$uiText('Back', 'Kembali')}</Button
			>
			<Button variant="primary" onclick={next}>
				{index === steps.length - 1 ? $uiText('Done', 'Selesai') : $uiText('Next', 'Lanjut')}
			</Button>
		</div>
	</section>
</dialog>

<style>
	dialog {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0;
		overflow: hidden;
		border: 0;
		background: transparent;
		color: var(--color-text);
	}

	dialog::backdrop {
		background: transparent;
	}

	.spotlight,
	.shade {
		position: absolute;
		pointer-events: none;
	}

	.spotlight {
		border-radius: var(--radius-md);
		outline: 2px solid var(--color-accent);
		box-shadow: 0 0 0 150vmax rgb(0 0 0 / 0.62);
	}

	.shade {
		inset: 0;
		background: rgb(0 0 0 / 0.62);
	}

	.card {
		position: absolute;
		width: min(352px, calc(100% - 24px));
		max-height: calc(100% - 24px);
		overflow-y: auto;
		padding: var(--space-4);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-bg);
		box-shadow: var(--shadow-overlay);
	}

	.top,
	.actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2);
	}

	.progress {
		margin: 0;
		color: var(--color-text-muted);
		font-size: var(--text-xs);
		font-weight: 600;
	}

	h2 {
		margin: var(--space-1) 0 0;
		font-size: var(--text-lg);
		line-height: var(--leading-lg);
	}

	h2:focus {
		outline: none;
	}

	.description {
		margin: var(--space-2) 0 var(--space-4);
		line-height: 1.55;
	}

	.actions {
		justify-content: flex-end;
	}
</style>
