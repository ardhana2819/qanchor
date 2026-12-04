<script lang="ts">
	import { onMount } from 'svelte';
	import { SHIPPED_UI_LANGUAGES, type UiLanguage } from '#lib/core/i18n/language.ts';
	import { selectLanguage, uiLanguage, uiText } from '#lib/state/language.ts';
	import DataSection from '#lib/tools/settings/DataSection.svelte';
	import EndpointsSection from '#lib/tools/settings/EndpointsSection.svelte';
	import StorageSection from '#lib/tools/settings/StorageSection.svelte';
	import ThemeControl from '#lib/ui/ThemeControl.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';

	const names: Record<UiLanguage, string> = { en: 'English', id: 'Bahasa Indonesia' };
	const languages = SHIPPED_UI_LANGUAGES.map((value) => ({ value, label: names[value] }));
	let saveFailed = $state(false);
	let languageReady = $state(false);

	onMount(() => {
		languageReady = true;
	});
</script>

<svelte:head>
	<title>{$uiText('Settings · QAnchor', 'Pengaturan · QAnchor')}</title>
</svelte:head>

<header class="page-header">
	<h1>{$uiText('Settings', 'Pengaturan')}</h1>
	<p>
		{$uiText(
			'Preferences and data stored in this browser.',
			'Preferensi dan data disimpan di browser ini.'
		)}
	</p>
</header>

{#if languages.length > 1}
	<section class="section" aria-labelledby="language">
		<h2 id="language">{$uiText('Language', 'Bahasa')}</h2>
		<div class="row">
			<SegmentedControl
				legend={$uiText('Language', 'Bahasa')}
				options={languages}
				value={$uiLanguage}
				disabled={!languageReady}
				onchange={(value) => (saveFailed = !selectLanguage(value))}
			/>
			{#if saveFailed}
				<p class="hint" role="status">
					{$uiText(
						'This browser could not save your language choice.',
						'Browser ini tidak bisa menyimpan pilihan bahasamu.'
					)}
				</p>
			{/if}
		</div>
	</section>
{/if}

<section class="section" aria-labelledby="appearance">
	<h2 id="appearance">{$uiText('Appearance', 'Tampilan')}</h2>
	<div class="row">
		<div class="theme">
			<ThemeControl />
		</div>
		<p class="hint">
			{$uiText(
				"System follows your operating system's setting.",
				'Opsi Sistem mengikuti pengaturan sistem operasi.'
			)}
		</p>
	</div>
</section>

<div class="section">
	<EndpointsSection />
</div>

<div class="section">
	<DataSection />
	<StorageSection />
</div>

<style>
	.page-header {
		margin-bottom: var(--space-8);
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

	.section {
		max-width: 820px;
	}

	.section + .section {
		margin-top: var(--space-8);
		padding-top: var(--space-8);
		border-top: 1px solid var(--color-border);
	}

	h2 {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
		line-height: var(--leading-md);
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
		margin-top: var(--space-4);
	}

	.theme {
		width: 240px;
	}

	.hint {
		margin: 0;
		color: var(--color-text-subtle);
		font-size: var(--text-xs);
	}
</style>
