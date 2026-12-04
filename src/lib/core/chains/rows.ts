import { VERSION } from './bitcoin.ts';
import {
	describeTarget,
	explanation,
	MAX_COUNT,
	type AddressRow,
	type AddressTarget,
	type GenerateOptions
} from './catalog.ts';
import { generateAddress } from './dispatch.ts';
import { buildVariant } from './variants.ts';

// One generation (FR-010, FR-011): `count` fresh valid addresses, then one row per selected
// variant. Runs in the address worker.

function validReason(target: AddressTarget) {
	switch (target.chain) {
		case 'evm':
			return explanation(
				'20 bytes with a matching EIP-55 checksum.',
				'20 byte dengan checksum EIP-55 yang cocok.'
			);
		case 'tron':
			return explanation(
				'Base58Check of 0x41 and 20 bytes, starting with T.',
				'Base58Check berisi 0x41 dan 20 byte, diawali T.'
			);
		case 'solana':
			return explanation(
				'Base58 of a 32-byte ed25519 public key.',
				'Base58 dari public key ed25519 berukuran 32 byte.'
			);
		case 'bitcoin': {
			const hex = (n: number) => `0x${n.toString(16).padStart(2, '0')}`;
			switch (target.type) {
				case 'p2pkh':
					return explanation(
						`Base58Check with version byte ${hex(VERSION[target.network].p2pkh)}.`,
						`Base58Check dengan byte versi ${hex(VERSION[target.network].p2pkh)}.`
					);
				case 'p2sh':
					return explanation(
						`Base58Check with version byte ${hex(VERSION[target.network].p2sh)}, a P2SH-wrapped P2WPKH script.`,
						`Base58Check dengan byte versi ${hex(VERSION[target.network].p2sh)} untuk skrip P2WPKH yang dibungkus P2SH.`
					);
				case 'p2wpkh':
					return explanation(
						'Bech32, witness v0, 20-byte key hash.',
						'Bech32, witness v0, hash kunci berukuran 20 byte.'
					);
				case 'p2tr':
					return explanation(
						'Bech32m, witness v1, 32-byte tweaked key (BIP-86).',
						'Bech32m, witness v1, tweaked key berukuran 32 byte (BIP-86).'
					);
			}
		}
	}
}

function validLabel(target: AddressTarget): string {
	switch (target.chain) {
		case 'evm':
			return 'EIP-55 checksum';
		case 'tron':
			return 'Base58Check';
		case 'solana':
			return 'ed25519 public key';
		case 'bitcoin':
			return target.type.toUpperCase();
	}
}

export function generateRows({ target, count, variants, language }: GenerateOptions): AddressRow[] {
	if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
		throw new RangeError(`count must be 1 to ${MAX_COUNT}, got ${count}`);
	}
	const base = { chain: target.chain, ...describeTarget(target) };
	const { reason, indonesianReason } = validReason(target);
	const valid: AddressRow[] = Array.from({ length: count }, () => ({
		...base,
		address: generateAddress(target),
		validity: 'valid',
		variantId: `${target.chain}.valid`,
		label: validLabel(target),
		reason,
		...(language === 'id' ? { indonesianReason } : {})
	}));
	const others: AddressRow[] = variants.map((id) => ({
		...base,
		...buildVariant(target, id, language)
	}));
	return [...valid, ...others];
}
