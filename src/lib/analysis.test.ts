import { describe, expect, it } from 'vitest';
import { toAnalysis } from './analysis.ts';
import type { ModelAnswer } from './schema.ts';

const text =
  'Umowa serwisowa\nAbonament wynosi 8 450,00\nPLN netto miesięcznie\fod 1 października 2026 r.';

const answer: ModelAnswer = {
  document: { language: 'pl', type: 'umowa', title: 'Umowa serwisowa', date: null },
  summary: ['To umowa serwisowa.', 'Zawarły ją Kotwica sp. z o.o. i Most S.A.', 'Trwa dwa lata.'],
  keyPoints: ['Abonament', 'Serwis', 'Dwa lata'],
  entities: { organizations: [], people: [] },
  amounts: [
    { value: 8450, currency: 'PLN', context: 'abonament', quote: '8 450,00 PLN netto' },
    { value: 1, currency: 'PLN', context: 'zmyślona kwota', quote: 'łączna wartość 1 PLN' },
  ],
  dates: [
    { date: '2026-10-01', context: 'początek', quote: 'od 1 października 2026 r.' },
    { date: '2030-01-01', context: 'zmyślona data', quote: '1 stycznia 2030 r.' },
  ],
  keywords: ['serwis'],
};

describe('toAnalysis', () => {
  const analysis = toAnalysis(answer, { fileName: 'umowa.pdf', pages: 2, text });

  it('adds the file name and page count from our own code', () => {
    expect(analysis.document).toMatchObject({ fileName: 'umowa.pdf', pages: 2, type: 'umowa' });
  });

  it('joins the sentences into one summary', () => {
    expect(analysis.summary).toBe(
      'To umowa serwisowa. Zawarły ją Kotwica sp. z o.o. i Most S.A. Trwa dwa lata.',
    );
  });

  it('keeps facts quoted across a line break and drops facts that are not in the text', () => {
    expect(analysis.amounts).toEqual([{ value: 8450, currency: 'PLN', context: 'abonament' }]);
    expect(analysis.dates).toEqual([{ date: '2026-10-01', context: 'początek' }]);
  });

  it.each([
    ['1,5 mln zł', 1_500_000, true],
    ['68 080,50 PLN', 68080.5, true],
    ['8 450,00 PLN', 9450, false],
    ['kwota ustalona osobno', 100, false],
  ])('checks that "%s" proves the amount %d: %s', (quote, value, kept) => {
    const amounts = [{ value, currency: 'PLN', context: 'x', quote }];
    const result = toAnalysis({ ...answer, amounts }, { fileName: 'a.pdf', pages: 1, text: quote });
    expect(result.amounts).toHaveLength(kept ? 1 : 0);
  });

  it.each([
    ['1 października 2026 r.', '2026-10-01', true],
    ['01.10.26', '2026-10-01', true],
    ['October 1, 2026', '2026-10-01', true],
    ['w sobotę', '2025-05-24', false],
    ['w październiku 2026 r.', '2026-10-01', false],
  ])('checks that "%s" proves the date %s: %s', (quote, date, kept) => {
    const dates = [{ date, context: 'x', quote }];
    const result = toAnalysis({ ...answer, dates }, { fileName: 'a.pdf', pages: 1, text: quote });
    expect(result.dates).toHaveLength(kept ? 1 : 0);
  });
});
