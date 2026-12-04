<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PageState from '#lib/ui/PageState.svelte';

	// Unknown URLs reach this page through the 404.html fallback (FR-001 AC-3, NFR-022).
	const notFound = $derived(page.status === 404);
	const title = $derived(
		notFound
			? $uiText('Page not found', 'Halaman tidak ditemukan')
			: $uiText('Something went wrong', 'Terjadi kesalahan')
	);
</script>

<svelte:head>
	<title>{title} · QAnchor</title>
</svelte:head>

<PageState {title}>
	{notFound
		? $uiText(
				'This address does not match any tool.',
				'Alamat ini tidak cocok dengan tool mana pun.'
			)
		: $uiText(
				'This page could not be shown. Reload to try again.',
				'Halaman gagal ditampilkan. Muat ulang untuk mencoba lagi.'
			)}
	{#snippet action()}
		<a href={resolve('/')}>{$uiText('Back to toolkit', 'Kembali ke daftar tool')}</a>
	{/snippet}
</PageState>
