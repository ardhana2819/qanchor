import { resolve } from '$app/paths';
import { filterFromQuery, filterToQuery, type CaseFilter } from '#lib/core/qa/filter.ts';

export function caseListPath(search: string): '/cases' | `/cases?${string}` {
	const query = filterToQuery(filterFromQuery(search));
	return query ? `/cases?${query}` : '/cases';
}

export function newCaseHref(filter: CaseFilter): string {
	const query = filterToQuery(filter);
	return query ? resolve(`/cases/new?${query}`) : resolve('/cases/new');
}

export function editCasePath(id: string, filter: CaseFilter): `/cases/edit?${string}` {
	return `/cases/edit?${filterToQuery(filter, new URLSearchParams({ id }).toString())}`;
}

export function newRunFromCasesHref(filter: CaseFilter): string {
	const source = new URLSearchParams({ fromCases: filterToQuery(filter) });
	return resolve(`/runs/new?${filterToQuery(filter, source.toString())}`);
}
