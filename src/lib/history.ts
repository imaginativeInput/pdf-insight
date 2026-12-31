import { z } from 'zod';
import { analysisSchema, type Analysis } from './schema.ts';

/** All projects on this github.io address share one storage, so the key names this one. */
const KEY = 'pdf-insight:history:v1';
const MAX_ENTRIES = 10;

const entrySchema = z.object({
  id: z.string(),
  savedAt: z.iso.datetime(),
  /** Warnings that belong to the result, such as skipped pages. */
  notices: z.array(z.string()),
  /** Holds the file name and type too. The PDF and its text are never saved. */
  analysis: analysisSchema,
});

export type HistoryEntry = z.infer<typeof entrySchema>;

/** Newest first. Broken entries are skipped. */
export function loadHistory(): HistoryEntry[] {
  try {
    const stored = z.array(z.unknown()).parse(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
    return stored.flatMap((item) => entrySchema.safeParse(item).data ?? []);
  } catch {
    // Storage is blocked or holds something that is not our list.
    return [];
  }
}

export function addToHistory(analysis: Analysis, notices: string[]): HistoryEntry[] {
  const id = crypto.randomUUID();
  const entry = { id, savedAt: new Date().toISOString(), notices, analysis };
  return save([entry, ...loadHistory()].slice(0, MAX_ENTRIES));
}

export function removeFromHistory(id: string): HistoryEntry[] {
  return save(loadHistory().filter((entry) => entry.id !== id));
}

export function clearHistory(): HistoryEntry[] {
  return save([]);
}

/** Returns what is really stored, so the list on screen never promises more. */
function save(entries: HistoryEntry[]): HistoryEntry[] {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    // Full or blocked storage. History is an extra, the current result stays on screen.
  }
  return loadHistory();
}
