import type { ReactNode } from 'react';
import { formatAmount, formatDate, formatLanguage } from '../lib/format.ts';
import type { Analysis } from '../lib/schema.ts';

const MISSING = 'Brak w dokumencie';

export function Report({ analysis }: { analysis: Analysis }) {
  const { document: facts, summary, keyPoints, amounts, dates, entities, keywords } = analysis;
  return (
    <div className="report">
      <Section title="Streszczenie" size="main">
        <p className="summary">{summary}</p>
      </Section>

      <Section title="Najważniejsze" size="side">
        <ol className="points">
          {keyPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ol>
      </Section>

      <Section title="Dokument" size="wide">
        <dl className="facts">
          <Fact name="Tytuł" value={facts.title} />
          <Fact name="Rodzaj" value={facts.type} />
          <Fact name="Data" value={facts.date && formatDate(facts.date)} />
          <Fact name="Język" value={formatLanguage(facts.language)} />
          <Fact name="Strony" value={facts.pages} />
        </dl>
      </Section>

      <Section title="Kwoty" count={amounts.length}>
        <ul className="ledger">
          {amounts.map((amount, index) => (
            <li key={index}>
              <strong>{formatAmount(amount.value, amount.currency)}</strong>
              <span>{amount.context}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Daty" count={dates.length}>
        <ul className="ledger">
          {dates.map((entry, index) => (
            <li key={index}>
              <strong>{formatDate(entry.date)}</strong>
              <span>{entry.context}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Osoby" count={entities.people.length}>
        <Tags items={entities.people} />
      </Section>
      <Section title="Organizacje" count={entities.organizations.length}>
        <Tags items={entities.organizations} />
      </Section>
      <Section title="Słowa kluczowe" count={keywords.length} size="wide">
        <Tags items={keywords} />
      </Section>
    </div>
  );
}

interface SectionProps {
  title: string;
  /** Number of items. Zero shows that the document has none. */
  count?: number;
  /** Width on large screens. The default is half of the row. */
  size?: 'half' | 'main' | 'side' | 'wide';
  children: ReactNode;
}

function Section({ title, count, size = 'half', children }: SectionProps) {
  return (
    <section className={`card card--${size}`}>
      <h2 className="label">
        {title}
        {count ? <span className="card__count">{count}</span> : null}
      </h2>
      {count === 0 ? <p className="missing">{MISSING}</p> : children}
    </section>
  );
}

function Fact({ name, value }: { name: string; value: string | number | null }) {
  return (
    <div>
      <dt className="label">{name}</dt>
      <dd>{value ?? MISSING}</dd>
    </div>
  );
}

function Tags({ items }: { items: string[] }) {
  return (
    <ul className="tags">
      {items.map((item) => (
        <li key={item} className="tag">
          {item}
        </li>
      ))}
    </ul>
  );
}
