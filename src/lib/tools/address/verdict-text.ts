import { localText } from '#lib/state/language.ts';
import { CHAIN_NAMES, type AddressTarget } from '#lib/core/chains/catalog.ts';
import type { AddressDefect, AddressRisk } from '#lib/core/chains/types.ts';
import type { InputIssue, Verdict } from '#lib/core/chains/verdict.ts';

// Words for the Validate tab (FR-014, design section 7 S-02).

const TYPE_NAMES = { p2pkh: 'P2PKH', p2sh: 'P2SH', p2wpkh: 'P2WPKH', p2tr: 'P2TR' } as const;

/** "Bitcoin · P2TR · mainnet", "EVM · any network". */
export function targetName(target: AddressTarget): string {
	if (target.chain === 'bitcoin') {
		return `Bitcoin · ${TYPE_NAMES[target.type]} · ${target.network}`;
	}
	return localText('{1} · any network', '{1} · semua jaringan', [CHAIN_NAMES[target.chain]]);
}

const DEFECTS: Record<AddressDefect, string> = {
	get empty() {
		return localText('Nothing to check.', 'Tidak ada alamat untuk diperiksa.');
	},
	get 'missing-prefix'() {
		return localText('The 0x prefix is missing.', 'Awalan 0x tidak ada.');
	},
	get 'wrong-prefix'() {
		return localText(
			'The prefix does not belong to this format.',
			'Awalan tidak sesuai dengan format ini.'
		);
	},
	get 'wrong-length'() {
		return localText(
			'The length is wrong for this format.',
			'Panjang tidak sesuai dengan format ini.'
		);
	},
	get 'invalid-character'() {
		return localText(
			'It contains a character this format does not allow.',
			'Ada karakter yang tidak diizinkan oleh format ini.'
		);
	},
	get 'bad-checksum'() {
		return localText('Checksum does not match.', 'Checksum tidak cocok.');
	},
	get 'wrong-network'() {
		return localText(
			'The prefix belongs to another network.',
			'Awalan ini dipakai oleh jaringan lain.'
		);
	},
	get 'wrong-type'() {
		return localText(
			'It encodes another address type.',
			'Encoding ini digunakan oleh jenis alamat lain.'
		);
	},
	get 'wrong-encoding'() {
		return localText(
			'Bech32 and Bech32m are mixed up: witness v0 uses Bech32, v1 and later use Bech32m.',
			'Bech32 dan Bech32m tertukar. Witness v0 memakai Bech32, sementara v1 ke atas memakai Bech32m.'
		);
	},
	get 'mixed-case'() {
		return localText(
			'It mixes uppercase and lowercase letters, which Bech32 does not allow.',
			'Bech32 tidak menerima campuran huruf besar dan kecil.'
		);
	}
};

const RISKS: Record<AddressRisk, string> = {
	get 'no-checksum'() {
		return localText(
			'No EIP-55 checksum, so a typo in it cannot be detected.',
			'Alamat ini tidak memiliki checksum EIP-55 sehingga salah ketik tidak bisa dideteksi.'
		);
	},
	get 'zero-address'() {
		return localText(
			'The zero address: funds sent here are lost.',
			'Alamat nol. Dana yang dikirim ke sini akan hilang.'
		);
	},
	get 'off-curve'() {
		return localText(
			'Off the ed25519 curve, like a program-derived address: no key can sign for it.',
			'Alamat berada di luar kurva ed25519 seperti program-derived address. Tidak ada key yang bisa menandatangani untuk alamat ini.'
		);
	}
};

/** Why an address fails a format, in one sentence (also the wallet form's field error). */
export function defectText(defect: AddressDefect): string {
	return DEFECTS[defect];
}

export function riskText(risk: AddressRisk): string {
	return RISKS[risk];
}

export interface VerdictText {
	tone: 'valid' | 'risky' | 'invalid';
	headline: string;
	details: string[];
}

/** One line for the verdict, plus the lines that explain it. */
export function verdictText(verdict: Verdict): VerdictText {
	if (verdict.kind === 'invalid') {
		return {
			tone: 'invalid',
			headline: localText(
				'Not valid for any supported chain.',
				'Tidak valid untuk chain yang didukung.'
			),
			details: [
				DEFECTS[verdict.defect],
				...(verdict.closest
					? [
							localText('Closest match: {1}.', 'Format yang paling mirip: {1}.', [
								targetName(verdict.closest)
							])
						]
					: [])
			]
		};
	}
	const { matches } = verdict;
	const risks = matches.flatMap((m) => (m.risk ? [RISKS[m.risk]] : []));
	const tone = risks.length > 0 ? 'risky' : 'valid';
	if (matches.length > 1) {
		return {
			tone,
			headline: localText(
				'Matches {1} formats. The format alone cannot tell them apart.',
				'Cocok dengan {1} format. Format saja tidak cukup untuk membedakannya.',
				[matches.length]
			),
			details: risks
		};
	}
	const [{ target }] = matches;
	// One format, but every network of the chain shares it (FR-014 AC-2).
	const shared =
		target.chain === 'bitcoin'
			? []
			: [
					target.chain === 'evm'
						? localText(
								'The same address is valid on every EVM network, mainnet or testnet; the format alone cannot tell them apart.',
								'Alamat yang sama valid di semua jaringan EVM, baik mainnet maupun testnet. Formatnya tidak membedakan jaringan.'
							)
						: localText(
								'{1} mainnet and testnets share this format; the format alone cannot tell them apart.',
								'Mainnet dan testnet {1} memakai format yang sama. Format ini tidak membedakan jaringan.',
								[CHAIN_NAMES[target.chain]]
							)
				];
	return {
		tone,
		// The badge says Valid or Risky in words, so the headline names the format only.
		headline: targetName(target),
		details: [...risks, ...shared]
	};
}

const CHARACTER_NAMES: Record<number, string> = {
	0x200b: 'ZERO WIDTH SPACE',
	0x200c: 'ZERO WIDTH NON-JOINER',
	0x200d: 'ZERO WIDTH JOINER',
	0x2060: 'WORD JOINER',
	0xfeff: 'ZERO WIDTH NO-BREAK SPACE',
	0x00ad: 'SOFT HYPHEN'
};

export function issueText(issue: InputIssue): string {
	if (issue.kind === 'whitespace')
		return localText(
			'Whitespace before or after the address.',
			'Ada spasi sebelum atau sesudah alamat.'
		);
	const code = `U+${issue.codePoint.toString(16).toUpperCase().padStart(4, '0')}`;
	return localText(
		'An invisible character, {1} {2}, at position {3}.',
		'Ada karakter tak terlihat, {1} {2}, pada posisi {3}.',
		[code, CHARACTER_NAMES[issue.codePoint], issue.position]
	);
}
