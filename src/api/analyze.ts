import { z } from 'zod';
import { API_ERROR_CODES, AppError } from '../lib/errors.ts';
import { modelAnswerSchema, type ModelAnswer } from '../lib/schema.ts';

const API_URL = import.meta.env.VITE_API_URL ?? '';

/** The Worker gives up after two attempts of 12 s each, so this only catches a dead connection. */
const TIMEOUT_MS = 30_000;

const errorBody = z.object({ error: z.enum(API_ERROR_CODES) });

/** Sends the document text to our proxy and returns the validated answer of the model. */
export async function requestAnalysis(text: string, signal: AbortSignal): Promise<ModelAnswer> {
  const response = await send(text, signal);
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = errorBody.safeParse(body);
    throw new AppError(parsed.success ? parsed.data.error : 'ai_unavailable');
  }
  const answer = modelAnswerSchema.safeParse(body);
  if (!answer.success) throw new AppError('invalid_answer');
  return answer.data;
}

async function send(text: string, signal: AbortSignal): Promise<Response> {
  try {
    return await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
  } catch (error) {
    if (signal.aborted) throw error;
    if (error instanceof Error && error.name === 'TimeoutError') throw new AppError('timeout');
    throw new AppError(navigator.onLine ? 'ai_unavailable' : 'offline');
  }
}
