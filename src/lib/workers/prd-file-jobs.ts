import {
	FILE_MAX,
	markdownText,
	matchesSignature,
	prdFormat,
	type PrdFileResult
} from '#lib/core/prd/file-import.ts';
import { err } from '#lib/core/result.ts';

export function createPrdFileJobs(
	spawn = {
		pdf: () => new Worker(new URL('./prd-pdf.worker.ts', import.meta.url), { type: 'module' }),
		docx: () => new Worker(new URL('./prd-docx.worker.ts', import.meta.url), { type: 'module' })
	},
	timeout = 10_000
) {
	let active: AbortController | undefined;

	function cancel(): void {
		active?.abort();
		active = undefined;
	}

	async function read(file: File): Promise<PrdFileResult | undefined> {
		cancel();
		const format = prdFormat(file.name);
		if (!format) return err('format');
		if (file.size > FILE_MAX[format]) return err('size');
		if (!file.size) return err('empty');

		const job = new AbortController();
		active = job;
		try {
			const data = await file.arrayBuffer();
			if (job.signal.aborted) return;
			if (format === 'md') return markdownText(data);
			const bytes = new Uint8Array(data);
			if (
				format === 'docx' &&
				matchesSignature(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
			) {
				return err('protected');
			}
			const signature =
				format === 'pdf' ? [0x25, 0x50, 0x44, 0x46, 0x2d] : [0x50, 0x4b, 0x03, 0x04];
			if (!matchesSignature(bytes, signature)) return err('format');
			return await runWorker(spawn[format](), data, job.signal, timeout);
		} catch {
			if (!job.signal.aborted) return err('unavailable');
		} finally {
			if (active === job) active = undefined;
		}
	}

	return { read, cancel };
}

function runWorker(
	worker: Worker,
	data: ArrayBuffer,
	signal: AbortSignal,
	timeout: number
): Promise<PrdFileResult | undefined> {
	return new Promise((resolve) => {
		const timer = setTimeout(() => finish(err('timeout')), timeout);
		const abort = () => finish(undefined);

		function finish(result: PrdFileResult | undefined): void {
			clearTimeout(timer);
			signal.removeEventListener('abort', abort);
			worker.onmessage = worker.onmessageerror = worker.onerror = null;
			worker.terminate();
			resolve(result);
		}

		signal.addEventListener('abort', abort, { once: true });
		worker.onmessage = (event: MessageEvent<PrdFileResult>) => finish(event.data);
		worker.onmessageerror = () => finish(err('unavailable'));
		worker.onerror = (event) => {
			event.preventDefault();
			finish(err('unavailable'));
		};
		try {
			worker.postMessage(data, [data]);
		} catch {
			finish(err('unavailable'));
		}
	});
}
