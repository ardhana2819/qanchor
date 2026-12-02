import { expect, it, vi } from 'vitest';
import { createPrdFileJobs } from './prd-file-jobs.ts';

const pdf = new File(['%PDF-1.7'], 'source.pdf');

function setup() {
	const worker = {
		onmessage: null,
		onmessageerror: null,
		onerror: null,
		postMessage: vi.fn(),
		terminate: vi.fn()
	};
	const pdfWorker = vi.fn(() => worker as unknown as Worker);
	const docxWorker = vi.fn(() => worker as unknown as Worker);
	return {
		jobs: createPrdFileJobs({ pdf: pdfWorker, docx: docxWorker }, 10),
		worker,
		pdfWorker,
		docxWorker
	};
}

it('times out and terminates the active file worker (FR-166, NFR-019)', async () => {
	vi.useFakeTimers();
	try {
		const { jobs, worker, pdfWorker, docxWorker } = setup();
		const result = jobs.read(pdf);
		await vi.advanceTimersByTimeAsync(10);
		expect(await result).toEqual({ ok: false, error: 'timeout' });
		expect(pdfWorker).toHaveBeenCalledOnce();
		expect(docxWorker).not.toHaveBeenCalled();
		expect(worker.terminate).toHaveBeenCalledOnce();
	} finally {
		vi.useRealTimers();
	}
});

it('does not start a worker for a superseded file read (FR-166 AC-3)', async () => {
	const { jobs, pdfWorker } = setup();
	const first = jobs.read(pdf);
	const second = jobs.read(new File(['# New'], 'new.md'));
	expect(await second).toEqual({ ok: true, value: '# New' });
	expect(await first).toBeUndefined();
	expect(pdfWorker).not.toHaveBeenCalled();
});
