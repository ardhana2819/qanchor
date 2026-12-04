import type { UiLanguage } from '#lib/core/i18n/language.ts';
import { explanation } from './catalog.ts';
import { base58, bech32, bech32m } from '@scure/base';
import { decodeBase58Check, encodeBase58Check } from '../encoding/base58check.ts';
import { decodeSegwitAddress } from '../encoding/bech32.ts';
import { PREFIX, VERSION, type BitcoinNetwork } from './bitcoin.ts';
import { generateEvmAddress } from './evm.ts';
import { solanaRiskySamples } from './solana.ts';
import {
	CHAIN_NAMES,
	describeTargetName,
	encodingOf,
	lookAlikeSource,
	variantOption,
	type AddressTarget,
	type RiskyId,
	type VariantId,
	type VariantRow
} from './catalog.ts';
import { generateAddress } from './dispatch.ts';
import type { ChainId } from './types.ts';

// Builds invalid variants and valid-but-risky samples (FR-011); catalog.ts says which apply. Each
// one starts from a fresh valid address, so it differs from a real address in exactly the way its
// reason says.

interface Built {
	address: string;
	reason: string;
	indonesianReason: string;
	sourceChain?: ChainId;
}

interface Spec<Id extends string> {
	id: Id;
	build: (target: AddressTarget) => Built;
}

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BECH32_ALPHABET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';

const middle = (text: string) => Math.floor(text.length / 2);
const replaceAt = (text: string, index: number, c: string) =>
	`${text.slice(0, index)}${c}${text.slice(index + 1)}`;
/** The next character of the alphabet after `c`, wrapping around. */
const nextIn = (alphabet: string, c: string) =>
	alphabet[(alphabet.indexOf(c) + 1) % alphabet.length];

function segwitParts(address: string) {
	const decoded = decodeSegwitAddress(address, Object.values(PREFIX));
	if (!decoded.ok) throw new Error(`not a segwit address: ${decoded.error}`);
	return decoded.value;
}

function base58CheckPayload(address: string): Uint8Array {
	const decoded = decodeBase58Check(address);
	if (!decoded.ok) throw new Error(`not Base58Check: ${decoded.error}`);
	return decoded.value;
}

/** Encodes a witness program with a chosen coder, bypassing the length and version rules. */
function rawSegwit(
	prefix: string,
	version: number,
	program: Uint8Array,
	coder = version === 0 ? bech32 : bech32m
) {
	return coder.encode(prefix, [version, ...coder.toWords(program)]);
}

