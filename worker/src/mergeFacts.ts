import type { PartFacts } from '../../src/lib/schema.ts';

/** Joins the facts from all parts of a document. Equal facts are kept once, in document order. */
export function mergeFacts(parts: PartFacts[]): PartFacts {
  return {
    keyPoints: parts.flatMap((part) => part.keyPoints),
    entities: {
      organizations: unique(
        parts.flatMap((part) => part.entities.organizations),
        normalize,
      ),
      people: unique(
        parts.flatMap((part) => part.entities.people),
        normalize,
      ),
    },
    // The context is not compared, because each part words it differently.
    amounts: unique(
      parts.flatMap((part) => part.amounts),
      ({ value, currency, quote }) => `${value} ${currency} ${normalize(quote)}`,
    ),
    dates: unique(
      parts.flatMap((part) => part.dates),
      ({ date, quote }) => `${date} ${normalize(quote)}`,
    ),
  };
}

function unique<T>(items: T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = keyOf(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}
