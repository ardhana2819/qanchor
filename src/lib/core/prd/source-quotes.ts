/** Matches whitespace-normalized excerpts while returning the original text for review and storage. */
export function sourceQuotes(source: string): (excerpt: string) => string | null {
	const words: string[] = [];
	const offsets: number[] = [];
	for (const match of source.matchAll(/\S+/gu)) {
		const word = match[0];
		// A collapsed space never starts or ends a trimmed excerpt; only its position matters.
		if (words.length) offsets.push(match.index - 1);
		words.push(word);
		for (let i = 0; i < word.length; i++) offsets.push(match.index + i);
	}
	const normalized = words.join(' ');

	return (excerpt) => {
		const needle = excerpt.trim().replace(/\s+/gu, ' ');
		if (!needle) return null;
		const start = normalized.indexOf(needle);
		return start < 0 ? null : source.slice(offsets[start], offsets[start + needle.length - 1] + 1);
	};
}
