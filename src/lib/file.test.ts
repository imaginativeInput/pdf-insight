import { describe, expect, it } from 'vitest';
import { checkPdf, MAX_FILE_BYTES, pickPdf } from './file.ts';

const pdfHead = new TextEncoder().encode('%PDF-1.7\n');
const jpegHead = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

describe('checkPdf', () => {
  it('accepts exactly 10 MB and refuses one byte more', () => {
    expect(checkPdf({ name: 'a.pdf', size: MAX_FILE_BYTES, head: pdfHead })).toBeNull();
    const problem = checkPdf({ name: 'a.pdf', size: MAX_FILE_BYTES + 1, head: pdfHead });
    expect(problem).toMatchObject({ code: 'too_large', detail: '10,01 MB' });
  });

  it('refuses an image renamed to .pdf', () => {
    expect(checkPdf({ name: 'photo.pdf', size: 4, head: jpegHead })?.code).toBe('not_pdf');
  });

  it('refuses another extension, even with a PDF inside', () => {
    expect(checkPdf({ name: 'a.txt', size: 9, head: pdfHead })?.code).toBe('not_pdf');
  });

  it('accepts an upper-case extension and a header after stray bytes', () => {
    const head = new Uint8Array([0xef, 0xbb, 0xbf, ...pdfHead]);
    expect(checkPdf({ name: 'SKAN.PDF', size: 12, head })).toBeNull();
  });

  it('names an empty file', () => {
    expect(checkPdf({ name: 'a.pdf', size: 0, head: new Uint8Array() })?.code).toBe('empty_file');
  });
});

describe('pickPdf', () => {
  const pdf = new File([pdfHead], 'umowa.pdf');

  it('returns the only file', async () => {
    await expect(pickPdf([pdf])).resolves.toBe(pdf);
  });

  it('refuses more than one file', async () => {
    await expect(pickPdf([pdf, pdf])).rejects.toMatchObject({ code: 'too_many_files' });
  });
});
