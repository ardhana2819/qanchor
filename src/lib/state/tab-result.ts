type ResultTool = 'address' | 'amounts' | 'dummy' | 'units' | 'tx' | 'calldata';

const fallback = new Map<ResultTool, string | null>();
const storageKey = (tool: ResultTool) => `qanchor.results.${tool}.v1`;

/** Use memory for in-app navigation when the browser blocks session storage. */
export function readTabResult<T>(tool: ResultTool, decode: (value: unknown) => T | null): T | null {
	try {
		const stored = fallback.has(tool)
			? fallback.get(tool)
			: sessionStorage.getItem(storageKey(tool));
		return stored ? decode(JSON.parse(stored)) : null;
	} catch {
		return null;
	}
}

export function writeTabResult(tool: ResultTool, value: object | null): void {
	const serialized = value === null ? null : JSON.stringify(value);
	const key = storageKey(tool);
	try {
		if (serialized === null) sessionStorage.removeItem(key);
		else sessionStorage.setItem(key, serialized);
		fallback.delete(tool);
	} catch {
		fallback.set(tool, serialized);
		// A full quota must not leave an older batch behind on reload.
		try {
			sessionStorage.removeItem(key);
		} catch {
			// The tab can still use the in-memory batch.
		}
	}
}

export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
