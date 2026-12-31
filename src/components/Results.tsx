import { useId, useState, type KeyboardEvent } from 'react';
import { saveFile, toJsonFile } from '../lib/export.ts';
import type { Analysis } from '../lib/schema.ts';
import { JsonView } from './JsonView.tsx';
import { Report } from './Report.tsx';
import { useFocusOn } from './useFocusOn.ts';

interface ResultsProps {
  analysis: Analysis;
  notices: string[];
  onNewFile: () => void;
}

const TABS = ['Wyniki', 'JSON'] as const;

export function Results({ analysis, notices, onNewFile }: ResultsProps) {
  const headingRef = useFocusOn<HTMLHeadingElement>(analysis);
  const [active, setActive] = useState<(typeof TABS)[number]>('Wyniki');
  const id = useId();

  /** Standard tab keys: arrows move between tabs, Tab leaves the list. */
  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const next = active === 'Wyniki' ? 'JSON' : 'Wyniki';
    setActive(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  }

  return (
    <article className="results">
      <header className="results__head">
        <p className="label results__file">
          <span className="tag tag--type">{analysis.document.type}</span>{' '}
          {analysis.document.fileName}
        </p>
        <h1 ref={headingRef} tabIndex={-1} className="results__title">
          {analysis.document.title ?? analysis.document.fileName}
        </h1>
        <div className="actions">
          <button
            type="button"
            className="button button--main"
            onClick={() => saveFile(toJsonFile(analysis))}
          >
            Pobierz JSON
          </button>
          <button type="button" className="button" onClick={onNewFile}>
            Nowy plik
          </button>
        </div>
      </header>

      {notices.length > 0 && (
        <ul className="notices">
          {notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      )}

      <div role="tablist" aria-label="Widok wyniku" className="tabs" onKeyDown={handleKeys}>
        {TABS.map((tab) => (
          <button
            key={tab}
            id={`${id}-tab-${tab}`}
            type="button"
            role="tab"
            aria-selected={active === tab}
            aria-controls={`${id}-panel`}
            tabIndex={active === tab ? 0 : -1}
            onClick={() => setActive(tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`}>
        {active === 'Wyniki' ? <Report analysis={analysis} /> : <JsonView analysis={analysis} />}
      </div>
    </article>
  );
}
