import { useRef } from 'react';
import { formatDateTime } from '../lib/format.ts';
import type { HistoryEntry } from '../lib/history.ts';

interface HistoryProps {
  entries: HistoryEntry[];
  onOpen: (entry: HistoryEntry) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

export function History({ entries, onOpen, onRemove, onClear }: HistoryProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  return (
    <section className="history">
      <header className="history__head">
        <h2 ref={headingRef} tabIndex={-1} className="label">
          Historia
        </h2>
        <button type="button" className="button button--small" onClick={onClear}>
          Wyczyść historię
        </button>
      </header>
      <ul>
        {entries.map((entry) => {
          const { fileName, type } = entry.analysis.document;
          return (
            <li key={entry.id}>
              <button type="button" className="history__open" onClick={() => onOpen(entry)}>
                <strong>{fileName}</strong>
                <span className="label">
                  {type} · {formatDateTime(entry.savedAt)}
                </span>
              </button>
              <button
                type="button"
                className="button button--small"
                aria-label={`Usuń ${fileName}`}
                onClick={() => {
                  onRemove(entry.id);
                  // The pressed button disappears, so keep the keyboard user in the list.
                  headingRef.current?.focus();
                }}
              >
                Usuń
              </button>
            </li>
          );
        })}
      </ul>
      <p className="history__note">Zapisane tylko w tej przeglądarce</p>
    </section>
  );
}
