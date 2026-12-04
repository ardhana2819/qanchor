import { localText } from '#lib/state/language.ts';
import type { AmountError } from '#lib/core/amount/decimal.ts';

// Field errors for amount inputs (design section 7, S-03 and S-04). Each says what to type instead.

export const decimalsErrorMessage = () =>
	localText(
		'Decimals must be a whole number from 0 to 36.',
		'Jumlah desimal harus berupa bilangan bulat dari 0 sampai 36.'
	);

export function describeAmountError(error: AmountError, unit: string): string {
	switch (error.code) {
		case 'empty':
			return localText('Enter a value.', 'Masukkan nilai.');
		case 'too-precise':
			return error.maxDecimals === 0
				? localText('{1} has no decimal places.', '{1} tidak memiliki angka desimal.', [unit])
				: localText(
						'{1} allows at most {2} decimal {3}.',
						'{1} menerima maksimal {2} digit desimal.',
						[unit, error.maxDecimals, error.maxDecimals === 1 ? 'place' : 'places']
					);
		case 'comma':
			return localText(
				'Use . as the decimal separator and no thousands separators.',
				'Gunakan titik sebagai pemisah desimal tanpa pemisah ribuan.'
			);
		case 'whitespace':
			return localText('Remove the spaces inside the number.', 'Hapus spasi di dalam angka.');
		case 'scientific':
			return localText(
				'Write the number in full; scientific notation is not supported.',
				'Tulis angka secara penuh. Notasi ilmiah tidak didukung.'
			);
		case 'plus-sign':
			return localText('Remove the + sign.', 'Hapus tanda +.');
		case 'negative':
			return localText('Amounts cannot be negative.', 'Nominal tidak boleh negatif.');
		case 'not-a-number':
			return localText('Enter a number, for example 1.5.', 'Masukkan angka, misalnya 1.5.');
	}
}

/**
 * An amount parameter such as Balance or Minimum, checked against the token's decimals
 * (FR-020 AC-5): "Balance has more than 6 decimal places."
 */
export function describeParameterError(error: AmountError, label: string): string {
	if (error.code !== 'too-precise') return describeAmountError(error, label);
	return error.maxDecimals === 0
		? localText(
				'{1} cannot have decimal places with 0 decimals.',
				'{1} tidak boleh memiliki angka desimal jika jumlah desimalnya 0.',
				[label]
			)
		: localText(
				'{1} has more than {2} decimal {3}.',
				'{1} memiliki lebih dari {2} digit desimal.',
				[label, error.maxDecimals, error.maxDecimals === 1 ? 'place' : 'places']
			);
}
