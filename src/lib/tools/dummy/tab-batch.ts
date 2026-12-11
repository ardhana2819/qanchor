import { GENERATOR_VERSION } from '#lib/core/dummy/random.ts';
import { FIELD_IDS, PRESETS, settingsErrors, type Settings } from '#lib/core/dummy/settings.ts';
import type { UiLanguage } from '#lib/core/i18n/language.ts';
import { isRecord } from '#lib/state/tab-result.ts';
import { NPWP_FORMATS, PHONE_FORMATS, REALISM_OPTIONS } from './form.ts';

export interface DummyBatch {
	version: number;
	settings: Settings;
	seed: string;
	language: UiLanguage;
}

function isSettings(value: unknown): value is Settings {
	if (
		!isRecord(value) ||
		typeof value.count !== 'number' ||
		!Array.isArray(value.fields) ||
		!value.fields.every((field) => FIELD_IDS.includes(field)) ||
		!PHONE_FORMATS.some(({ value: format }) => format === value.phoneFormat) ||
		!NPWP_FORMATS.some(({ value: format }) => format === value.npwpFormat) ||
		!REALISM_OPTIONS.some(({ value: realism }) => realism === value.realism) ||
		(value.scenario !== null && !PRESETS.some(({ id }) => id === value.scenario)) ||
		!isRecord(value.ages) ||
		!isRecord(value.asOf)
	)
		return false;
	return settingsErrors(value as unknown as Settings).length === 0;
}

export function decodeDummyBatch(value: unknown): DummyBatch | null {
	if (
		!isRecord(value) ||
		value.version !== GENERATOR_VERSION ||
		typeof value.seed !== 'string' ||
		value.seed === '' ||
		(value.language !== 'en' && value.language !== 'id') ||
		!isSettings(value.settings)
	)
		return null;
	return {
		version: value.version,
		seed: value.seed,
		language: value.language,
		settings: value.settings
	};
}
