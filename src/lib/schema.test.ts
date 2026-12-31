import { describe, expect, it } from 'vitest';
import { analysisSchema, modelAnswerSchema, type Analysis } from './schema.ts';

/** The example from the brief. Its single key point is extended to the required minimum of three. */
const example: Analysis = {
  document: {
    fileName: 'umowa.pdf',
    pages: 4,
    language: 'pl',
    type: 'umowa',
    title: 'Umowa serwisowa',
    date: '2026-09-01',
  },
  summary: 'Umowa określa zasady serwisu. Strony to dwie spółki. Trwa 12 miesięcy.',
  keyPoints: ['Okres umowy 12 mies.', 'Serwis w dni robocze.', 'Faktura co miesiąc.'],
  entities: { organizations: ['Przykład sp. z o.o.'], people: [] },
  amounts: [{ value: 12500, currency: 'PLN', context: 'wynagrodzenie' }],
  dates: [{ date: '2026-10-01', context: 'termin płatności' }],
  keywords: ['serwis', 'SLA'],
};

const withDocument = (change: object) => ({
  ...example,
  document: { ...example.document, ...change },
});

describe('analysisSchema', () => {
  it('accepts a complete result', () => {
    expect(analysisSchema.parse(example)).toEqual(example);
  });

  it('accepts missing information as null or an empty list', () => {
    const sparse = { ...withDocument({ title: null, date: null }), amounts: [], dates: [] };
    expect(analysisSchema.safeParse(sparse).success).toBe(true);
  });

  it.each([
    ['a missing field', { ...example, summary: undefined }],
    ['an unknown document type', withDocument({ type: 'contract' })],
    ['a day that does not exist', withDocument({ date: '2026-02-30' })],
    ['a date in another format', withDocument({ date: '01.09.2026' })],
    ['a language that does not exist', withDocument({ language: 'xx' })],
    [
      'a currency symbol',
      { ...example, amounts: [{ value: 1, currency: 'zł', context: 'opłata' }] },
    ],
    [
      'an amount written as text',
      { ...example, amounts: [{ value: '1', currency: 'PLN', context: 'x' }] },
    ],
    ['two key points', { ...example, keyPoints: ['a', 'b'] }],
    ['eight key points', { ...example, keyPoints: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] }],
  ])('refuses %s', (_, value) => {
    expect(analysisSchema.safeParse(value).success).toBe(false);
  });
});

describe('modelAnswerSchema', () => {
  const { language, type, title, date } = example.document;
  const answer = {
    ...example,
    document: { language, type, title, date },
    summary: ['Raz.', 'Dwa.', 'Trzy.'],
    amounts: example.amounts.map((amount) => ({ ...amount, quote: '12 500,00 zł' })),
    dates: example.dates.map((entry) => ({ ...entry, quote: '1 października 2026 r.' })),
  };

  it('accepts three to five sentences', () => {
    expect(modelAnswerSchema.safeParse(answer).success).toBe(true);
    expect(modelAnswerSchema.safeParse({ ...answer, summary: ['Raz.', 'Dwa.'] }).success).toBe(
      false,
    );
    expect(modelAnswerSchema.safeParse({ ...answer, summary: Array(6).fill('Raz.') }).success).toBe(
      false,
    );
  });

  it('requires a quote for every amount and date', () => {
    expect(modelAnswerSchema.safeParse({ ...answer, amounts: example.amounts }).success).toBe(
      false,
    );
    expect(modelAnswerSchema.safeParse({ ...answer, dates: example.dates }).success).toBe(false);
  });
});
