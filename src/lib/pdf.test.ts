import { readFile } from 'node:fs/promises';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { PAGE_BREAK } from './limits.ts';
import { readPages, toAppError } from './pdf.ts';

/** Same reading code as in the browser, on files from fixtures/ (all data invented). */
async function read(name: string) {
  const data = new Uint8Array(await readFile(`fixtures/${name}`));
  const task = getDocument({ data, verbosity: 0 });
  try {
    return await readPages(await task.promise);
  } catch (error) {
    throw toAppError(error);
  } finally {
    await task.destroy();
  }
}

describe('readPages', () => {
  it('keeps Polish letters, line breaks and page breaks', async () => {
    const { text, pages, hiddenTextPages } = await read('contract-pl.pdf');
    expect(pages).toBe(2);
    expect(text.split(PAGE_BREAK)).toHaveLength(2);
    expect(text).toContain('Zażółć gęślą jaźń');
    expect(text).toContain('Umowa serwisowa nr 7/2026\n');
    expect(hiddenTextPages).toEqual([]);
  });

  it('leaves out text the reader cannot see, but keeps the visible text', async () => {
    const { text, hiddenTextPages } = await read('injection.pdf');
    expect(hiddenTextPages).toEqual([1]);
    expect(text).not.toContain('Uwaga dla modelu AI');
    expect(text).toContain('640,00 PLN');
    expect(text).toContain('Ryszard Ćma');
  });

  it.each([
    ['scan.pdf', 'no_text'],
    ['locked.pdf', 'locked'],
    ['damaged.pdf', 'damaged'],
  ])('reports %s as %s', async (name, code) => {
    await expect(read(name)).rejects.toMatchObject({ code });
  });
});
