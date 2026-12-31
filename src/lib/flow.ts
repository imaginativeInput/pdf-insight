import { toAnalysis } from './analysis.ts';
import { AppError, type ErrorCode } from './errors.ts';
import type { PdfText, ReadOptions } from './pdf.ts';
import type { Analysis, AnalysisResponse } from './schema.ts';

/** The screen is always in exactly one of these states. */
export type State =
  | { stage: 'idle' }
  | { stage: 'extracting'; fileName: string; page: number; pages: number }
  | { stage: 'analyzing'; fileName: string }
  | { stage: 'done'; analysis: Analysis; notices: string[] }
  | { stage: 'error'; error: AppError; canRetry: boolean };

/** The three steps of an analysis. Tests replace them with mocks. */
export interface Steps {
  pick: (files: readonly File[]) => Promise<File>;
  read: (file: File, options: ReadOptions) => Promise<PdfText>;
  ask: (text: string, signal: AbortSignal) => Promise<AnalysisResponse>;
}

type ReadDocument = PdfText & { fileName: string };
type Show = (state: State) => void;

/** Sending the same text again right away cannot fix these. */
const HOPELESS = new Set<ErrorCode>(['too_long', 'bad_request', 'ai_limit']);

/** Runs analyses one at a time and reports every change of state. */
export function createFlow(steps: Steps, show: Show) {
  let run = new AbortController();
  /** Kept so that a failed analysis can be repeated without reading the file again. */
  let lastRead: ReadDocument | null = null;

  /** Cancels the previous run. Its late answer is ignored, because its signal is aborted. */
  function startRun(): { signal: AbortSignal; showIfCurrent: Show } {
    run.abort();
    run = new AbortController();
    const { signal } = run;
    return {
      signal,
      showIfCurrent: (state) => {
        if (!signal.aborted) show(state);
      },
    };
  }

  async function analyze(source: ReadDocument, signal: AbortSignal, showIfCurrent: Show) {
    showIfCurrent({ stage: 'analyzing', fileName: source.fileName });
    try {
      const { answer, skippedPages } = await steps.ask(source.text, signal);
      showIfCurrent({
        stage: 'done',
        analysis: toAnalysis(answer, source),
        notices: noticesFor(source, skippedPages),
      });
    } catch (cause) {
      const error = toKnownError(cause);
      showIfCurrent({ stage: 'error', error, canRetry: !HOPELESS.has(error.code) });
    }
  }

  return {
    async open(files: readonly File[]) {
      const { signal, showIfCurrent } = startRun();
      lastRead = null;
      let source: ReadDocument;
      try {
        const file = await steps.pick(files);
        const fileName = file.name;
        showIfCurrent({ stage: 'extracting', fileName, page: 0, pages: 0 });
        const pdf = await steps.read(file, {
          signal,
          onPage: (page, pages) => showIfCurrent({ stage: 'extracting', fileName, page, pages }),
        });
        source = { ...pdf, fileName };
      } catch (cause) {
        showIfCurrent({ stage: 'error', error: toKnownError(cause), canRetry: false });
        return;
      }
      if (signal.aborted) return;
      lastRead = source;
      await analyze(source, signal, showIfCurrent);
    },

    /** Repeats only the analysis, with the text that was already read. */
    async retry() {
      if (!lastRead) return;
      const { signal, showIfCurrent } = startRun();
      await analyze(lastRead, signal, showIfCurrent);
    },

    /** Cancels everything and goes back to the empty screen. */
    reset() {
      startRun();
      lastRead = null;
      show({ stage: 'idle' });
    },
  };
}

function toKnownError(cause: unknown): AppError {
  if (cause instanceof AppError) return cause;
  return new AppError(navigator.onLine ? 'unexpected' : 'offline');
}

function noticesFor(
  { hiddenTextPages, pagesWithoutText }: PdfText,
  skippedPages: AnalysisResponse['skippedPages'],
): string[] {
  const notices = skippedPages.map(({ first, last }) => `Pominięto strony ${first}–${last}`);
  if (hiddenTextPages.length > 0) {
    notices.push(`Pominięto ukryty tekst (str. ${hiddenTextPages.join(', ')})`);
  }
  if (pagesWithoutText.length > 0) {
    notices.push(`Strony bez tekstu, nieprzeczytane: ${pagesWithoutText.join(', ')}`);
  }
  return notices;
}
