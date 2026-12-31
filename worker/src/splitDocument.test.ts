import { describe, expect, it } from 'vitest';
import { CHUNK_CHARS, MAX_TEXT_CHARS, PAGE_BREAK } from '../../src/lib/limits.ts';
import { splitDocument } from './splitDocument.ts';

/** Every line is unique, so a missing or repeated line is easy to see. */
function documentOf(pages: number, linesPerPage: number): string {
  return Array.from({ length: pages }, (_, page) =>
    Array.from({ length: linesPerPage }, (_, line) => `page ${page + 1} line ${line + 1}`).join(
      '\n',
    ),
  ).join(PAGE_BREAK);
}

describe('splitDocument', () => {
  it('leaves a short document whole', () => {
    expect(splitDocument('Umowa')).toEqual([{ text: 'Umowa', firstPage: 1, lastPage: 1 }]);
  });

  it('cuts at page breaks and covers every line', () => {
    const text = documentOf(100, 90);
    const parts = splitDocument(text);
    expect(parts).toHaveLength(Math.ceil(text.length / CHUNK_CHARS));
    expect(parts[0]?.firstPage).toBe(1);
    expect(parts.at(-1)?.lastPage).toBe(100);
    parts.slice(1).forEach((part, i) => expect(part.firstPage).toBe((parts[i]?.lastPage ?? 0) + 1));

    const seen = new Set(parts.flatMap((part) => part.text.split(/[\n\f]/)));
    expect(text.split(/[\n\f]/).filter((line) => !seen.has(line))).toEqual([]);
  });

  it('starts each part with whole lines from the end of the previous one', () => {
    const [first, second] = splitDocument(documentOf(100, 90));
    const repeated = second?.text.split('\n')[0] ?? '';
    expect(repeated).toMatch(/^page \d+ line \d+$/);
    expect(first?.text).toContain(repeated);
  });

  it('cuts at a line break when one page is very long', () => {
    const parts = splitDocument(documentOf(1, 4000));
    expect(parts.length).toBeGreaterThan(1);
    parts.forEach((part) => expect(part.text).toMatch(/^page 1 line \d+\n/));
  });

  it('never makes more than four parts of the longest allowed text', () => {
    expect(splitDocument('x'.repeat(MAX_TEXT_CHARS))).toHaveLength(4);
  });
});
