import type { UiLanguage } from '#lib/core/i18n/language.ts';
import { formatAmount } from './decimal.ts';

// Edge-case amounts for an amount field under test (FR-021, US-003). Each case is a literal input
// string plus what it probes; it never says what the app under test must do, since that depends on
// that app's spec (FR-021 AC-4). Boundaries are computed on bigint base units, so they stay exact
// up to 78 digits (FR-021 AC-6).

export type AmountCategory =
	| 'Decimals'
	| 'Dust'
	| 'Format'
	| 'Comma vs dot'
	| 'Scientific notation'
	| 'Balance and fee'
	| 'Min and max';

export interface AmountCase {
	/** Typed into the app under test exactly as given, whitespace included (FR-022 AC-1). */
	input: string;
	category: AmountCategory;
	purpose: string;
}

export interface OmittedCases {
	cases: string[];
	reason: string;
}

/** Token parameters in base units; optional ones are left out when the field is empty. */
export interface AmountParams {
	decimals: number;
	balance?: bigint;
	fee?: bigint;
	min?: bigint;
	max?: bigint;
}

export interface AmountCases {
	cases: AmountCase[];
	/** Cases that could not be generated, with the reason (FR-020 AC-3). */
	omitted: OmittedCases[];
}

const DIGITS = '1234567890';

/** "1." followed by `places` digits, e.g. 3 → "1.123". */
function withPlaces(places: number): string {
	return `1.${DIGITS.repeat(Math.ceil(places / DIGITS.length)).slice(0, places)}`;
}

function plural(n: number, one: string, many: string): string {
	return `${n} ${n === 1 ? one : many}`;
}

