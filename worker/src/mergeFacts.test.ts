import { describe, expect, it } from 'vitest';
import type { PartFacts } from '../../src/lib/schema.ts';
import { mergeFacts } from './mergeFacts.ts';

const part = (facts: Partial<PartFacts>): PartFacts => ({
  keyPoints: [],
  entities: { organizations: [], people: [] },
  amounts: [],
  dates: [],
  ...facts,
});
const fee = { value: 8450, currency: 'PLN', context: 'abonament', quote: '8 450,00 PLN netto' };
const start = { date: '2026-10-01', context: 'początek', quote: '1 października 2026 r.' };

describe('mergeFacts', () => {
  it('keeps an amount and a date once, even if the context differs', () => {
    const merged = mergeFacts([
      part({ amounts: [fee], dates: [start] }),
      part({
        amounts: [{ ...fee, context: 'opłata miesięczna', quote: '8 450,00\nPLN netto' }],
        dates: [{ ...start, context: 'start umowy' }],
      }),
    ]);
    expect(merged.amounts).toEqual([fee]);
    expect(merged.dates).toEqual([start]);
  });

  it('keeps equal sums that are quoted from different sentences', () => {
    const penalty = { ...fee, context: 'kara umowna', quote: 'kara w wysokości 8 450,00 PLN' };
    const merged = mergeFacts([part({ amounts: [fee] }), part({ amounts: [penalty] })]);
    expect(merged.amounts).toEqual([fee, penalty]);
  });

  it('compares names ignoring case', () => {
    const merged = mergeFacts([
      part({ entities: { organizations: ['Kotwica sp. z o.o.'], people: ['Anna Żurek'] } }),
      part({
        entities: { organizations: ['KOTWICA SP. Z O.O.', 'Most S.A.'], people: ['ANNA ŻUREK'] },
      }),
    ]);
    expect(merged.entities).toEqual({
      organizations: ['Kotwica sp. z o.o.', 'Most S.A.'],
      people: ['Anna Żurek'],
    });
  });
});
