<script lang="ts" module>
	import type { ResultStatus, RunStatus, SessionStatus } from '#lib/core/qa/types.ts';

	/** A case's result in a run (untested has no record), a run's or a session's status (13.5). */
	export type Status = ResultStatus | 'untested' | RunStatus | SessionStatus;
</script>

<script lang="ts">
	import { uiText } from '#lib/state/language.ts';
	import Badge from './Badge.svelte';

	let { status }: { status: Status } = $props();

	const BADGES = $derived({
		pass: ['success', 'Pass'],
		fail: ['danger', 'Fail'],
		blocked: ['warning', 'Blocked'],
		untested: ['neutral', $uiText('Untested', 'Belum diuji')],
		'in-progress': ['neutral', $uiText('In progress', 'Sedang berjalan')],
		completed: ['success', $uiText('Completed', 'Selesai')],
		running: ['neutral', $uiText('Running', 'Berjalan')],
		paused: ['subtle', $uiText('Paused', 'Dijeda')],
		ended: ['success', $uiText('Ended', 'Selesai')]
	} as const satisfies Record<Status, readonly [string, string]>);

	const [variant, label] = $derived(BADGES[status]);
</script>

<Badge {variant}>{label}</Badge>
