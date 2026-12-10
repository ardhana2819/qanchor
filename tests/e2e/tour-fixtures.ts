import type { Page } from '@playwright/test';

export async function markBlockchainToursSeen(page: Page): Promise<void> {
	await page.addInitScript(() => {
		for (const tool of ['address', 'amounts', 'units', 'tx', 'calldata', 'wallets']) {
			localStorage.setItem(`qanchor.tour.${tool}.v1`, 'seen');
		}
	});
}