export function generateAmountCases(
	params: AmountParams,
	language: UiLanguage = 'en'
): AmountCases {
	const message = (english: string, indonesian: string) =>
		language === 'id' ? indonesian : english;
	const { decimals: d, balance, fee, min, max } = params;
	for (const [name, value] of Object.entries({ balance, fee, min, max })) {
		if (value !== undefined && value < 0n) throw new RangeError(`${name} must not be negative`);
	}
	const fmt = (base: bigint) => formatAmount(base, d);
	const unit = fmt(1n);
	const places = plural(
		d,
		message('decimal place', 'angka desimal'),
		message('decimal places', 'angka desimal')
	);
	const cases: AmountCase[] = [];
	const omitted: OmittedCases[] = [];
	const add = (input: string, category: AmountCategory, purpose: string) =>
		cases.push({ input, category, purpose });

	// FR-021 AC-1: always generated.
	add(
		unit,
		'Dust',
		message(
			`Smallest amount the token can represent (1 base unit, ${places}).`,
			`Nominal terkecil yang bisa diwakili token (1 unit dasar, ${places}).`
		)
	);
	if (d > 0) {
		add(
			withPlaces(d),
			'Decimals',
			message(
				`Uses all ${places} the token allows.`,
				`Menggunakan seluruh ${places} yang diizinkan token.`
			)
		);
	} else {
		omitted.push({
			cases: [message('Exactly 0 decimal places', 'Tepat 0 angka desimal')],
			reason: message(
				'With 0 decimals it is the same as the smallest unit.',
				'Dengan 0 desimal, nilainya sama dengan unit terkecil.'
			)
		});
	}
	add(
		withPlaces(d + 1),
		'Decimals',
		message(
			`One decimal place more than the token allows (${plural(d + 1, 'place', 'places')}).`,
			`Satu angka desimal melebihi batas token (${plural(d + 1, 'place', 'places')}).`
		)
	);
	add('0', 'Format', message('Zero amount.', 'Nominal nol.'));
	add('-1', 'Format', message('Negative amount.', 'Nominal negatif.'));
	add('0001', 'Format', message('Leading zeros.', 'Nol di awal angka.'));
	add(
		' 1 ',
		'Format',
		message(
			'Surrounding whitespace (a space before and after).',
			'Spasi sebelum dan sesudah angka.'
		)
	);
	add(
		'1,5',
		'Comma vs dot',
		message('Comma as the decimal separator.', 'Koma sebagai pemisah desimal.')
	);
	add(
		'1,000.50',
		'Comma vs dot',
		message(
			'Comma as the thousands separator, dot as the decimal separator.',
			'Koma sebagai pemisah ribuan, titik sebagai pemisah desimal.'
		)
	);
	add(
		'1.000,50',
		'Comma vs dot',
		message(
			'Dot as the thousands separator, comma as the decimal separator.',
			'Titik sebagai pemisah ribuan, koma sebagai pemisah desimal.'
		)
	);
	add(
		'1e-7',
		'Scientific notation',
		message('Scientific notation for a small amount.', 'Notasi ilmiah untuk nominal kecil.')
	);

	// FR-021 AC-2: balance and fee.
	if (balance === undefined) {
		omitted.push({
			cases: [
				message('Exactly the balance', 'Tepat sebesar saldo'),
				message('Balance plus one unit', 'Saldo ditambah satu unit'),
				message('Balance minus fee', 'Saldo dikurangi biaya'),
				message('Balance minus fee plus one unit', 'Saldo dikurangi biaya, ditambah satu unit')
			],
			reason: message('No balance set.', 'Saldo belum diisi.')
		});
	} else {
		add(fmt(balance), 'Balance and fee', message('Exactly the balance.', 'Tepat sebesar saldo.'));
		add(
			fmt(balance + 1n),
			'Balance and fee',
			message('One base unit more than the balance.', 'Satu unit dasar di atas saldo.')
		);
		if (fee === undefined) {
			omitted.push({
				cases: [
					message('Balance minus fee', 'Saldo dikurangi biaya'),
					message('Balance minus fee plus one unit', 'Saldo dikurangi biaya, ditambah satu unit')
				],
				reason: message('No network fee set.', 'Biaya jaringan belum diisi.')
			});
		} else if (fee > balance) {
			omitted.push({
				cases: [
					message('Balance minus fee', 'Saldo dikurangi biaya'),
					message('Balance minus fee plus one unit', 'Saldo dikurangi biaya, ditambah satu unit')
				],
				reason: message(
					'The fee is greater than the balance, so balance minus fee is negative.',
					'Biaya melebihi saldo, sehingga saldo dikurangi biaya bernilai negatif.'
				)
			});
		} else {
			add(
				fmt(balance - fee),
				'Balance and fee',
				message(
					'Balance minus fee: the most that can be sent with the fee paid from the balance.',
					'Saldo dikurangi biaya. Ini nominal terbesar yang bisa dikirim jika biaya diambil dari saldo.'
				)
			);
			add(
				fmt(balance - fee + 1n),
				'Balance and fee',
				message(
					'One base unit more than balance minus fee: amount plus fee exceeds the balance.',
					'Satu unit dasar di atas saldo dikurangi biaya. Nominal ditambah biaya melebihi saldo.'
				)
			);
		}
	}
	if (fee === undefined) {
		omitted.push({
			cases: [message('Fee greater than balance', 'Biaya melebihi saldo')],
			reason: message('No network fee set.', 'Biaya jaringan belum diisi.')
		});
	} else if (fee === 0n) {
		omitted.push({
			cases: [message('Fee greater than balance', 'Biaya melebihi saldo')],
			reason: message(
				'The fee is 0, so no balance is below it.',
				'Biaya bernilai 0, sehingga saldo tidak bisa lebih kecil.'
			)
		});
	} else {
		add(
			fmt(fee - 1n),
			'Balance and fee',
			message(
				'Use as the balance: one base unit below the fee, so even the smallest amount cannot pay the fee.',
				'Gunakan sebagai saldo. Nilainya satu unit dasar di bawah biaya, sehingga biaya untuk nominal sekecil apa pun tidak bisa dibayar.'
			)
		);
	}

	// FR-021 AC-3: minimum and maximum.
	if (min === undefined) {
		omitted.push({
			cases: ['Minimum', message('Minimum minus one unit', 'Minimum dikurangi satu unit')],
			reason: message('No minimum set.', 'Minimum belum diisi.')
		});
	} else {
		add(fmt(min), 'Min and max', message('Exactly the minimum.', 'Tepat pada nilai minimum.'));
		if (min > 0n) {
			add(
				fmt(min - 1n),
				'Min and max',
				message('One base unit below the minimum.', 'Satu unit dasar di bawah minimum.')
			);
		} else {
			omitted.push({
				cases: [message('Minimum minus one unit', 'Minimum dikurangi satu unit')],
				reason: message(
					'The minimum is 0, so one unit below it is negative (covered by the negative case).',
					'Minimum bernilai 0, sehingga satu unit di bawahnya bernilai negatif dan sudah tercakup oleh kasus nominal negatif.'
				)
			});
		}
	}
	if (max === undefined) {
		omitted.push({
			cases: [
				message('Maximum', 'Maksimum'),
				message('Maximum plus one unit', 'Maksimum ditambah satu unit')
			],
			reason: message('No maximum set.', 'Maksimum belum diisi.')
		});
	} else {
		add(fmt(max), 'Min and max', message('Exactly the maximum.', 'Tepat pada nilai maksimum.'));
		add(
			fmt(max + 1n),
			'Min and max',
			message('One base unit above the maximum.', 'Satu unit dasar di atas maksimum.')
		);
	}

	return { cases, omitted };
}
