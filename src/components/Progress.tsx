import type { CSSProperties } from 'react';
import type { State } from '../lib/flow.ts';
import { useFocusOn } from './useFocusOn.ts';

interface ProgressProps {
  state: Extract<State, { stage: 'extracting' | 'analyzing' }>;
  onCancel: () => void;
}

export function Progress({ state, onCancel }: ProgressProps) {
  const headingRef = useFocusOn<HTMLHeadingElement>('progress');
  const isReading = state.stage === 'extracting';
  const share = isReading && state.pages > 0 ? state.page / state.pages : 0;

  let detail = 'Zwykle kilkanaście sekund';
  if (isReading)
    detail = state.pages > 0 ? `Strona ${state.page} z ${state.pages}` : 'Otwieram plik';

  return (
    <section className="panel">
      <span
        className="moon"
        data-mode={isReading ? 'fill' : 'orbit'}
        style={{ '--share': share } as CSSProperties}
        aria-hidden="true"
      />
      <h2 ref={headingRef} tabIndex={-1} className="panel__title">
        {isReading ? 'Czytam dokument…' : 'Wyciągam sedno…'}
      </h2>
      <p className="label">{detail}</p>
      <p className="panel__file">{state.fileName}</p>
      <button type="button" className="button" onClick={onCancel}>
        Anuluj
      </button>
    </section>
  );
}
