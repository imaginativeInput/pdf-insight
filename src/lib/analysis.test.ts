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
});
