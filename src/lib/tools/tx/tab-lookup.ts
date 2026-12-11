import { networkById } from '#lib/config/networks.ts';
import { parseTxHash } from '#lib/core/tx/hash.ts';
import type { TxResult } from '#lib/core/tx/types.ts';
import type { Endpoint } from '#lib/net/endpoint.ts';
import { isRecord } from '#lib/state/tab-result.ts';

export type EndpointLabel = Pick<Endpoint, 'host' | 'isOverride'>;

export interface LookupSnapshot {
	networkId: string;
	hash: string;
	checkedAt: number;
	endpoint: EndpointLabel;
	tx: TxResult;
}

// Keep the native-unit amounts exact, including those nested in Bitcoin inputs and outputs.
export function encodeLookup(snapshot: LookupSnapshot): object {
	const { networkId, hash, checkedAt, endpoint, tx } = snapshot;
	return {
		networkId,
		hash,
		checkedAt,
		endpoint: { host: endpoint.host, isOverride: endpoint.isOverride },
		tx: JSON.stringify(tx, (_key, value: unknown) =>
			typeof value === 'bigint' ? { decimal: String(value) } : value
		)
	};
}

const textOrNull = (value: unknown) => value === null || typeof value === 'string';
const integerOrNull = (value: unknown) => value === null || Number.isSafeInteger(value);
const amountOrNull = (value: unknown) => value === null || typeof value === 'bigint';

function isExtra(value: unknown, chain: string): value is TxResult['extra'] {
	if (!isRecord(value) || value.chain !== chain) return false;
	switch (chain) {
		case 'evm':
			return (
				typeof value.nonce === 'bigint' &&
				typeof value.input === 'string' &&
				typeof value.gasLimit === 'bigint' &&
				amountOrNull(value.gasUsed) &&
				amountOrNull(value.effectiveGasPrice) &&
				amountOrNull(value.l1Fee) &&
				textOrNull(value.contractAddress)
			);
		case 'solana':
			return (
				integerOrNull(value.blockTime) &&
				amountOrNull(value.computeUnits) &&
				textOrNull(value.error) &&
				(value.version === 'legacy' || integerOrNull(value.version))
			);
		case 'tron':
			return (
				typeof value.contractType === 'string' &&
				textOrNull(value.result) &&
				textOrNull(value.message) &&
				textOrNull(value.input) &&
				amountOrNull(value.energyUsed) &&
				integerOrNull(value.blockTime)
			);
		case 'bitcoin':
			return (
				Number.isSafeInteger(value.vsize) &&
				integerOrNull(value.blockTime) &&
				Array.isArray(value.inputs) &&
				value.inputs.every(
					(input: unknown) =>
						isRecord(input) &&
						textOrNull(input.txid) &&
						integerOrNull(input.vout) &&
						textOrNull(input.address) &&
						amountOrNull(input.value)
				) &&
				Array.isArray(value.outputs) &&
				value.outputs.every(
					(output: unknown) =>
						isRecord(output) &&
						textOrNull(output.address) &&
						typeof output.type === 'string' &&
						typeof output.value === 'bigint'
				)
			);
		default:
			return false;
	}
}

function isTx(value: unknown, chain: string): value is TxResult {
	return (
		isRecord(value) &&
		(value.status === 'success' || value.status === 'failed' || value.status === 'pending') &&
		textOrNull(value.block) &&
		textOrNull(value.from) &&
		textOrNull(value.to) &&
		amountOrNull(value.valueBase) &&
		amountOrNull(value.fee) &&
		isExtra(value.extra, chain)
	);
}

export function decodeLookup(value: unknown): LookupSnapshot | null {
	if (
		!isRecord(value) ||
		typeof value.networkId !== 'string' ||
		typeof value.hash !== 'string' ||
		typeof value.checkedAt !== 'number' ||
		!Number.isSafeInteger(value.checkedAt) ||
		value.checkedAt < 0 ||
		value.checkedAt > 8.64e15 ||
		!isRecord(value.endpoint) ||
		typeof value.endpoint.host !== 'string' ||
		typeof value.endpoint.isOverride !== 'boolean' ||
		typeof value.tx !== 'string'
	)
		return null;
	const network = networkById(value.networkId);
	if (!network || !parseTxHash(network.chain, value.hash).ok) return null;
	const tx: unknown = JSON.parse(value.tx, (_key, entry: unknown) => {
		if (isRecord(entry) && typeof entry.decimal === 'string' && /^-?\d+$/.test(entry.decimal)) {
			return BigInt(entry.decimal);
		}
		return entry;
	});
	if (!isTx(tx, network.chain)) return null;
	return {
		networkId: network.id,
		hash: value.hash,
		checkedAt: value.checkedAt,
		endpoint: { host: value.endpoint.host, isOverride: value.endpoint.isOverride },
		tx
	};
}
