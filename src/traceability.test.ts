import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Completion checks: every shipped functional requirement is named by at least one unit or E2E
// test, so a requirement cannot ship, or stay shipped, without one. Phase 1 (T-046) reads
// docs/prd.md section 5.2, retired requirements skipped; Phase 2 (T-056, completed in T-075 when
// slice 2c shipped) reads section 10.3. Phase 3 (T-084) reads section 11.3 and Phase 4 (T-088)
// reads section 12.2.
// Whether each test passes is CI's job.

const root = join(import.meta.dirname, '..');

function testFiles(dir: string): string[] {
	return readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
		.filter((file) => /\.(test|spec)\.ts$/.test(file))
		.map((file) => join(dir, file));
}

const prd = readFileSync(join(root, 'docs/prd.md'), 'utf8');

/** The `**FR-nnn: Title**` headings between two PRD headings. */
function requirementsBetween(start: string, end: string): { id: string; title: string }[] {
	const section = prd.slice(prd.indexOf(start), prd.indexOf(end));
	return [...section.matchAll(/^\*\*(FR-\d{3}): ([^*]+)\*\*/gm)].map(([, id, title]) => ({
		id,
		title: title.trim()
	}));
}

function phase1Requirements(): { id: string; title: string }[] {
	return requirementsBetween(
		'### 5.2 Functional requirements',
		'## 6. Non-functional requirements'
	).filter(({ title }) => !/^retired/i.test(title));
}

function phase2Requirements(): { id: string; title: string }[] {
	return requirementsBetween(
		'### 10.3 Functional requirements',
		'### 10.4 Non-functional requirements (Phase 2)'
	);
}

const files = [...testFiles('src'), ...testFiles('tests')].filter(
	(file) => !file.endsWith('traceability.test.ts')
);
const sources = files.map((file) => readFileSync(join(root, file), 'utf8'));

/** "FR-nnn: Title" for each requirement no test names. */
const untested = (requirements: { id: string; title: string }[]) =>
	requirements
		.filter(({ id }) => !sources.some((source) => new RegExp(`\\b${id}\\b`).test(source)))
		.map(({ id, title }) => `${id}: ${title}`);

describe('Phase 1 traceability', () => {
	const requirements = phase1Requirements();

	it('reads the requirement list from the PRD', () => {
		expect(requirements.length).toBe(33);
		expect(requirements[0]).toEqual({ id: 'FR-001', title: 'Navigation and routes' });
		expect(requirements.map((r) => r.id)).not.toContain('FR-013');
	});

	it('names every Phase 1 functional requirement in at least one test', () => {
		expect(untested(requirements)).toEqual([]);
	});
});

describe('Phase 2 traceability', () => {
	const requirements = phase2Requirements();

	it('reads the requirement list from the PRD', () => {
		expect(requirements.length).toBe(21);
		expect(requirements[0]).toEqual({ id: 'FR-090', title: 'QA navigation and record routes' });
		expect(requirements.at(-1)?.id).toBe('FR-151');
	});

	it('names every Phase 2 functional requirement in at least one test', () => {
		expect(untested(requirements)).toEqual([]);
	});
});

describe('Phase 3 traceability', () => {
	const requirements = requirementsBetween(
		'### 11.3 Functional requirements',
		'### 11.4 Non-functional requirements'
	).filter(({ title }) => !/^retired/i.test(title));

	it('reads the shipped Phase 3 requirement list from the PRD', () => {
		expect(requirements.map(({ id }) => id)).toEqual([
			'FR-162',
			'FR-163',
			'FR-164',
			'FR-165',
			'FR-166',
			'FR-167',
			'FR-168',
			'FR-169'
		]);
	});

	it('names each shipped Phase 3 requirement in at least one test', () => {
		expect(untested(requirements)).toEqual([]);
	});
});

describe('Phase 4 traceability', () => {
	const requirements = requirementsBetween(
		'### 12.2 Functional requirements',
		'### 12.3 Release criteria'
	);

	it('reads the shipped Phase 4 requirement list from the PRD', () => {
		expect(requirements.map(({ id }) => id)).toEqual(['FR-170', 'FR-171', 'FR-172']);
	});

	it('names each shipped Phase 4 requirement in at least one test', () => {
		expect(untested(requirements)).toEqual([]);
	});
});

describe('Post-MVP localization traceability', () => {
	const requirements = requirementsBetween(
		'## 13. Post-MVP localization',
		'### 13.1 Release criteria'
	);

	it('reads both shipped localization requirements from the PRD', () => {
		expect(requirements.map(({ id }) => id)).toEqual(['FR-173', 'FR-174']);
	});

	it('names each localization requirement in at least one test', () => {
		expect(untested(requirements)).toEqual([]);
	});
});

describe('Post-MVP learning traceability', () => {
	const requirements = requirementsBetween(
		'## 14. Post-MVP learning guides',
		'### 14.1 Release criteria'
	);

	it('reads the learning requirements from the PRD', () => {
		expect(requirements.map(({ id }) => id)).toEqual(['FR-175', 'FR-176', 'FR-177']);
	});

	it('names each learning requirement in at least one test', () => {
		expect(untested(requirements)).toEqual([]);
	});
});
