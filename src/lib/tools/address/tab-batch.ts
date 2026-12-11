import { CHAIN_NAMES, type AddressRow } from '#lib/core/chains/catalog.ts';
import { isRecord } from '#lib/state/tab-result.ts';

interface SavedRow extends AddressRow {
	index: number;
}

export interface AddressBatch {
	rows: SavedRow[];
	filename: string;
}

function isSavedRow(value: unknown): value is SavedRow {
	return (
		isRecord(value) &&
		typeof value.index === 'number' &&
		Number.isSafeInteger(value.index) &&
		value.index > 0 &&
		typeof value.address === 'string' &&
		typeof value.chain === 'string' &&
		Object.hasOwn(CHAIN_NAMES, value.chain) &&
		(value.validity === 'valid' || value.validity === 'invalid' || value.validity === 'risky') &&
		typeof value.type === 'string' &&
		typeof value.network === 'string' &&
		typeof value.variantId === 'string' &&
		typeof value.label === 'string' &&
		typeof value.reason === 'string' &&
		(value.indonesianReason === undefined || typeof value.indonesianReason === 'string')
	);
}

export function decodeAddressBatch(value: unknown): AddressBatch | null {
	if (
		!isRecord(value) ||
		typeof value.filename !== 'string' ||
		!/^addresses-[a-z0-9-]+$/.test(value.filename) ||
		!Array.isArray(value.rows) ||
		value.rows.length === 0 ||
		!value.rows.every(isSavedRow) ||
		new Set(value.rows.map((row) => row.index)).size !== value.rows.length
	)
		return null;
	return { rows: value.rows, filename: value.filename };
}
