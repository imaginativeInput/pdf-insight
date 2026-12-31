import { z } from 'zod';
import { AppError, type ErrorCode } from '../../src/lib/errors.ts';
import { MAX_TEXT_CHARS } from '../../src/lib/limits.ts';
import { analyze } from './analyze.ts';
import { clientKey } from './clientKey.ts';
import { corsHeaders, isAllowedOrigin } from './cors.ts';
import { callModel } from './model.ts';

/** The text limit for the raw request: a character takes up to 4 bytes. */
const MAX_BODY_BYTES = MAX_TEXT_CHARS * 4;

const requestBody = z.object({ text: z.string().trim().min(1) });

const HTTP_STATUS: Partial<Record<ErrorCode, number>> = {
  bad_request: 400,
  too_long: 413,
  too_many_requests: 429,
  invalid_answer: 502,
  ai_unavailable: 502,
  ai_limit: 503,
  timeout: 504,
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!isAllowedOrigin(origin, env.ALLOWED_ORIGINS)) {
      return new Response('Forbidden', { status: 403 });
    }
    const headers = corsHeaders(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

    const { pathname } = new URL(request.url);
    if (request.method !== 'POST' || pathname !== '/analyze') {
      return Response.json({ error: 'not_found' }, { status: 404, headers });
    }

    try {
      const text = await readText(request, env);
      const answer = await analyze(text, (modelRequest) => callModel(env, modelRequest));
      return Response.json(answer, { headers });
    } catch (error) {
      const code = error instanceof AppError ? error.code : 'ai_unavailable';
      // Visible in the Cloudflare log only. Never includes the document.
      if (code === 'ai_unavailable') console.error(error);
      return Response.json({ error: code }, { status: HTTP_STATUS[code] ?? 500, headers });
    }
  },
} satisfies ExportedHandler<Env>;

async function readText(request: Request, env: Env): Promise<string> {
  const key = clientKey(request.headers.get('CF-Connecting-IP') ?? 'unknown');
  const { success } = await env.RATE_LIMITER.limit({ key });
  if (!success) throw new AppError('too_many_requests');

  // Browsers always declare the size. Without it we would have to read everything to find out.
  const size = Number(request.headers.get('Content-Length') ?? Infinity);
  if (!(size <= MAX_BODY_BYTES)) throw new AppError('too_long');

  const body = requestBody.safeParse(await request.json().catch(() => null));
  if (!body.success) throw new AppError('bad_request');
  if (body.data.text.length > MAX_TEXT_CHARS) throw new AppError('too_long');
  return body.data.text;
}
