import { describe, expect, it } from 'vitest';
import { parseBitcoinTx } from '#lib/core/tx/bitcoin.ts';
import { parseEvmTx } from '#lib/core/tx/evm.ts';
import bitcoin from '#lib/core/tx/fixtures/bitcoin-confirmed.json';
import evm from '#lib/core/tx/fixtures/evm-pending.json';
import solana from '#lib/core/tx/fixtures/solana-transfer.json';
import tron from '#lib/core/tx/fixtures/tron-failed.json';
import { parseSolanaTx } from '#lib/core/tx/solana.ts';
import { parseTronTx } from '#lib/core/tx/tron.ts';
import { decodeLookup, encodeLookup, type LookupSnapshot } from './tab-lookup.ts';

describe('tab lookup snapshot', () => {
	it.each([
		[bitcoin.network, bitcoin.txid, parseBitcoinTx(bitcoin.txid, bitcoin.transaction)],
		[evm.network, evm.hash, parseEvmTx(evm.hash, evm.transaction, evm.receipt)],
		[solana.network, solana.signature, parseSolanaTx(solana.signature, solana.transaction)],
		[tron.network, tron.txID, parseTronTx(tron.txID, tron.transaction, tron.info)]
	] as const)('round-trips the %s result', (networkId, hash, result) => {
		if (!result.ok || result.value === null) throw new Error('Expected a valid fixture');
		const snapshot: LookupSnapshot = {
			networkId,
			hash,
			checkedAt: 1794910246000,
			endpoint: { host: 'example.test', isOverride: true },
			tx: result.value
		};
		const stored: unknown = JSON.parse(JSON.stringify(encodeLookup(snapshot)));
		expect(decodeLookup(stored)).toEqual(snapshot);
	});
});
