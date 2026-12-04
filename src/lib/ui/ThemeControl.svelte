<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import { onMount } from 'svelte';
	import { theme, type ThemePreference } from '#lib/state/theme.svelte.ts';
	import SegmentedControl from './SegmentedControl.svelte';

	const options: { value: ThemePreference; label: string }[] = $derived([
		{ value: 'system', label: $uiText('System', 'Sistem') },
		{ value: 'light', label: $uiText('Light', 'Terang') },
		{ value: 'dark', label: $uiText('Dark', 'Gelap') }
	]);

	// The prerendered HTML cannot know the stored choice; the pre-paint script already applied it,
	// so this only brings the radios in line after hydration.
	onMount(() => theme.load());
</script>

<SegmentedControl
	legend={$uiText('Theme', 'Tema')}
	{options}
	value={theme.preference}
	onchange={(next) => theme.set(next)}
/>
