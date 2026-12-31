/** Shared by the browser and the Worker. */

/** Separates pages in the extracted text. */
export const PAGE_BREAK = '\f';

/** Longest text for a single model call, about 16,000 tokens in Polish. Longer documents are split. */
export const CHUNK_CHARS = 48_000;

/**
 * Longest document: four parts, about 110 pages. All parts are read at the same time, and one
 * document stays at about a quarter of the daily free quota.
 */
export const MAX_TEXT_CHARS = 4 * CHUNK_CHARS;
