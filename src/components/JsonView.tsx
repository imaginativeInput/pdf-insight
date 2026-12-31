import { useState } from 'react';
import { toJson } from '../lib/export.ts';
import type { Analysis } from '../lib/schema.ts';

export function JsonView({ analysis }: { analysis: Analysis }) {
  const [copyLabel, setCopyLabel] = useState('Kopiuj');
  const json = toJson(analysis);

  async function copy() {
    try {
      await navigator.clipboard.writeText(json);
      setCopyLabel('Skopiowano');
    } catch {
      setCopyLabel('Zaznacz i skopiuj ręcznie');
    }
  }

  return (
    <div className="json">
      <button type="button" className="button" aria-live="polite" onClick={() => void copy()}>
        {copyLabel}
      </button>
      {/* Focusable, so the keyboard can scroll long lines. */}
      <pre tabIndex={0} aria-label="Dane w formacie JSON">
        {json}
      </pre>
    </div>
  );
}
