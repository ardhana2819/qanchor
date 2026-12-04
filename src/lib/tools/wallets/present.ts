import { localText } from '#lib/state/language.ts';
import { NETWORKS, networkById, type Network } from '#lib/config/networks.ts';
import { CHAIN_NAMES } from '#lib/core/chains/catalog.ts';
import type { ChainId } from '#lib/core/chains/types.ts';
import type { FaucetUrlProblem } from '#lib/core/faucets.ts';
import type { AddressProblem } from '#lib/core/wallets.ts';
import type { LookupError } from '#lib/net/request.ts';
import type { StorageErrorCode } from '#lib/storage/db.ts';
import { defectText } from '#lib/tools/address/verdict-text.ts';

// Copy and options for the testnet wallet tracker (design S-08, section 7).

export const CHAIN_OPTIONS = (Object.keys(CHAIN_NAMES) as ChainId[]).map((chain) => ({
	value: chain,
	label: CHAIN_NAMES[chain]
}));

/** The testnets of a chain: the tracker is for testnet wallets. */
export function networkOptions(chain: ChainId): { value: string; label: string }[] {
	return NETWORKS.filter((n) => n.chain === chain && n.testnet).map((n) => ({
		value: n.id,
		label: n.name
	}));
}

/** A stored network id by name; an imported entry may name a network this version lacks. */
export function networkName(networkId: string): string {
	return networkById(networkId)?.name ?? networkId;
}

export function addressProblemText(problem: AddressProblem, chain: ChainId): string {
	switch (problem.kind) {
		case 'empty':
			return localText('Paste the wallet address.', 'Tempel alamat wallet.');
		case 'mainnet':
			return localText(
				'This is a mainnet address. Only testnet Bitcoin addresses can be saved.',
				'Alamat ini adalah alamat mainnet. Hanya alamat Bitcoin testnet yang bisa disimpan.'
			);
		case 'other-chain':
			return localText(
				'This is a valid {1} address, not {2}. Pick the matching chain.',
				'Alamat ini valid untuk {1}. Pilih chain yang sesuai dengan alamat, bukan {2}.',
				[CHAIN_NAMES[problem.chain], CHAIN_NAMES[chain]]
			);
		case 'invalid':
			return problem.defect
				? localText('Not a valid {1} address. {2}', 'Alamat {1} tidak valid. {2}', [
						CHAIN_NAMES[chain],
						defectText(problem.defect)
					])
				: localText('Not a valid {1} address.', 'Alamat {1} tidak valid.', [CHAIN_NAMES[chain]]);
	}
}

export const WRITE_ERRORS: Record<StorageErrorCode, string> = {
	get quota() {
		return localText(
			'Storage is full. Free up space in this browser, then try again.',
			'Penyimpanan penuh. Kosongkan sebagian ruang di browser lalu coba lagi.'
		);
	},
	get unavailable() {
		return localText(
			'Storage is unavailable in this browser session, so nothing was saved.',
			'Penyimpanan tidak tersedia di sesi ini sehingga data belum disimpan.'
		);
	},
	get closed() {
		return localText(
			'QAnchor was updated in another tab. Reload this tab, then try again.',
			'QAnchor diperbarui di tab lain. Muat ulang tab ini lalu coba lagi.'
		);
	},
	get failed() {
		return localText('The change could not be saved.', 'Perubahan gagal disimpan.');
	}
};

export const FAUCET_URL_ERRORS: Record<FaucetUrlProblem, string> = {
	get empty() {
		return localText("Paste the faucet's web address.", 'Tempel alamat web faucet.');
	},
	get invalid() {
		return localText(
			'Not a web address. Paste the full address, starting with https://.',
			'Alamat web tidak valid. Tempel alamat lengkap dengan awalan https://.'
		);
	},
	get scheme() {
		return localText(
			'Only http and https links can be added.',
			'Hanya tautan HTTP dan HTTPS yang bisa ditambahkan.'
		);
	}
};

/** The message for a failed balance refresh; the codes and wording follow FR-042. */
export function balanceErrorText(error: LookupError, network: Network): string {
	switch (error.code) {
		case 'not-found':
			return localText('{1} could not find this address.', '{1} tidak menemukan alamat ini.', [
				error.host
			]);
		case 'rate-limited':
			return localText(
				'{1} is rate-limiting requests. Try again later or set your own endpoint in Settings.',
				'{1} membatasi permintaan. Coba lagi nanti atau atur endpoint sendiri di Pengaturan.',
				[error.host]
			);
		case 'network':
			return localText(
				'Could not reach {1}. The balance could not be read.',
				'Gagal menghubungi {1} sehingga saldo tidak terbaca.',
				[error.host]
			);
		case 'timeout':
			return localText(
				'No response from {1} within 10 seconds.',
				'Tidak ada respons dari {1} dalam 10 detik.',
				[error.host]
			);
		case 'bad-response':
			return localText(
				'{1} returned a response QAnchor could not read.',
				'{1} mengembalikan respons yang tidak bisa dibaca QAnchor.',
				[error.host]
			);
		case 'chain-mismatch':
			return localText(
				'This endpoint serves chain ID {1}, but {2} is chain ID {3}.',
				'Endpoint ini melayani chain ID {1}, sedangkan {2} memiliki chain ID {3}.',
				[error.actual, network.name, error.expected]
			);
		case 'aborted':
			throw new Error(
				localText(
					'an aborted refresh has no message',
					'pembaruan yang dibatalkan tidak memiliki pesan'
				)
			);
	}
}

/** "14:02", the local time a balance was fetched. */
export function clockTime(ms: number): string {
	const date = new Date(ms);
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * "0x5aAe…eAed": the start and end people compare an address by, so the table fits the page.
 * The full address stays available to screen readers, on hover, and through Copy.
 */
export function shortAddress(address: string): string {
	return address.length <= 13 ? address : `${address.slice(0, 6)}…${address.slice(-4)}`;
}
