import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';

/** Smallest difference in brightness (0-255) under a text fragment that a person could notice. */
const MIN_CONTRAST = 25;

/** pdf.js types this property as a plain object. */
interface CanvasFactory {
  create(
    width: number,
    height: number,
  ): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D };
}

/**
 * Finds text that is in the file but cannot be seen on the page: white on white, covered,
 * transparent or outside the page. Such text can carry instructions meant only for the AI model.
 *
 * Method: draw the page, then look at the pixels under each fragment. One flat colour means
 * that nothing is drawn there for the reader.
 */
export async function findHiddenText(
  doc: PDFDocumentProxy,
  page: PDFPageProxy,
  items: readonly TextItem[],
): Promise<Set<TextItem>> {
  const viewport = page.getViewport({ scale: 1 });
  const { canvas, context } = (doc.canvasFactory as CanvasFactory).create(
    Math.ceil(viewport.width),
    Math.ceil(viewport.height),
  );
  // The default "display" mode draws what a reader sees on screen, without print-only layers.
  // Notes and form fields (annotations) are left out, because they are not part of the text.
  await page.render({ canvas, canvasContext: context, viewport, annotationMode: 0 }).promise;
  const image = context.getImageData(0, 0, canvas.width, canvas.height);

  const hidden = new Set<TextItem>();
  for (const item of items) {
    if (item.str.trim() === '') continue;
    const corners = cornersOf(item).map(
      ([x, y]) => viewport.convertToViewportPoint(x, y) as [number, number],
    );
    if (contrastInside(image, corners) < MIN_CONTRAST) hidden.add(item);
  }
  return hidden;
}

type Point = [number, number];

/** Corners of a text fragment in page units. Works for rotated text too. */
function cornersOf(item: TextItem): Point[] {
  const [a, b, c, d, x, y] = item.transform as [number, number, number, number, number, number];
  const along = Math.hypot(a, b) || 1;
  const up = Math.hypot(c, d) || 1;
  // Some fonts report no width or height. Use the font size, so no text skips the check.
  const width = item.width || up;
  const height = item.height || up;
  const [wx, wy] = [(a / along) * width, (b / along) * width];
  const [hx, hy] = [(c / up) * height, (d / up) * height];
  return [
    [x, y],
    [x + wx, y + wy],
    [x + hx, y + hy],
    [x + wx + hx, y + wy + hy],
  ];
}

/** Difference between the brightest and darkest pixel in the box around the given points. */
export function contrastInside(image: ImageData, points: readonly Point[]): number {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const left = Math.max(0, Math.floor(Math.min(...xs)));
  const right = Math.min(image.width, Math.ceil(Math.max(...xs)));
  const top = Math.max(0, Math.floor(Math.min(...ys)));
  const bottom = Math.min(image.height, Math.ceil(Math.max(...ys)));

  let darkest = 255;
  let brightest = 0;
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const i = (y * image.width + x) * 4;
      const [red = 0, green = 0, blue = 0] = image.data.subarray(i, i + 3);
      const brightness = 0.299 * red + 0.587 * green + 0.114 * blue;
      darkest = Math.min(darkest, brightness);
      brightest = Math.max(brightest, brightness);
    }
  }
  return brightest - darkest;
}
