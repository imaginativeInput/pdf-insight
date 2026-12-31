import { z } from 'zod';
import { AppError } from '../../src/lib/errors.ts';
import { modelAnswerSchema, type ModelAnswer } from '../../src/lib/schema.ts';
import type { ModelRequest } from './model.ts';
import { buildMessages, type Message } from './prompt.ts';

/** Two attempts must fit in the 30 seconds promised to the user. */
const ATTEMPT_MS = 12_000;

const answerJsonSchema = z.toJSONSchema(modelAnswerSchema);

export type AskModel = (request: ModelRequest) => Promise<string>;

/** Asks the model once, and once more if the first answer is unusable. */
export async function analyze(text: string, ask: AskModel): Promise<ModelAnswer> {
  const messages = buildMessages(text);
  const first = await attempt(messages, ask);
  if (first.ok) return first.answer;

  const second = await attempt([...messages, ...first.correction], ask);
  if (second.ok) return second.answer;
  throw second.error;
}

type Attempt =
  { ok: true; answer: ModelAnswer } | { ok: false; error: AppError; correction: Message[] };

async function attempt(messages: Message[], ask: AskModel): Promise<Attempt> {
  let raw: string;
  try {
    raw = await ask({
      messages,
      schema: answerJsonSchema,
      signal: AbortSignal.timeout(ATTEMPT_MS),
    });
  } catch (error) {
    const known = toAppError(error);
    // Asking again cannot help when the allowance is used up.
    if (known.code === 'ai_limit') throw known;
    return { ok: false, error: known, correction: [] };
  }

  const parsed = modelAnswerSchema.safeParse(parseJson(raw));
  if (parsed.success) return { ok: true, answer: parsed.data };
  return {
    ok: false,
    error: new AppError('invalid_answer'),
    correction: [
      { role: 'assistant', content: raw },
      {
        role: 'user',
        content: `This answer was rejected:\n${z.prettifyError(parsed.error)}\nReturn the whole corrected JSON object.`,
      },
    ],
  };
}

/** Some models wrap JSON in a code block, so only the part between the outer braces is read. */
function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  } catch {
    return null;
  }
}

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const isTimeout = error instanceof Error && error.name === 'TimeoutError';
  return new AppError(isTimeout ? 'timeout' : 'ai_unavailable');
}
