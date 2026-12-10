<script lang="ts">
	import { resolve } from '$app/paths';
	import { tools, type ToolEntry } from '#lib/config/tools.ts';
	import { indonesianToolCopy } from '#lib/config/tools-id.ts';
	import { uiLanguage, uiText } from '#lib/state/language.ts';
	import GuideArticle from '#lib/tools/learn/GuideArticle.svelte';
	import { qaGuide } from '#lib/tools/learn/qa-guide.ts';
	import { toolGuides, transferExample, type GuidedTool } from '#lib/tools/learn/tool-guides.ts';
	import Button from '#lib/ui/Button.svelte';

	const blockchainTools = tools.filter((tool): tool is ToolEntry & { route: GuidedTool } =>
		Object.hasOwn(toolGuides, tool.route)
	);
	const entries = $derived(
		blockchainTools.map(({ route, name }) => ({
			route,
			name: $uiLanguage === 'id' ? indonesianToolCopy[route][0] : name
		}))
	);
	const title = $derived($uiText('QAnchor guide', 'Panduan QAnchor'));
</script>

<GuideArticle
	{title}
	intro={$uiText(
		'Try the demo, learn the QA workspace, or pick a Blockchain tool for the check you need.',
		'Coba demo, pelajari workspace QA, atau pilih tool Blockchain sesuai pengujian yang kamu butuhkan.'
	)}
>
	<section aria-labelledby="quick-start">
		<h2 id="quick-start">{$uiText('Start with the demo', 'Mulai dari demo')}</h2>
		<p>
			{$uiText(
				'Review a sample withdrawal PRD, inspect Coverage, and run a test case that produces a simulated bug report.',
				'Tinjau contoh PRD penarikan, periksa Coverage, lalu jalankan test case yang menghasilkan bug report simulasi.'
			)}
		</p>
		<Button variant="primary" href={resolve('/demo')}>{$uiText('Try demo', 'Coba demo')}</Button>
		<ul>
			<li>
				<a href={resolve('/checklists/[slug]', { slug: 'withdraw' })}
					>{$uiText('Start from the Withdrawal checklist', 'Mulai dari checklist Penarikan')}</a
				>
				<p>
					{$uiText(
						'Choose checklist items, create test cases, and run them in Test Runs.',
						'Pilih item checklist, buat test case, lalu jalankan di Test Runs.'
					)}
				</p>
			</li>
			<li>
				<a href={resolve('/generate')}>{$uiText('Generate from PRD', 'Generate dari PRD')}</a>
				<p>
					{$uiText(
						'Import your PRD and use the analysis prompt in ChatGPT. Paste back the response, review the requirements, then repeat the copy and paste steps for the test case prompt. Review and save your test cases.',
						'Impor PRD dan gunakan prompt analisis di ChatGPT. Tempel kembali responsnya dan tinjau requirement, lalu ulangi langkah salin-tempel untuk prompt test case. Tinjau dan simpan test case.'
					)}
				</p>
			</li>
		</ul>
	</section>

	<section aria-labelledby="qa-workspace">
		<h2 id="qa-workspace">{$uiText('Use the QA workspace', 'Gunakan workspace QA')}</h2>
		<ul>
			{#each qaGuide as { route, title } (route)}
				<li><a href="#qa-{route.slice(1)}">{$uiText(title[0], title[1])}</a></li>
			{/each}
		</ul>
		{#each qaGuide as { route, title, description, next } (route)}
			{@const name = $uiText(title[0], title[1])}
			<section aria-labelledby="qa-{route.slice(1)}">
				<h3 id="qa-{route.slice(1)}" tabindex="-1">{name}</h3>
				<p>{$uiText(description[0], description[1])}</p>
				<Button size="sm" href={resolve(route)}>{$uiText('Open {1}', 'Buka {1}', [name])}</Button>
				<p><a href={resolve(next[0])}>{$uiText(next[1], next[2])}</a></p>
			</section>
		{/each}
	</section>

	<section aria-labelledby="testing-goals">
		<h2 id="testing-goals">{$uiText('Choose what to test', 'Pilih apa yang ingin kamu tes')}</h2>
		<p>
			<a href={resolve('/blockchain-qa')}
				>{$uiText(
					'New to blockchain? Start with Blockchain QA',
					'Baru belajar blockchain? Mulai dari Dasar Blockchain & QA'
				)}</a
			>
		</p>
		<ul>
			{#each entries as { route } (route)}
				<li><a href="#{route.slice(1)}">{$uiText(...toolGuides[route].goal)}</a></li>
			{/each}
		</ul>

		{#each entries as { route, name } (route)}
			{@const guide = toolGuides[route]}
			<section aria-labelledby={route.slice(1)}>
				<h3 id={route.slice(1)} tabindex="-1">{name}</h3>
				<p>{$uiText(...guide.input)}</p>
				{#if route === '/calldata'}
					<code>{transferExample}</code>
				{/if}
				<p>
					<strong>{$uiText('What to check', 'Yang perlu dicek')}</strong><br />{$uiText(
						...guide.check
					)}
				</p>
				<Button size="sm" href={resolve(route)}>{$uiText('Open {1}', 'Buka {1}', [name])}</Button>
				<p>
					{$uiText(...guide.next)}
					<a
						href={guide.nextRoute === '/checklists/[slug]'
							? resolve(guide.nextRoute, { slug: guide.checklist })
							: resolve(guide.nextRoute)}>{$uiText(...guide.nextLabel)}</a
					>
				</p>
			</section>
		{/each}
	</section>
</GuideArticle>

<style>
	code {
		display: block;
		overflow-wrap: anywhere;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
	}
	section section {
		border-top: 1px solid var(--color-border);
		padding-top: var(--space-4);
		overflow-wrap: anywhere;
	}
	h3 {
		scroll-margin-top: var(--space-4);
	}
</style>
