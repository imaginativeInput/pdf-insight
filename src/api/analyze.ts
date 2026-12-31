import { z } from 'zod';
import { API_ERROR_CODES, AppError } from '../lib/errors.ts';
import { SINGLE_CALL_CHARS } from '../lib/limits.ts';
import { responseSchema, type AnalysisResponse } from '../lib/schema.ts';

const API_URL = import.meta.env.VITE_API_URL ?? '';

/**
 * The Worker gives up on its own after two attempts of 14 s, and a long document has two such
 * rounds. This limit only catches a dead connection.
 */
const TIMEOUT_MS = 32_000;
const LONG_TIMEOUT_MS = 62_000;

const errorBody = z.object({ error: z.enum(API_ERROR_CODES) });

/** Sends the document text to our proxy and returns the validated answer of the model. */
export async function requestAnalysis(
  text: string,
  signal: AbortSignal,
): Promise<AnalysisResponse> {
  const response = await send(text, signal);
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = errorBody.safeParse(body);
    throw new AppError(parsed.success ? parsed.data.error : 'ai_unavailable');
  }
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) throw new AppError('invalid_answer');
  return parsed.data;
}

async function send(text: string, signal: AbortSignal): Promise<Response> {
  const timeout = text.length > SINGLE_CALL_CHARS ? LONG_TIMEOUT_MS : TIMEOUT_MS;
  try {
    return await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
    });
  } catch (error) {
    if (signal.aborted) throw error;
    if (error instanceof Error && error.name === 'TimeoutError') throw new AppError('timeout');
    throw new AppError(navigator.onLine ? 'ai_unavailable' : 'offline');
  }
}
