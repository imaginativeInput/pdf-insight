import { AppError } from './errors.ts';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** The PDF header may be preceded by a few stray bytes, so readers search the first 1024. */
const HEAD_BYTES = 1024;

interface FileFacts {
  name: string;
  size: number;
  /** First bytes of the file. */
  head: Uint8Array;
}

/** Returns the reason a file cannot be used, or null when it can. */
export function checkPdf({ name, size, head }: FileFacts): AppError | null {
  if (!name.toLowerCase().endsWith('.pdf')) return new AppError('not_pdf');
  if (size === 0) return new AppError('empty_file');
  if (size > MAX_FILE_BYTES) return new AppError('too_large', formatMegabytes(size));
  if (!new TextDecoder('latin1').decode(head).includes('%PDF-')) return new AppError('not_pdf');
  return null;
}

/** Returns the single valid PDF from a drop or file picker, or throws an AppError. */
export async function pickPdf(files: readonly File[]): Promise<File> {
  const [file] = files;
  if (files.length > 1) throw new AppError('too_many_files');
  if (!file) throw new AppError('empty_file');

  let head: ArrayBuffer;
  try {
    head = await file.slice(0, HEAD_BYTES).arrayBuffer();
  } catch {
    // A dropped folder looks like a file but cannot be read.
    throw new AppError('not_pdf');
  }

  const problem = checkPdf({ name: file.name, size: file.size, head: new Uint8Array(head) });
  if (problem) throw problem;
  return file;
}

function formatMegabytes(bytes: number): string {
  const megabytes = bytes / (1024 * 1024);
  // Round up, so a file one byte over the limit never reads as "10 MB".
  const rounded = Math.ceil(megabytes * 100) / 100;
  return `${rounded.toLocaleString('pl-PL', { maximumFractionDigits: 2 })} MB`;
}
