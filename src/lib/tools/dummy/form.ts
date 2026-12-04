import { localText } from '#lib/state/language.ts';
import type { CivilDate } from '#lib/core/dummy/dates.ts';
import type { NpwpFormat, PhoneFormat, Realism } from '#lib/core/dummy/fields.ts';
import type { DummyRow } from '#lib/core/dummy/rows.ts';
import {
	FIELD_IDS,
	MAX_AGE,
	MAX_ROWS,
	type FieldId,
	type Settings,
	type SettingsError
} from '#lib/core/dummy/settings.ts';

// The dummy data form (FR-080, FR-084, design S-09): what the controls offer, how typed text
// becomes settings, and the message for each settings error.

export const FIELD_LABELS: Readonly<Record<FieldId, string>> = {
	get name() {
		return localText('Full name', 'Nama lengkap');
	},
	get gender() {
		return localText('Gender', 'Jenis kelamin');
	},
	get birthDate() {
		return localText('Birth date', 'Tanggal lahir');
	},
	nik: 'NIK',
	npwp: 'NPWP',
	get phone() {
		return localText('Phone', 'Nomor telepon');
	},
	get address() {
		return localText('Address', 'Alamat');
	},
	get bank() {
		return localText('Bank account', 'Rekening bank');
	}
};

export const FIELD_OPTIONS = FIELD_IDS.map((id) => ({
	value: id,
	get label() {
		return FIELD_LABELS[id];
	}
}));

export const PHONE_FORMATS: readonly { value: PhoneFormat; label: string }[] = [
	{ value: 'national', label: '08…' },
	{ value: 'plus62', label: '+62 8…' },
	{ value: 'sixtwo', label: '62 8…' }
];

export const NPWP_FORMATS: readonly { value: NpwpFormat; label: string }[] = [
	{
		value: 'legacy',
		get label() {
			return localText('15-digit (XX.XXX.XXX.X-XXX.000)', '15 digit (XX.XXX.XXX.X-XXX.000)');
		}
	},
	{
		value: 'nik',
		get label() {
			return localText('16-digit (same as NIK)', '16 digit (sama dengan NIK)');
		}
	}
];

export const REALISM_OPTIONS: readonly { value: Realism; label: string }[] = [
	{
		value: 'realistic',
		get label() {
			return localText('Realistic', 'Realistis');
		}
	},
	{
		value: 'non-colliding',
		get label() {
			return localText('Non-colliding', 'Tidak bentrok dengan data nyata');
		}
	}
];

/** A whole number as typed (digits only, so "1e3" and "1.0" are rejected), or NaN. */
export function parseWhole(text: string): number {
	const trimmed = text.trim();
	return /^\d{1,9}$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** `YYYY-MM-DD` as typed; whether the date exists is checked with the other settings. */
export function parseIsoDate(text: string): CivilDate {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
	if (!match) return { year: Number.NaN, month: Number.NaN, day: Number.NaN };
	return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** Today in the user's time zone: ages are counted from the date on the user's calendar. */
export function today(now = new Date()): CivilDate {
	return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export interface FormErrors {
	count?: string;
	fields?: string;
	ages?: string;
	asOf?: string;
}

const countErrorMessage = () =>
	localText('Enter a whole number from 1 to {1}.', 'Masukkan bilangan bulat dari 1 sampai {1}.', [
		MAX_ROWS.toLocaleString('en-US')
	]);

/** One message per form control, in the words of design S-09. */
export function formErrors(errors: readonly SettingsError[]): FormErrors {
	const messages: FormErrors = {};
	for (const error of errors) {
		switch (error.code) {
			case 'count':
				messages.count = countErrorMessage();
				break;
			case 'needs-two-rows':
				messages.count ??= localText(
					'This preset needs at least 2 rows.',
					'Preset ini membutuhkan minimal 2 baris.'
				);
				break;
			case 'no-fields':
				messages.fields = localText('Select at least one field.', 'Pilih setidaknya satu kolom.');
				break;
			case 'needs-field':
				messages.fields ??= localText('This preset needs {1}.', 'Preset ini membutuhkan {1}.', [
					error.fields.map((f) => FIELD_LABELS[f]).join(' or ')
				]);
				break;
			case 'ages':
				messages.ages = localText(
					'Enter whole ages from 0 to {1}, the first no more than the second.',
					'Masukkan usia bulat dari 0 sampai {1}. Usia termuda tidak boleh melebihi usia tertua.',
					[MAX_AGE]
				);
				break;
			case 'as-of':
				messages.asOf = localText(
					'Enter a real date as YYYY-MM-DD.',
					'Masukkan tanggal valid dengan format YYYY-MM-DD.'
				);
				break;
		}
	}
	return messages;
}

/** One finished run: the rows and exactly what produced them. */
export interface DummyResult {
	readonly rows: readonly DummyRow[];
	readonly seed: string;
	readonly settings: Settings;
}
