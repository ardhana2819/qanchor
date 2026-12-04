<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import { onMount } from 'svelte';
	import { storage } from '#lib/state/storage.svelte.ts';
	import Button from './Button.svelte';
	import Callout from './Callout.svelte';

	onMount(() => {
		void storage.connect();
	});
</script>

{#if storage.status === 'unavailable'}
	<div class="banner" data-testid="app-storage-banner">
		<Callout variant="info">
			<p>
				{$uiText(
					'Storage is unavailable in this browser session. Tools still work, but nothing will be saved.',
					'Penyimpanan tidak tersedia pada sesi ini. Tool tetap bisa dipakai, tetapi data tidak akan disimpan.'
				)}
			</p>
		</Callout>
	</div>
{:else if storage.status === 'outdated'}
	<div class="banner" data-testid="app-storage-banner">
		<Callout
			variant="warning"
			title={$uiText('QAnchor was updated in another tab', 'QAnchor diperbarui di tab lain')}
		>
			<p>
				{$uiText(
					'Reload this tab to keep saving your changes.',
					'Muat ulang tab ini agar perubahan bisa disimpan kembali.'
				)}
			</p>
			{#snippet action()}
				<Button size="sm" onclick={() => location.reload()}
					>{$uiText('Reload', 'Muat ulang')}</Button
				>
			{/snippet}
		</Callout>
	</div>
{/if}

<style>
	.banner {
		margin-bottom: var(--space-6);
	}
</style>