const VARIANTS: readonly Spec<VariantId>[] = [
	{
		id: 'wrong-checksum',
		build: () => {
			for (;;) {
				const address = generateEvmAddress();
				const index = [...address].findIndex((c, i) => i >= 2 && /[a-fA-F]/.test(c));
				if (index === -1) continue;
				const c = address[index];
				const flipped = c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase();
				return {
					address: replaceAt(address, index, flipped),
					...explanation(
						`Character ${index - 1} should be ${c === c.toLowerCase() ? 'lowercase' : 'uppercase'}, so the EIP-55 checksum does not match.`,
						`Karakter ke-${index - 1} memiliki kapitalisasi yang salah sehingga checksum EIP-55 tidak cocok.`
					)
				};
			}
		}
	},
	{
		id: 'invalid-character',
		build: (target) => {
			const address = generateAddress(target);
			const encoding = encodingOf(target);
			if (encoding === 'eip55') {
				return {
					address: replaceAt(address, middle(address), 'g'),
					...explanation('"g" is not a hex digit.', '"g" bukan digit heksadesimal.')
				};
			}
			if (encoding === 'segwit') {
				const data = address.lastIndexOf('1') + 1;
				return {
					address: replaceAt(address, data + middle(address.slice(data)), 'b'),
					...explanation(
						'"b" is not in the Bech32 alphabet.',
						'"b" tidak ada dalam alfabet Bech32.'
					)
				};
			}
			return {
				address: replaceAt(address, middle(address), '0'),
				...explanation(
					'"0" (zero) is not in the Base58 alphabet.',
					'"0" (nol) tidak ada dalam alfabet Base58.'
				)
			};
		}
	},
	{
		id: 'wrong-length',
		build: (target) => {
			const address = generateAddress(target);
			switch (encodingOf(target)) {
				case 'eip55':
					return {
						address: address.slice(0, -1),
						...explanation(
							'39 hex characters instead of 40.',
							'Berisi 39 karakter heksadesimal dari 40 yang diperlukan.'
						)
					};
				case 'base58':
					return {
						address: base58.encode(base58.decode(address).slice(0, -1)),
						...explanation(
							'Decodes to 31 bytes instead of 32.',
							'Menghasilkan 31 byte saat di-decode dari 32 yang diperlukan.'
						)
					};
				case 'base58check':
					return {
						address: encodeBase58Check(base58CheckPayload(address).slice(0, -1)),
						...explanation(
							'Encodes 20 bytes instead of 21; the checksum itself is valid.',
							'Mengodekan 20 byte dari 21 yang diperlukan. Checksum tetap valid.'
						)
					};
				case 'segwit': {
					const { prefix, version, program } = segwitParts(address);
					return {
						address: rawSegwit(prefix, version, program.slice(0, -1)),
						...explanation(
							`A ${program.length - 1}-byte witness program instead of ${program.length}; the checksum itself is valid.`,
							`Witness program berukuran ${program.length - 1} byte dari ${program.length} yang diperlukan. Checksum tetap valid.`
						)
					};
				}
			}
		}
	},
	{
		id: 'bad-checksum',
		build: (target) => {
			const address = generateAddress(target);
			const last = address.at(-1)!;
			if (encodingOf(target) === 'segwit') {
				const kind = segwitParts(address).version === 0 ? 'Bech32' : 'Bech32m';
				return {
					address: replaceAt(address, address.length - 1, nextIn(BECH32_ALPHABET, last)),
					...explanation(
						`The last character is changed, so the ${kind} checksum does not match.`,
						`Karakter terakhir diubah sehingga checksum ${kind} tidak cocok.`
					)
				};
			}
			return {
				address: replaceAt(address, address.length - 1, nextIn(BASE58_ALPHABET, last)),
				...explanation(
					'The last character is changed, so the Base58Check checksum does not match.',
					'Karakter terakhir diubah sehingga checksum Base58Check tidak cocok.'
				)
			};
		}
	},
	{
		id: 'wrong-network',
		build: (target) => {
			if (target.chain !== 'bitcoin') throw new Error('Bitcoin only');
			const other: BitcoinNetwork = target.network === 'mainnet' ? 'testnet' : 'mainnet';
			const address = generateAddress(target);
			let wrong: string;
			if (target.type === 'p2pkh' || target.type === 'p2sh') {
				const payload = base58CheckPayload(address);
				payload[0] = VERSION[other][target.type];
				wrong = encodeBase58Check(payload);
			} else {
				const { version, program } = segwitParts(address);
				wrong = rawSegwit(PREFIX[other], version, program);
			}
			return {
				address: wrong,
				...explanation(
					`A ${other} address where ${target.network} is selected.`,
					`Alamat ${other} saat jaringan yang dipilih adalah ${target.network}.`
				)
			};
		}
	},
	{
		id: 'wrong-encoding',
		build: (target) => {
			const { prefix, version, program } = segwitParts(generateAddress(target));
			const [used, required] = version === 0 ? [bech32m, 'Bech32'] : [bech32, 'Bech32m'];
			return {
				address: rawSegwit(prefix, version, program, used),
				...explanation(
					`Witness v${version} encoded with ${required === 'Bech32' ? 'Bech32m' : 'Bech32'} instead of ${required} (BIP-350).`,
					`Witness v${version} memakai ${required === 'Bech32' ? 'Bech32m' : 'Bech32'} dan seharusnya memakai ${required} (BIP-350).`
				)
			};
		}
	},
	{
		id: 'mixed-case',
		build: (target) => {
			const address = generateAddress(target);
			const data = address.lastIndexOf('1') + 1;
			const index = [...address].findIndex((c, i) => i >= data && /[a-z]/.test(c));
			return {
				address: replaceAt(address, index, address[index].toUpperCase()),
				...explanation(
					'One letter is uppercase; Bech32 must be all lowercase or all uppercase.',
					'Satu huruf ditulis kapital. Bech32 harus menggunakan satu jenis kapitalisasi untuk seluruh huruf.'
				)
			};
		}
	},
	{
		id: 'missing-prefix',
		build: () => ({
			address: generateEvmAddress().slice(2),
			...explanation(
				'40 hex characters without the 0x prefix.',
				'40 karakter heksadesimal tanpa awalan 0x.'
			)
		})
	},
	{
		id: 'look-alike',
		build: (target) => {
			const source = lookAlikeSource(target);
			return {
				address: generateAddress(source),
				...explanation(
					`Source chain: ${CHAIN_NAMES[source.chain]}. Valid there, not ${describeTargetName(target)}.`,
					`Alamat ini valid di ${CHAIN_NAMES[source.chain]} dan tidak valid untuk target yang dipilih.`
				),
				sourceChain: source.chain
			};
		}
	},
	{
		id: 'whitespace',
		build: (target) => ({
			address: ` ${generateAddress(target)} `,
			...explanation(
				'A space before and after the address.',
				'Ada spasi sebelum dan sesudah alamat.'
			)
		})
	},
	{
		id: 'zero-width',
		build: (target) => {
			const address = generateAddress(target);
			return {
				address: `${address.slice(0, middle(address))}\u200b${address.slice(middle(address))}`,
				...explanation(
					'A zero-width space (U+200B) inside the address; it is invisible when pasted.',
					'Ada spasi lebar nol (U+200B) di dalam alamat yang tidak terlihat saat ditempel.'
				)
			};
		}
	},
	{
		id: 'empty',
		build: () => ({ address: '', ...explanation('No characters at all.', 'Tidak ada karakter.') })
	}
];

