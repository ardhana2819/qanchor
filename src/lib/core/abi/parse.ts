import { englishMessages, type Message } from '#lib/core/i18n/messages.ts';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { encodeHex } from '../encoding/hex.ts';
import { err, ok, type Result } from '../result.ts';
import {
	canonicalType,
	elementaryType,
	type AbiFunction,
	type AbiParam,
	type AbiType
} from './types.ts';

// Reads a function signature or a JSON ABI into `AbiFunction`s (FR-050 AC-1, AC-2). A problem is
// one message for a field error on that input (FR-052 AC-5).

class ParseError extends Error {}

const IDENT = /[A-Za-z_$][A-Za-z0-9_$]*/y;
const LOCATIONS = new Set(['memory', 'calldata', 'storage']);

/** `transfer(address,uint256)`; a `function` keyword and parameter names are also accepted. */
export function parseSignature(
	text: string,
	translate: Message = englishMessages
): Result<AbiFunction, string> {
	try {
		return ok(new SignatureReader(text, translate).read());
	} catch (error) {
		if (error instanceof ParseError) return err(error.message);
		throw error;
	}
}

class SignatureReader {
	private pos = 0;

	private readonly text: string;

	constructor(
		text: string,
		private readonly translate: Message
	) {
		this.text = text;
	}

	read(): AbiFunction {
		this.space();
		if (this.text.trim() === '')
			this.fail(
				this.translate(
					'Enter a function signature, e.g. transfer(address,uint256).',
					'Masukkan signature fungsi, misalnya transfer(address,uint256).'
				)
			);
		let name = this.ident(this.translate('a function name', 'nama fungsi'));
		if (name === 'function') {
			this.space();
			name = this.ident(this.translate('a function name', 'nama fungsi'));
		}
		this.space();
		const inputs = this.params();
		this.space();
		if (this.pos < this.text.length) this.unexpected();
		return { name, inputs };
	}

	private params(): AbiParam[] {
		this.expect('(');
		const params: AbiParam[] = [];
		this.space();
		if (this.peek() === ')') {
			this.pos++;
			return params;
		}
		for (;;) {
			params.push(this.param());
			if (this.peek() === ')') {
				this.pos++;
				return params;
			}
			this.expect(',');
		}
	}

	private param(): AbiParam {
		this.space();
		const type = this.type();
		this.space();
		let name = '';
		if (this.atIdent()) {
			name = this.ident(this.translate('a parameter name', 'nama parameter'));
			// Solidity source words that are not part of the ABI type: `address payable`, locations.
			if (name === 'payable' && type.kind === 'address' && this.atNextIdent()) {
				this.space();
				name = this.ident(this.translate('a parameter name', 'nama parameter'));
			}
			if (LOCATIONS.has(name)) {
				this.space();
				name = this.atIdent()
					? this.ident(this.translate('a parameter name', 'nama parameter'))
					: '';
			}
			this.space();
		}
		return { name, type };
	}

	private type(): AbiType {
		let type: AbiType;
		if (this.peek() === '(') {
			type = this.tuple();
		} else {
			const start = this.pos;
			const name = this.ident(this.translate('a type', 'tipe'));
			if (name === 'tuple' && this.peek() === '(') {
				type = this.tuple();
			} else {
				const elementary = elementaryType(name);
				if (elementary === null) {
					this.pos = start;
					this.fail(this.translate(`Unknown type "${name}".`, `Tipe "${name}" tidak dikenal.`));
				}
				type = elementary;
			}
		}
		while (this.peek() === '[') type = { kind: 'array', item: type, length: this.arrayLength() };
		return type;
	}

	private tuple(): AbiType {
		const components = this.params();
		if (components.length === 0)
			this.fail(
				this.translate(
					'A tuple needs at least one component.',
					'Tuple membutuhkan minimal satu komponen.'
				)
			);
		return { kind: 'tuple', components };
	}

	private arrayLength(): number | null {
		this.pos++;
		const digits = /\d*/y;
		digits.lastIndex = this.pos;
		const text = (digits.exec(this.text) as RegExpExecArray)[0];
		this.pos += text.length;
		this.expect(']');
		return text === '' ? null : checkLength(text, this.translate);
	}

	private ident(what: string): string {
		IDENT.lastIndex = this.pos;
		const match = IDENT.exec(this.text);
		if (!match)
			this.fail(
				this.translate(
					`Expected ${what} at character ${this.pos + 1}.`,
					`Karakter ke-${this.pos + 1} memerlukan ${what}.`
				)
			);
		this.pos += match[0].length;
		return match[0];
	}

	/** After whitespace, another identifier follows. */
	private atNextIdent(): boolean {
		const start = this.pos;
		this.space();
		const next = this.atIdent();
		this.pos = start;
		return next;
	}

	private atIdent(): boolean {
		IDENT.lastIndex = this.pos;
		return IDENT.test(this.text);
	}

	private expect(char: string): void {
		this.space();
		if (this.peek() !== char) {
			if (this.pos >= this.text.length)
				this.fail(
					this.translate(`Expected "${char}" at the end.`, `Bagian akhir memerlukan "${char}".`)
				);
			this.fail(
				this.translate(
					`Expected "${char}" at character ${this.pos + 1}, found "${this.peek()}".`,
					`Karakter ke-${this.pos + 1} seharusnya "${char}" tetapi berisi "${this.peek()}".`
				)
			);
		}
		this.pos++;
		this.space();
	}

	private unexpected(): never {
		this.fail(
			this.translate(
				`Unexpected "${this.peek()}" at character ${this.pos + 1}.`,
				`Karakter "${this.peek()}" tidak diharapkan pada posisi ke-${this.pos + 1}.`
			)
		);
	}

