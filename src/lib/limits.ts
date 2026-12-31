/** Shared by the browser and the Worker. */

/** Separates pages in the extracted text. */
export const PAGE_BREAK = '\f';

/**
 * Texts above this length are read in parts at the same time. The model writes about 100 tokens
 * per second, so one call for a 12-page contract took 12 to 32 seconds.
 */
export const SINGLE_CALL_CHARS = 6_000;

export const MAX_PARTS = 4;

/** Longest document, about 110 pages. Keeps one document under a quarter of the daily free quota. */
export const MAX_TEXT_CHARS = 192_000;
