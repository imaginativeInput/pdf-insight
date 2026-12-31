/** Values stay raw in the JSON. These functions are only for the screen. */

export function formatAmount(value: number, currency: string): string {
  return new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency,
    // Polish formatting leaves "8450,00" ungrouped by default, which looks uneven in a list.
    useGrouping: 'always',
  }).format(value);
}

export function formatDate(isoDate: string): string {
  // UTC on both sides, so the day cannot shift with the time zone of the reader.
  return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

/** Day and time in the time zone of the reader. */
export function formatDateTime(isoDateTime: string): string {
  return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(isoDateTime),
  );
}

export function formatLanguage(code: string): string {
  return new Intl.DisplayNames(['pl'], { type: 'language' }).of(code) ?? code;
}
