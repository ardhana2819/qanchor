import { localText } from '#lib/state/language.ts';
import type { Network } from '#lib/config/networks.ts';
import type { ChainId } from '#lib/core/chains/types.ts';
import { formatAmount } from '#lib/core/amount/decimal.ts';
import type { Endpoint } from '#lib/net/endpoint.ts';
import type { LookupError } from '#lib/net/request.ts';

// Text for the tx lookup page: amounts in two units (FR-040 AC-2) and the error copy from
// docs/design.md section 7 (FR-042).

/** Smallest unit and its decimals per chain, as in the unit converter. */
const BASE_UNIT: Record<ChainId, { name: string; decimals: number }> = {
	evm: { name: 'wei', decimals: 18 },
	solana: { name: 'lamports', decimals: 9 },
	tron: { name: 'sun', decimals: 6 },
	bitcoin: { name: 'sats', decimals: 8 }
};

export interface Amount {
	/** "0.0051 ETH" */
	display: string;
	/** "5100000000000000 wei" */
	base: string;
}

export function amount(value: bigint, network: Network): Amount {
	const unit = BASE_UNIT[network.chain];
	return {
		display: `${formatAmount(value, unit.decimals)} ${network.symbol}`,
		base: `${value} ${unit.name}`
	};
}

/** "2026-11-17 08:14:00 UTC" from Unix milliseconds. */
export function utc(ms: number): string {
	return `${new Date(ms).toISOString().slice(0, 19).replace('T', ' ')} UTC`;
}

export interface ErrorCopy {
	text: string;
	/** A second paragraph with what to try next, when there is one. */
	hint?: string;
}

/** The message for a lookup error (FR-042 AC-1 to AC-5, FR-041 AC-4). */
export function errorCopy(error: LookupError, network: Network, endpoint: Endpoint): ErrorCopy {
	switch (error.code) {
		case 'not-found':
			return {
				text: localText(
					'Transaction not found on {1}. Check that the selected network is the one the transaction was sent on.',
					'Transaksi tidak ditemukan di {1}. Pastikan ini jaringan yang dipakai untuk mengirim transaksi.',
					[network.name]
				),
				// Only the default keeps a short history; an override may be a full-history node.
				hint:
					network.id === 'solana' && !endpoint.isOverride
						? localText(
								'The default Solana endpoint keeps only the last few days of transactions. For an older one, set an endpoint with full history in Settings.',
								'Endpoint bawaan Solana hanya menyimpan transaksi beberapa hari terakhir. Untuk transaksi lama, pilih endpoint dengan riwayat lengkap di Pengaturan.'
							)
						: undefined
			};
		case 'rate-limited':
			return {
				text: localText(
					'{1} is rate-limiting requests. Try again later or set your own endpoint in Settings.',
					'{1} membatasi permintaan. Coba lagi nanti atau atur endpoint sendiri di Pengaturan.',
					[error.host]
				)
			};
		case 'network':
			return {
				text: localText(
					'Could not reach {1}. The request did not complete, so this says nothing about whether the transaction exists.',
					'Gagal menghubungi {1}. Karena permintaan belum selesai, keberadaan transaksi belum diketahui.',
					[error.host]
				)
			};
		case 'timeout':
			return {
				text: localText(
					'No response from {1} within 10 seconds.',
					'Tidak ada respons dari {1} dalam 10 detik.',
					[error.host]
				)
			};
		case 'bad-response':
			return {
				text: localText(
					'{1} returned a response QAnchor could not read.',
					'{1} mengembalikan respons yang tidak bisa dibaca QAnchor.',
					[error.host]
				)
			};
		case 'aborted':
			// The caller cancelled (a new lookup, or the page was left): nothing is shown for it.
			throw new Error(
				localText(
					'an aborted lookup has no message',
					'pencarian yang dibatalkan tidak memiliki pesan'
				)
			);
		case 'chain-mismatch':
			return {
				text: localText(
					'This endpoint serves chain ID {1}, but {2} is chain ID {3}.',
					'Endpoint ini melayani chain ID {1}, sedangkan {2} memiliki chain ID {3}.',
					[error.actual, network.name, error.expected]
				)
			};
	}
}
