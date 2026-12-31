import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addToHistory, clearHistory, loadHistory, removeFromHistory } from './history.ts';
import type { Analysis } from './schema.ts';

const KEY = 'pdf-insight:history:v1';

const analysisOf = (fileName: string): Analysis => ({
  document: { fileName, pages: 1, language: 'pl', type: 'umowa', title: null, date: null },
  summary: 'Raz. Dwa. Trzy.',
  keyPoints: ['a', 'b', 'c'],
  entities: { organizations: [], people: [] },
  amounts: [],
  dates: [],
  keywords: [],
});
const names = () => loadHistory().map((entry) => entry.analysis.document.fileName);

let items: Map<string, string>;
const storage = {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
};

beforeEach(() => {
  items = new Map([['another-project', 'keep me']]);
  vi.stubGlobal('localStorage', { ...storage });
});

describe('history', () => {
  it('keeps the last ten results, newest first', () => {
    for (let i = 1; i <= 11; i++) addToHistory(analysisOf(`${i}.pdf`), []);
    expect(names()).toHaveLength(10);
    expect(names()[0]).toBe('11.pdf');
    expect(names()).not.toContain('1.pdf');
  });

  it('keeps the warnings of a partial result', () => {
    addToHistory(analysisOf('a.pdf'), ['Pominięto strony 3–5']);
    expect(loadHistory()[0]?.notices).toEqual(['Pominięto strony 3–5']);
  });

  it('removes one entry or all of them, and nothing of other projects', () => {
    addToHistory(analysisOf('a.pdf'), []);
    const [entry] = addToHistory(analysisOf('b.pdf'), []);
    removeFromHistory(entry?.id ?? '');
    expect(names()).toEqual(['a.pdf']);
    expect(clearHistory()).toEqual([]);
    expect(items.get('another-project')).toBe('keep me');
  });

  it.each(['{ not json', '"text"', 'null'])('treats corrupt storage as empty: %s', (value) => {
    items.set(KEY, value);
    expect(loadHistory()).toEqual([]);
    addToHistory(analysisOf('a.pdf'), []);
    expect(names()).toEqual(['a.pdf']);
  });

  it('skips a broken entry and keeps the others', () => {
    const [entry] = addToHistory(analysisOf('a.pdf'), []);
    const broken = { ...entry, analysis: { ...entry?.analysis, keyPoints: [] } };
    items.set(KEY, JSON.stringify([broken, entry]));
    expect(names()).toEqual(['a.pdf']);
  });

  it('survives full storage and shows only what is really saved', () => {
    addToHistory(analysisOf('a.pdf'), []);
    vi.stubGlobal('localStorage', {
      ...storage,
      setItem: () => {
        throw new DOMException('Full', 'QuotaExceededError');
      },
    });
    expect(addToHistory(analysisOf('b.pdf'), []).map((e) => e.analysis.document.fileName)).toEqual([
      'a.pdf',
    ]);
  });

  it('survives blocked storage', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(addToHistory(analysisOf('a.pdf'), [])).toEqual([]);
  });
});
