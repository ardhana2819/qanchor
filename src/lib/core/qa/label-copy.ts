import { englishMessages, type Message } from '#lib/core/i18n/messages.ts';
import { FINDING_TYPE_LABELS, PRIORITY_LABELS, type FindingType, type Priority } from './types.ts';

const PRIORITIES_ID: Record<Priority, string> = {
	critical: 'Kritis',
	high: 'Tinggi',
	medium: 'Sedang',
	low: 'Rendah'
};

const FINDINGS_ID: Record<FindingType, string> = {
	bug: 'Bug',
	question: 'Pertanyaan',
	idea: 'Ide',
	note: 'Catatan'
};

export function priorityLabel(priority: Priority, messages: Message = englishMessages): string {
	return messages(PRIORITY_LABELS[priority], PRIORITIES_ID[priority]);
}

export function findingLabel(type: FindingType, messages: Message = englishMessages): string {
	return messages(FINDING_TYPE_LABELS[type], FINDINGS_ID[type]);
}
