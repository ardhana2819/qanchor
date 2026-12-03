import type { UiLanguage } from './language.ts';

interface ShellMessages {
	skipToContent: string;
	mainNavigation: string;
	menu: string;
	settings: string;
	build: string;
}

export const shellMessages = {
	en: {
		skipToContent: 'Skip to content',
		mainNavigation: 'Main',
		menu: 'Menu',
		settings: 'Settings',
		build: 'Build'
	},
	id: {
		skipToContent: 'Langsung ke konten',
		mainNavigation: 'Utama',
		menu: 'Menu',
		settings: 'Pengaturan',
		build: 'Build'
	}
} satisfies Record<UiLanguage, ShellMessages>;
