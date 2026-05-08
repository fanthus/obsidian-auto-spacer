interface Range {
	start: number;
	end: number;
}

interface Replacement {
	start: number;
	end: number;
	value: string;
}

const CJK_RE = /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
const LATIN_WORD_CHAR_RE = /[A-Za-z0-9._-]/;
const WHITESPACE_RE = /\s/;

function charAt(text: string, index: number): string {
	return text[index] ?? "";
}

function isLatinWordChar(char: string): boolean {
	return LATIN_WORD_CHAR_RE.test(char);
}

function isCJK(char: string): boolean {
	return CJK_RE.test(char);
}

function mergeRanges(ranges: Range[]): Range[] {
	if (ranges.length === 0) {
		return [];
	}

	const sorted = [...ranges].sort((a, b) => a.start - b.start);
	const first = sorted[0];
	if (!first) {
		return [];
	}
	const merged: Range[] = [first];

	for (let i = 1; i < sorted.length; i++) {
		const current = sorted[i];
		const last = merged[merged.length - 1];
		if (!current || !last) {
			continue;
		}
		if (current.start <= last.end) {
			last.end = Math.max(last.end, current.end);
			continue;
		}
		merged.push(current);
	}

	return merged;
}

function collectInlineCodeRange(text: string, start: number): Range | null {
	if (charAt(text, start) !== "`") {
		return null;
	}
	const close = text.indexOf("`", start + 1);
	if (close === -1) {
		return null;
	}
	return {start, end: close + 1};
}

function collectWikiLinkRange(text: string, start: number): Range | null {
	if (charAt(text, start) !== "[" || charAt(text, start + 1) !== "[") {
		return null;
	}
	const close = text.indexOf("]]", start + 2);
	if (close === -1) {
		return null;
	}
	return {start, end: close + 2};
}

function collectMarkdownLinkRange(text: string, start: number): Range | null {
	if (charAt(text, start) !== "[" || charAt(text, start + 1) === "[") {
		return null;
	}

	let labelDepth = 1;
	let i = start + 1;
	for (; i < text.length; i++) {
		const ch = charAt(text, i);
		if (ch === "\\") {
			i++;
			continue;
		}
		if (ch === "[") {
			labelDepth++;
			continue;
		}
		if (ch === "]") {
			labelDepth--;
			if (labelDepth === 0) {
				break;
			}
		}
	}

	if (labelDepth !== 0 || charAt(text, i + 1) !== "(") {
		return null;
	}

	let urlDepth = 1;
	let j = i + 2;
	for (; j < text.length; j++) {
		const ch = charAt(text, j);
		if (ch === "\\") {
			j++;
			continue;
		}
		if (ch === "(") {
			urlDepth++;
			continue;
		}
		if (ch === ")") {
			urlDepth--;
			if (urlDepth === 0) {
				return {start, end: j + 1};
			}
		}
	}

	return null;
}

function isTagBoundaryBefore(text: string, idx: number): boolean {
	if (idx === 0) {
		return true;
	}
	const prev = charAt(text, idx - 1);
	return !isLatinWordChar(prev) && !isCJK(prev);
}

function collectTagRange(text: string, start: number): Range | null {
	if (charAt(text, start) !== "#" || !isTagBoundaryBefore(text, start)) {
		return null;
	}
	const next = charAt(text, start + 1);
	if (!next || !isLatinWordChar(next)) {
		return null;
	}

	let i = start + 1;
	while (i < text.length && isLatinWordChar(charAt(text, i))) {
		i++;
	}

	return {start, end: i};
}

function collectExcludedRanges(text: string): Range[] {
	const ranges: Range[] = [];
	let i = 0;

	while (i < text.length) {
		const inlineCode = collectInlineCodeRange(text, i);
		if (inlineCode) {
			ranges.push(inlineCode);
			i = inlineCode.end;
			continue;
		}

		const wikiLink = collectWikiLinkRange(text, i);
		if (wikiLink) {
			ranges.push(wikiLink);
			i = wikiLink.end;
			continue;
		}

		const mdLink = collectMarkdownLinkRange(text, i);
		if (mdLink) {
			ranges.push(mdLink);
			i = mdLink.end;
			continue;
		}

		const tagRange = collectTagRange(text, i);
		if (tagRange) {
			ranges.push(tagRange);
			i = tagRange.end;
			continue;
		}

		i++;
	}

	return mergeRanges(ranges);
}

function isProtected(index: number, ranges: Range[]): boolean {
	for (const range of ranges) {
		if (index < range.start) {
			return false;
		}
		if (index >= range.start && index < range.end) {
			return true;
		}
	}
	return false;
}

function consumeLatinSegment(text: string, start: number): number {
	if (!isLatinWordChar(charAt(text, start))) {
		return start;
	}

	let i = start;
	while (i < text.length && isLatinWordChar(charAt(text, i))) {
		i++;
	}

	while (i < text.length) {
		const spaceStart = i;
		while (i < text.length && charAt(text, i) === " ") {
			i++;
		}
		if (i === spaceStart || i >= text.length || !isLatinWordChar(charAt(text, i))) {
			i = spaceStart;
			break;
		}
		while (i < text.length && isLatinWordChar(charAt(text, i))) {
			i++;
		}
	}

	return i;
}

function firstNonSpaceBefore(text: string, start: number): number {
	let i = start - 1;
	while (i >= 0 && WHITESPACE_RE.test(charAt(text, i))) {
		i--;
	}
	return i;
}

function firstNonSpaceAfter(text: string, end: number): number {
	let i = end;
	while (i < text.length && WHITESPACE_RE.test(charAt(text, i))) {
		i++;
	}
	return i < text.length ? i : -1;
}

function applyReplacements(text: string, replacements: Replacement[]): string {
	let output = text;
	const sorted = [...replacements].sort((a, b) => b.start - a.start);
	for (const replacement of sorted) {
		output = `${output.slice(0, replacement.start)}${replacement.value}${output.slice(replacement.end)}`;
	}
	return output;
}

export function applyWordSpacerToSlice(text: string): string {
	if (!text) {
		return text;
	}

	const excludedRanges = collectExcludedRanges(text);
	const replacements: Replacement[] = [];

	let i = 0;
	while (i < text.length) {
		if (isProtected(i, excludedRanges) || !isLatinWordChar(charAt(text, i))) {
			i++;
			continue;
		}

		const end = consumeLatinSegment(text, i);
		if (end === i) {
			i++;
			continue;
		}

		let hasProtected = false;
		for (let j = i; j < end; j++) {
			if (isProtected(j, excludedRanges)) {
				hasProtected = true;
				break;
			}
		}
		if (hasProtected) {
			i = end;
			continue;
		}

		const leftIdx = firstNonSpaceBefore(text, i);
		const rightIdx = firstNonSpaceAfter(text, end);
		const leftIsCJK = leftIdx >= 0 && isCJK(charAt(text, leftIdx));
		const rightIsCJK = rightIdx >= 0 && isCJK(charAt(text, rightIdx));

		if (leftIsCJK || rightIsCJK) {
			const leftNeedsSpace = leftIsCJK && charAt(text, i - 1) !== " ";
			const rightNeedsSpace = rightIsCJK && charAt(text, end) !== " ";
			const segment = text.slice(i, end);
			replacements.push({
				start: i,
				end,
				value: `${leftNeedsSpace ? " " : ""}\`${segment}\`${rightNeedsSpace ? " " : ""}`
			});
		}

		i = end;
	}

	if (replacements.length === 0) {
		return text;
	}

	return applyReplacements(text, replacements);
}
