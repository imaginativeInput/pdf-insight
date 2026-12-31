import { MAX_PARTS, PAGE_BREAK, SINGLE_CALL_CHARS } from '../../src/lib/limits.ts';

export interface Part {
  text: string;
  firstPage: number;
  lastPage: number;
}

/** How far a cut may move back to find a page or line break. */
const MAX_SHIFT = 2_500;
/** Each part repeats a bit of the previous one, so a sentence on the border is read whole. */
const OVERLAP = 400;

/** Cuts a long text into equal parts at page breaks. A short text stays in one part. */
export function splitDocument(text: string): Part[] {
  const count = Math.min(MAX_PARTS, Math.ceil(text.length / SINGLE_CALL_CHARS));
  const cuts = [0];
  for (let i = 1; i < count; i++) {
    cuts.push(breakBefore(text, Math.floor((text.length * i) / count), [PAGE_BREAK, '\n']));
  }
  return cuts.map((cut, i) => {
    const end = cuts[i + 1] ?? text.length;
    return {
      text: text.slice(cut === 0 ? 0 : breakBefore(text, cut - OVERLAP, ['\n']), end),
      firstPage: pageAt(text, cut),
      lastPage: pageAt(text, end - 1),
    };
  });
}

/** The position after the nearest earlier mark. Marks are tried in the given order. */
function breakBefore(text: string, position: number, marks: string[]): number {
  for (const mark of marks) {
    const found = text.lastIndexOf(mark, position);
    if (found > position - MAX_SHIFT && found !== -1) return found + 1;
  }
  return position;
}

function pageAt(text: string, position: number): number {
  return text.slice(0, position).split(PAGE_BREAK).length;
}
