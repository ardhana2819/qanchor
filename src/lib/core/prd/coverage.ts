import type { TestCase } from '../qa/types.ts';
import type { Requirement } from './contract.ts';

export function coverageRows(requirements: readonly Requirement[], cases: readonly TestCase[]) {
	const linked = new Map<string, TestCase[]>();
	for (const item of cases) {
		const ids = new Set(item.provenance?.sources.map((source) => source.requirementId));
		for (const id of ids) {
			const matches = linked.get(id);
			if (matches) matches.push(item);
			else linked.set(id, [item]);
		}
	}
	return requirements.map((requirement) => ({
		...requirement,
		cases: linked.get(requirement.id) ?? []
	}));
}
