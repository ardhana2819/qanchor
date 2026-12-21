import {
	CHAIN_NAMES,
	MAX_COUNT,
	TARGETS,
	describeTarget,
	invalidVariantsFor,
	riskySamplesFor,
	type AddressRow,
	type AddressTarget,
	type GenerateOptions
} from '#lib/core/chains/catalog.ts';
import { isRecord } from '#lib/state/tab-result.ts';

interface SavedRow extends AddressRow {
	index: number;
}

export interface AddressBatch {
	rows: SavedRow[];
	filename: string;
	target: AddressTarget;
	settings: Pick<GenerateOptions, 'count' | 'variants'> | null;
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
	const rows = value.rows;
	const first = rows[0];
	const target = TARGETS.find((candidate) => {
		const { type, network } = describeTarget(candidate);
		return candidate.chain === first.chain && type === first.type && network === first.network;
	});
	if (
		!target ||
		rows.some(
			(row) => row.chain !== first.chain || row.type !== first.type || row.network !== first.network
		)
	)
		return null;

	// Older batches contain the target on every row, but deletions make the original count unknown.
	const settings = value.settings;
	if (settings === undefined || settings === null) {
		return { rows, filename: value.filename, target, settings: null };
	}
	if (
		!isRecord(settings) ||
		typeof settings.count !== 'number' ||
		!Number.isInteger(settings.count) ||
		settings.count < 1 ||
		settings.count > MAX_COUNT ||
		!Array.isArray(settings.variants)
	)
		return null;
	const offered = [...invalidVariantsFor(target), ...riskySamplesFor(target)].map(({ id }) => id);
	const savedVariants = settings.variants;
	const variants = offered.filter((id) => savedVariants.includes(id));
	if (variants.length !== savedVariants.length) return null;
	return { rows, filename: value.filename, target, settings: { count: settings.count, variants } };
}