	private peek(): string {
		return this.text[this.pos] ?? '';
	}

	private space(): void {
		while (/\s/.test(this.peek())) this.pos++;
	}

	private fail(message: string): never {
		throw new ParseError(message);
	}
}

function checkLength(text: string, translate: Message): number {
	const length = Number(text);
	if (!/^[1-9]\d*$/.test(text) || !Number.isSafeInteger(length)) {
		throw new ParseError(
			translate(
				`Array length "${text}" must be a whole number from 1.`,
				`Panjang array "${text}" harus berupa bilangan bulat mulai dari 1.`
			)
		);
	}
	return length;
}

/**
 * The functions of a JSON ABI: an array of entries, or a build artifact with an `abi` array.
 * Events, errors, and constructors are skipped; an entry without `type` is a function (ABI spec).
 */
export function parseAbiJson(
	text: string,
	translate: Message = englishMessages
): Result<AbiFunction[], string> {
	if (text.trim() === '') return err(translate('Paste a JSON ABI.', 'Tempel ABI berformat JSON.'));
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return err(translate('The ABI is not valid JSON.', 'ABI bukan JSON yang valid.'));
	}
	const entries = isObject(json) && Array.isArray(json.abi) ? json.abi : json;
	if (!Array.isArray(entries))
		return err(
			translate(
				'The ABI must be a JSON array of entries.',
				'ABI harus berupa array JSON berisi entri.'
			)
		);
	const functions: AbiFunction[] = [];
	try {
		entries.forEach((entry, i) => {
			if (!isObject(entry))
				throw new ParseError(
					translate(`Entry ${i + 1} is not an object.`, `Entri ${i + 1} bukan objek.`)
				);
			if (entry.type !== undefined && entry.type !== 'function') return;
			functions.push(jsonFunction(entry, translate(`Entry ${i + 1}`, `Entri ${i + 1}`), translate));
		});
	} catch (error) {
		if (error instanceof ParseError) return err(error.message);
		throw error;
	}
	if (functions.length === 0)
		return err(translate('The ABI has no functions.', 'ABI tidak berisi fungsi.'));
	return ok(functions);
}

function jsonFunction(
	entry: Record<string, unknown>,
	where: string,
	translate: Message
): AbiFunction {
	const name = entry.name;
	if (typeof name !== 'string' || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) {
		throw new ParseError(
			translate(
				`${where} has no valid function name.`,
				`${where} tidak memiliki nama fungsi yang valid.`
			)
		);
	}
	const at = `${where} (${name})`;
	const inputs = entry.inputs ?? [];
	if (!Array.isArray(inputs))
		throw new ParseError(
			translate(`${at}: "inputs" is not an array.`, `${at}: "inputs" bukan array.`)
		);
	return { name, inputs: jsonParams(inputs, at, translate) };
}

function jsonParams(params: unknown[], where: string, translate: Message): AbiParam[] {
	return params.map((param, i) => {
		const at = `${where}, input ${i + 1}`;
		if (!isObject(param))
			throw new ParseError(translate(`${at} is not an object.`, `${at} bukan objek.`));
		const name = param.name ?? '';
		if (typeof name !== 'string')
			throw new ParseError(
				translate(`${at}: "name" is not a string.`, `${at}: "name" bukan string.`)
			);
		return { name, type: jsonType(param, name ? `${where}, input "${name}"` : at, translate) };
	});
}

function jsonType(param: Record<string, unknown>, where: string, translate: Message): AbiType {
	const text = param.type;
	if (typeof text !== 'string')
		throw new ParseError(translate(`${where} has no "type".`, `${where} tidak memiliki "type".`));
	const match = /^([a-z0-9]+)((?:\[\d*\])*)$/.exec(text);
	if (!match)
		throw new ParseError(
			translate(
				`${where} has an unknown type "${text}".`,
				`${where} memiliki tipe "${text}" yang tidak dikenal.`
			)
		);
	let type: AbiType | null;
	if (match[1] === 'tuple') {
		if (!Array.isArray(param.components) || param.components.length === 0) {
			throw new ParseError(
				translate(
					`${where} is a tuple without "components".`,
					`${where} adalah tuple tanpa "components".`
				)
			);
		}
		type = { kind: 'tuple', components: jsonParams(param.components, where, translate) };
	} else {
		type = elementaryType(match[1]);
		if (type === null)
			throw new ParseError(
				translate(
					`${where} has an unknown type "${text}".`,
					`${where} memiliki tipe "${text}" yang tidak dikenal.`
				)
			);
	}
	for (const [, length] of match[2].matchAll(/\[(\d*)\]/g)) {
		type = {
			kind: 'array',
			item: type,
			length: length === '' ? null : checkLength(length, translate)
		};
	}
	return type;
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The canonical signature the selector is hashed from, e.g. `transfer(address,uint256)`. */
export function functionSignature(fn: AbiFunction): string {
	return `${fn.name}(${fn.inputs.map((p) => canonicalType(p.type)).join(',')})`;
}

/** The 4-byte selector: the first 4 bytes of keccak-256 of the canonical signature, as 0x hex. */
export function functionSelector(fn: AbiFunction): string {
	return encodeHex(keccak_256(new TextEncoder().encode(functionSignature(fn))).subarray(0, 4));
}

/** One input field for either form: text starting with `[` or `{` is a JSON ABI. */
export function parseAbiOrSignature(
	text: string,
	translate: Message = englishMessages
): Result<AbiFunction[], string> {
	const trimmed = text.trim();
	if (trimmed.startsWith('[') || trimmed.startsWith('{')) return parseAbiJson(trimmed, translate);
	const fn = parseSignature(trimmed, translate);
	return fn.ok ? ok([fn.value]) : fn;
}
