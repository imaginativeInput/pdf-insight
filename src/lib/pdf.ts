import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { AppError } from './errors.ts';
import { findHiddenText } from './visibility.ts';

/** Separates pages in the extracted text. */
export const PAGE_BREAK = '\f';

/** Fewer characters per page than this means there is no usable text layer. */
const MIN_CHARS_PER_PAGE = 20;

export interface PdfText {
  /** Text with line breaks kept and pages separated by PAGE_BREAK. */
  text: string;
  pages: number;
  /** Pages where text invisible to the reader was left out. */
  hiddenTextPages: number[];
  /** Pages with almost no characters, usually scans. */
  pagesWithoutText: number[];
}

export interface ReadOptions {
  signal?: AbortSignal;
  onPage?: (page: number, pages: number) => void;
}

/** Reads the text of a PDF in the browser. The file itself never leaves the device. */
export async function extractText(file: Blob, options: ReadOptions = {}): Promise<PdfText> {
  // Loaded on demand, so opening the site does not download pdf.js.
  // The legacy build also runs in browsers that lack the newest JavaScript features.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();

  const assets = `${import.meta.env.BASE_URL}pdfjs/`;
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: `${assets}cmaps/`,
    standardFontDataUrl: `${assets}standard_fonts/`,
    wasmUrl: `${assets}wasm/`,
  });
  try {
    return await readPages(await task.promise, options);
  } catch (error) {
    throw toAppError(error);
  } finally {
    await task.destroy();
  }
}

export async function readPages(
  doc: PDFDocumentProxy,
  { signal, onPage }: ReadOptions = {},
): Promise<PdfText> {
  const pageTexts: string[] = [];
  const hiddenTextPages: number[] = [];

  for (let number = 1; number <= doc.numPages; number++) {
    signal?.throwIfAborted();
    onPage?.(number, doc.numPages);

    const page = await doc.getPage(number);
    const content = await page.getTextContent();
    const items = content.items.filter((item): item is TextItem => 'str' in item);
    const hidden = await findHiddenText(doc, page, items);
    if (hidden.size > 0) hiddenTextPages.push(number);

    pageTexts.push(
      items.map((item) => (hidden.has(item) ? '' : item.str) + (item.hasEOL ? '\n' : '')).join(''),
    );
    page.cleanup();
  }

  const pagesWithoutText = pageTexts.flatMap((text, index) =>
    text.replace(/\s/g, '').length < MIN_CHARS_PER_PAGE ? [index + 1] : [],
  );
  if (pagesWithoutText.length === doc.numPages) throw new AppError('no_text');
  return {
    text: pageTexts.join(PAGE_BREAK),
    pages: doc.numPages,
    hiddenTextPages,
    pagesWithoutText,
  };
}

/** Translates pdf.js exceptions, which are recognised by name, into our own. */
export function toAppError(error: unknown): unknown {
  if (!(error instanceof Error)) return error;
  if (error.name === 'PasswordException') return new AppError('locked');
  if (error.name === 'InvalidPDFException') return new AppError('damaged');
  return error;
}
