import { describe, expect, it, vi } from 'vitest';
import { AppError, type ErrorCode } from './errors.ts';
import { createFlow, type State, type Steps } from './flow.ts';
import type { PdfText } from './pdf.ts';
import type { AnalysisResponse } from './schema.ts';

const pdf: PdfText = { text: 'Umowa', pages: 2, hiddenTextPages: [], pagesWithoutText: [] };

const answerTitled = (title: string): AnalysisResponse => ({
  answer: {
    document: { language: 'pl', type: 'umowa', title, date: null },
    summary: ['Raz.', 'Dwa.', 'Trzy.'],
    keyPoints: ['a', 'b', 'c'],
    entities: { organizations: [], people: [] },
    amounts: [],
    dates: [],
    keywords: [],
  },
  skippedPages: [],
});

const fileNamed = (name: string) => [new File(['%PDF-'], name)];

/** A flow with mocked steps. `states` collects everything the screen would show. */
function setup() {
  const states: State[] = [];
  const steps = {
    pick: vi.fn<Steps['pick']>(([file]) => Promise.resolve(file)),
    read: vi.fn<Steps['read']>(() => Promise.resolve(pdf)),
    ask: vi.fn<Steps['ask']>(() => Promise.resolve(answerTitled('Umowa'))),
  };
  const flow = createFlow(steps, (state) => states.push(state));
  return { flow, steps, states, stages: () => states.map((state) => state.stage) };
}

/** A step that fails with the given error, any number of times. */
const failWith = (code: ErrorCode) => () => Promise.reject(new AppError(code));

describe('createFlow', () => {
  it('goes from reading to analysis to the result', async () => {
    const { flow, states, stages } = setup();
    await flow.open(fileNamed('umowa.pdf'));
    expect(stages()).toEqual(['extracting', 'analyzing', 'done']);
    expect(states.at(-1)).toMatchObject({
      analysis: { document: { fileName: 'umowa.pdf', pages: 2, title: 'Umowa' } },
      notices: [],
    });
  });

  it('reports the current page while reading', async () => {
    const { flow, steps, states } = setup();
    steps.read.mockImplementationOnce((_, options) => {
      options.onPage?.(1, 2);
      return Promise.resolve(pdf);
    });
    await flow.open(fileNamed('umowa.pdf'));
    expect(states).toContainEqual({
      stage: 'extracting',
      fileName: 'umowa.pdf',
      page: 1,
      pages: 2,
    });
  });

  it('says which pages had hidden text or no text', async () => {
    const { flow, steps, states } = setup();
    steps.read.mockResolvedValueOnce({ ...pdf, hiddenTextPages: [4], pagesWithoutText: [11] });
    await flow.open(fileNamed('umowa.pdf'));
    expect(states.at(-1)).toMatchObject({
      notices: ['Pominięto ukryty tekst (str. 4)', 'Strony bez tekstu, nieprzeczytane: 11'],
    });
  });

  it('never presents a partial result as complete', async () => {
    const { flow, steps, states } = setup();
    const partial = { ...answerTitled('Raport'), skippedPages: [{ first: 26, last: 50 }] };
    steps.ask.mockResolvedValueOnce(partial);
    await flow.open(fileNamed('raport.pdf'));
    expect(states.at(-1)).toMatchObject({ notices: ['Pominięto strony 26–50'] });
  });

  it.each<ErrorCode>(['not_pdf', 'too_large'])(
    'shows %s without reading the file',
    async (code) => {
      const { flow, steps, states } = setup();
      steps.pick.mockImplementationOnce(failWith(code));
      await flow.open(fileNamed('zdjecie.jpg'));
      expect(states).toMatchObject([{ stage: 'error', error: { code }, canRetry: false }]);
      expect(steps.read).not.toHaveBeenCalled();
    },
  );

  it.each<ErrorCode>(['locked', 'damaged', 'no_text'])(
    'shows %s without asking the AI, and offers no retry',
    async (code) => {
      const { flow, steps, states } = setup();
      steps.read.mockImplementationOnce(failWith(code));
      await flow.open(fileNamed('umowa.pdf'));
      expect(states.at(-1)).toMatchObject({ stage: 'error', error: { code }, canRetry: false });
      expect(steps.ask).not.toHaveBeenCalled();
    },
  );

  it.each<[ErrorCode, boolean]>([
    ['offline', true],
    ['timeout', true],
    ['invalid_answer', true],
    ['too_many_requests', true],
    ['ai_unavailable', true],
    ['ai_limit', false],
    ['too_long', false],
  ])('shows %s after a failed analysis, retry offered: %s', async (code, canRetry) => {
    const { flow, steps, states } = setup();
    steps.ask.mockImplementationOnce(failWith(code));
    await flow.open(fileNamed('umowa.pdf'));
    expect(states.at(-1)).toMatchObject({ stage: 'error', error: { code }, canRetry });
  });

  it('retries only the analysis, with the text already read', async () => {
    const { flow, steps, stages } = setup();
    steps.ask.mockImplementationOnce(failWith('timeout'));
    await flow.open(fileNamed('umowa.pdf'));
    await flow.retry();
    expect(stages()).toEqual(['extracting', 'analyzing', 'error', 'analyzing', 'done']);
    expect(steps.read).toHaveBeenCalledTimes(1);
    expect(steps.ask).toHaveBeenLastCalledWith('Umowa', expect.any(AbortSignal));
  });

  it('ignores a late answer after cancelling, and aborts the request', async () => {
    const { flow, steps, states, stages } = setup();
    const late = Promise.withResolvers<AnalysisResponse>();
    steps.ask.mockReturnValueOnce(late.promise);
    const running = flow.open(fileNamed('umowa.pdf'));
    await vi.waitFor(() => expect(stages()).toContain('analyzing'));

    flow.reset();
    late.resolve(answerTitled('Spóźniona'));
    await running;
    expect(states.at(-1)).toEqual({ stage: 'idle' });
    expect(steps.ask.mock.calls[0]?.[1].aborted).toBe(true);
  });

  it('ignores a late answer for the previous file', async () => {
    const { flow, steps, states, stages } = setup();
    const late = Promise.withResolvers<AnalysisResponse>();
    steps.ask.mockReturnValueOnce(late.promise);
    const first = flow.open(fileNamed('stara.pdf'));
    await vi.waitFor(() => expect(stages()).toContain('analyzing'));

    await flow.open(fileNamed('nowa.pdf'));
    late.resolve(answerTitled('Stara'));
    await first;
    expect(stages().filter((stage) => stage === 'done')).toHaveLength(1);
    expect(states.at(-1)).toMatchObject({ analysis: { document: { fileName: 'nowa.pdf' } } });
  });
});
