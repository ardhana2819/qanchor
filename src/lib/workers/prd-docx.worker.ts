import JSZip from 'jszip';
import mammoth from 'mammoth';
import { DOCX_EXPANDED_MAX, extractedText, type PrdFileResult } from '#lib/core/prd/file-import.ts';
import { err } from '#lib/core/result.ts';

// JSZip exposes this documented method but omits it from JSZipObject's type.
type StreamableZipEntry = JSZip.JSZipObject & {
	internalStream(type: 'uint8array'): JSZip.JSZipStreamHelper<Uint8Array>;
};

function countEntry(entry: StreamableZipEntry, remaining: number): Promise<number> {
	return new Promise((resolve, reject) => {
		let bytes = 0;
		const stream = entry.internalStream('uint8array');
		stream
			.on('data', (chunk) => {
				bytes += chunk.byteLength;
				if (bytes > remaining) {
					stream.pause();
					resolve(bytes);
				}
			})
			.on('error', reject)
			.on('end', () => resolve(bytes))
			.resume();
	});
}

async function readDocx(data: ArrayBuffer): Promise<PrdFileResult> {
	try {
		const archive = await JSZip.loadAsync(data);
		if (!archive.file('[Content_Types].xml') || !archive.file('_rels/.rels')) return err('format');
		// Count actual inflated bytes before Mammoth reads XML into memory. Both use JSZip.
		let total = 0;
		for (const entry of Object.values(archive.files)) {
			if (entry.dir) continue;
			total += await countEntry(entry as StreamableZipEntry, DOCX_EXPANDED_MAX - total);
			if (total > DOCX_EXPANDED_MAX) return err('expanded');
		}
		const { value } = await mammoth.extractRawText({ arrayBuffer: data });
		return extractedText(value.trim());
	} catch (error) {
		return err(error instanceof Error && /encrypt/iu.test(error.message) ? 'protected' : 'corrupt');
	}
}

self.onmessage = async ({ data }: MessageEvent<ArrayBuffer>) => {
	self.postMessage(await readDocx(data));
};
