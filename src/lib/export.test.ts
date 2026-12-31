import { describe, expect, it } from 'vitest';
import { toJsonFile } from './export.ts';
import { formatAmount, formatDate, formatLanguage } from './format.ts';
import { analysisSchema, type Analysis } from './schema.ts';

const analysis: Analysis = {
  document: {
    fileName: 'Zażółć gęślą jaźń.v2.PDF',
    pages: 4,
    language: 'pl',
    type: 'umowa',
    title: 'Umowa serwisowa',
    date: '2026-09-01',
  },
  summary: 'Umowa określa zasady serwisu. Zawarły ją dwie spółki. Trwa 12 miesięcy.',
  keyPoints: ['Okres umowy 12 mies.', 'Serwis w dni robocze.', 'Faktura co miesiąc.'],
  entities: { organizations: ['Żółw sp. z o.o.'], people: [] },
  amounts: [{ value: 12500.5, currency: 'PLN', context: 'wynagrodzenie' }],
  dates: [{ date: '2026-10-01', context: 'termin płatności' }],
  keywords: ['serwis'],
};

describe('toJsonFile', () => {
  it('names the file after the PDF', () => {
    expect(toJsonFile(analysis).name).toBe('Zażółć gęślą jaźń.v2.json');
  });

  it('saves UTF-8 JSON that still passes the public schema, unchanged', async () => {
    const bytes = await toJsonFile(analysis).arrayBuffer();
    const saved: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    expect(analysisSchema.parse(saved)).toEqual(analysis);
    expect(saved).toEqual(analysis);
  });
});

describe('formatting for the screen', () => {
  // Intl separates groups with non-breaking spaces.
  const plain = (text: string) => text.replace(/\s/g, ' ');

  it('shows amounts the Polish way', () => {
    expect(plain(formatAmount(12500.5, 'PLN'))).toBe('12 500,50 zł');
    expect(plain(formatAmount(-1200, 'EUR'))).toMatch(/^[-−]1 200,00 €$/);
  });

  it('shows dates and languages in Polish', () => {
    expect(formatDate('2026-10-01')).toBe('1 października 2026');
    expect(formatLanguage('en')).toBe('angielski');
  });
});
