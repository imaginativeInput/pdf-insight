import type { Analysis } from './schema.ts';

export function toJson(analysis: Analysis): string {
  return JSON.stringify(analysis, null, 2);
}

/** "umowa.pdf" becomes "umowa.json", in UTF-8. */
export function toJsonFile(analysis: Analysis): File {
  const name = `${analysis.document.fileName.replace(/\.pdf$/i, '')}.json`;
  return new File([toJson(analysis)], name, { type: 'application/json' });
}

export function saveFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
}