const RISKY: readonly Spec<RiskyId>[] = [
	{
		id: 'all-lowercase',
		build: () => ({
			address: generateEvmAddress().toLowerCase(),
			...explanation(
				'Valid, but carries no checksum, so a typo cannot be detected.',
				'Alamat valid tanpa checksum sehingga salah ketik tidak bisa terdeteksi.'
			)
		})
	},
	{
		id: 'zero-address',
		build: () => ({
			address: `0x${'0'.repeat(40)}`,
			...explanation(
				'Valid format, but funds sent here are lost.',
				'Format valid. Dana yang dikirim ke alamat ini akan hilang.'
			)
		})
	},
	{
		id: 'off-curve',
		build: () => ({
			address: solanaRiskySamples()[0].address,
			...explanation(
				'Valid, but not on the ed25519 curve, like a program-derived address: no key can sign for it.',
				'Alamat valid di luar kurva ed25519, seperti program-derived address. Tidak ada kunci yang bisa menandatangani untuk alamat ini.'
			)
		})
	}
];

export function buildVariant(
	target: AddressTarget,
	id: VariantId | RiskyId,
	language: UiLanguage = 'en'
): VariantRow {
	const option = variantOption(target, id);
	const spec = [...VARIANTS, ...RISKY].find((v) => v.id === id);
	if (!option || !spec) throw new RangeError(`variant ${id} does not apply to ${target.chain}`);
	const { indonesianReason, ...built } = spec.build(target);
	return {
		...built,
		...(language === 'id' ? { indonesianReason } : {}),
		variantId: `${target.chain}.${id}`,
		...option
	};
}
