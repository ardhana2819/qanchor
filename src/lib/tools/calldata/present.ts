import { localText } from '#lib/state/language.ts';
import type { AbiValue, DecodeError } from '#lib/core/abi/decode.ts';
import { canonicalType, type AbiParam, type AbiType } from '#lib/core/abi/types.ts';

// Turns decoded arguments into table rows and errors into copy (design S-06, section 7).

export interface ArgumentRow {
	key: string;
	/** 1-based argument number; nested values keep their argument's number. */
	index: number;
	/** Path inside the argument, e.g. `orders[0].maker`; empty for an unnamed top-level value. */
	name: string;
	type: string;
	value: string;
}

/** One row per value; arrays and tuples become one row per item, named by their path. */
export function argumentRows(params: AbiParam[], args: AbiValue[]): ArgumentRow[] {
	const rows: ArgumentRow[] = [];
	params.forEach((param, i) => flatten(rows, i + 1, param.name, param.type, args[i]));
	return rows;
}

function flatten(rows: ArgumentRow[], index: number, name: string, type: AbiType, value: AbiValue) {
	const add = (text: string) =>
		rows.push({ key: `${index}:${name}`, index, name, type: canonicalType(type), value: text });
	if (value.kind === 'array' && type.kind === 'array') {
		if (value.items.length === 0) return add(localText('Empty array', 'Array kosong'));
		value.items.forEach((item, i) => flatten(rows, index, `${name}[${i}]`, type.item, item));
		return;
	}
	if (value.kind === 'tuple' && type.kind === 'tuple') {
		value.items.forEach((item, i) => {
			const component = type.components[i];
			const part = component.name || String(i);
			flatten(rows, index, name ? `${name}.${part}` : part, component.type, item);
		});
		return;
	}
	add(scalar(value));
}

function scalar(value: AbiValue): string {
	switch (value.kind) {
		case 'uint':
		case 'int':
			// Exact decimal, never rounded (FR-050 AC-4).
			return value.value.toString();
		case 'bool':
			return String(value.value);
		case 'array':
		case 'tuple':
			throw new Error(
				localText(
					'a nested value does not match its type',
					'nilai di dalamnya tidak cocok dengan jenis data'
				)
			);
		default:
			return value.value;
	}
}

export const CALLDATA_COPY = {
	get empty() {
		return localText('Paste calldata to decode.', 'Tempel calldata untuk menjalankan decode.');
	},
	get format() {
		return localText(
			'Calldata must be hex with an even number of digits.',
			'Calldata harus berupa heksadesimal dengan jumlah digit genap.'
		);
	},
	get noSelector() {
		return localText(
			'No function selector (plain transfer or empty data).',
			'Tidak ada selector fungsi. Data mungkin kosong atau berasal dari transfer biasa.'
		);
	}
} as const;

/** Title and text for a decode that produced nothing (FR-052 AC-3, AC-4). */
export function decodeErrorCopy(error: DecodeError): { title: string; text: string } {
	if (error.kind === 'selector-mismatch') {
		return {
			title: localText('Selector mismatch', 'Selector tidak cocok'),
			text: localText(
				'Selector mismatch: calldata {1}, ABI {2}.',
				'Selector tidak cocok: calldata {1}, ABI {2}.',
				[error.calldata, error.abi.join(', ')]
			)
		};
	}
	return {
		title: localText('Decoding failed', 'Decode gagal'),
		text: localText(
			'{1} Nothing was decoded: the data does not match these argument types.',
			'{1} Decode gagal karena data tidak cocok dengan tipe argumen.',
			[error.message]
		)
	};
}

export function extraBytesCopy(count: number): string {
	return localText(
		'{1} extra {2} after the arguments. They are not part of the call as decoded.',
		'Ada {1} {2} tambahan setelah argumen, di luar hasil decode.',
		[count, count === 1 ? 'byte' : 'bytes']
	);
}
