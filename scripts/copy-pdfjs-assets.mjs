// pdf.js fetches these at runtime: character maps, standard fonts and image decoders.
import { cpSync } from 'node:fs';

for (const folder of ['cmaps', 'standard_fonts', 'wasm']) {
  cpSync(`node_modules/pdfjs-dist/${folder}`, `public/pdfjs/${folder}`, { recursive: true });
}
