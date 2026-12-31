/**
 * Compares models on the fixtures. Usage: npm run eval -- <model id> [<model id> ...]
 * Answers are cached in eval/, so only a changed prompt, model or document is asked again.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { getPlatformProxy } from 'wrangler';
import { toAnalysis } from '../src/lib/analysis.ts';
import { readPages } from '../src/lib/pdf.ts';
import type { ModelAnswer } from '../src/lib/schema.ts';
import { analyze } from '../worker/src/analyze.ts';
import { callModel, type ModelEnv } from '../worker/src/model.ts';
import { documentMessages } from '../worker/src/prompt.ts';

const DOCUMENTS = ['contract-pl', 'invoice-pl', 'offer-pl', 'report-en', 'letter-pl'];

interface Run {
  answer: ModelAnswer | null;
  error: string | null;
  seconds: number;
  /** Two calls mean that the first answer was unusable. */
  calls: number;
}

const { env, dispose } = await getPlatformProxy<ModelEnv & Record<string, unknown>>({
  configPath: 'worker/wrangler.jsonc',
});
await mkdir('eval', { recursive: true });

/** The local proxy cannot pass an AbortSignal on, so the time limit is enforced here. */
const ai: ModelEnv['AI'] = {
  run: (model, input, { signal }) =>
    new Promise((resolve, reject) => {
      signal?.addEventListener('abort', () => reject(signal.reason as Error));
      env.AI.run(model, input, {}).then(resolve, reject);
    }),
};

print('| Model | Dokument | Język | Zdania | Czas | Próby | Liczby spoza źródła | Kwoty | Daty |');
print('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const model of process.argv.slice(2)) {
  const rows = await Promise.all(DOCUMENTS.map((name) => evaluate(model, name)));
  rows.forEach(print);
}
await dispose();

async function evaluate(model: string, name: string): Promise<string> {
  const { text, pages } = await readFixture(name);
  const { answer, error, seconds, calls } = await cachedRun(model, name, text);
  const start = `| ${model} | ${name}`;
  if (!answer) return `${start} | błąd: ${error} | | ${seconds.toFixed(1)} s | ${calls} | | | |`;

  const { amounts, dates } = toAnalysis(answer, { fileName: `${name}.pdf`, pages, text });
  const known = new Set(numbersIn(text));
  const invented = numbersIn(answer.summary.join(' ')).filter((number) => !known.has(number));
  return [
    start,
    answer.document.language,
    answer.summary.length,
    `${seconds.toFixed(1)} s`,
    calls,
    invented.join(', ') || 'brak',
    `${amounts.length}/${answer.amounts.length}`,
    `${dates.length}/${answer.dates.length} |`,
  ].join(' | ');
}

async function readFixture(name: string) {
  const data = new Uint8Array(await readFile(`fixtures/${name}.pdf`));
  const task = getDocument({ data, verbosity: 0 });
  try {
    return await readPages(await task.promise);
  } finally {
    await task.destroy();
  }
}

async function cachedRun(model: string, name: string, text: string): Promise<Run> {
  const prompt = documentMessages('')[0]?.content ?? '';
  const key = createHash('sha256')
    .update(`${model}\n${prompt}\n${text}`)
    .digest('hex')
    .slice(0, 12);
  const path = `eval/${model.replaceAll('/', '_')}.${name}.${key}.json`;
  try {
    return JSON.parse(await readFile(path, 'utf8')) as Run;
  } catch {
    // Not cached yet.
  }

  let calls = 0;
  const started = performance.now();
  const run: Run = { answer: null, error: null, seconds: 0, calls: 0 };
  try {
    const response = await analyze(text, (request) => {
      calls++;
      return callModel({ ...env, AI: ai, MODEL: model }, request);
    });
    run.answer = response.answer;
  } catch (error) {
    const { message, cause } = error as Error;
    run.error = cause instanceof Error ? `${message}, ${cause.message.slice(0, 80)}` : message;
  }
  run.seconds = (performance.now() - started) / 1000;
  run.calls = calls;
  // A failed run is not cached, so it is tried again next time.
  if (run.answer) await writeFile(path, JSON.stringify(run, null, 2));
  return run;
}

/** All numbers in a text as plain values: "12 500,00" and "12,500" both become 12500. */
function numbersIn(text: string): number[] {
  const found = text.match(/\d+(?:[\s.,]\d{3})*(?:[.,]\d{1,2})?(?!\d)/g) ?? [];
  return found.map((number) =>
    Number(number.replace(/[\s.,](?=\d{3}(?!\d))/g, '').replace(',', '.')),
  );
}

function print(line: string) {
  process.stdout.write(`${line}\n`);
}
