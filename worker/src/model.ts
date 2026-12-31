import { z } from 'zod';
import { AppError } from '../../src/lib/errors.ts';
import type { Message } from './prompt.ts';

const MAX_OUTPUT_TOKENS = 6000;

/** The part of the Worker environment that a model call needs. */
export interface ModelEnv {
  /** "@cf/..." runs on Workers AI, any other id is an OpenAI model. */
  MODEL: string;
  AI: { run(model: string, input: object, options: { signal?: AbortSignal }): Promise<unknown> };
  /** Secret, set with `wrangler secret put`. Needed only for OpenAI models. */
  OPENAI_API_KEY?: string;
}

export interface ModelRequest {
  messages: Message[];
  /** JSON Schema of the expected answer. */
  schema: Record<string, unknown>;
  signal: AbortSignal;
}

/** The only place that talks to a language model. Returns the raw text of its answer. */
export function callModel(env: ModelEnv, request: ModelRequest): Promise<string> {
  return env.MODEL.startsWith('@cf/') ? callWorkersAi(env, request) : callOpenAi(env, request);
}

/** Chat models answer with "choices", older ones with "response", sometimes already parsed. */
const workersAiOutput = z.union([
  z.object({ choices: z.tuple([z.object({ message: z.object({ content: z.string() }) })]) }),
  z.object({ response: z.union([z.string(), z.record(z.string(), z.unknown())]) }),
]);

async function callWorkersAi(env: ModelEnv, { messages, schema, signal }: ModelRequest) {
  let output: unknown;
  try {
    output = await env.AI.run(
      env.MODEL,
      {
        messages,
        response_format: { type: 'json_schema', json_schema: { name: 'analysis', schema } },
        max_tokens: MAX_OUTPUT_TOKENS,
        reasoning_effort: 'low',
        chat_template_kwargs: { enable_thinking: false },
      },
      { signal },
    );
  } catch (error) {
    // Error 4006 or 3036: the free daily allocation is used up.
    if (error instanceof Error && /\b(4006|3036)\b|daily free allocation/.test(error.message)) {
      throw new AppError('ai_limit');
    }
    throw error;
  }
  const parsed = workersAiOutput.safeParse(output);
  if (!parsed.success) throw new AppError('invalid_answer');
  if ('choices' in parsed.data) return parsed.data.choices[0].message.content;
  const { response } = parsed.data;
  return typeof response === 'string' ? response : JSON.stringify(response);
}

const openAiOutput = z.object({
  status: z.literal('completed'),
  output: z.array(
    z.object({
      type: z.string(),
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    }),
  ),
});

async function callOpenAi(env: ModelEnv, { messages, schema, signal }: ModelRequest) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.MODEL,
      input: messages,
      text: { format: { type: 'json_schema', name: 'analysis', schema, strict: true } },
      reasoning: { effort: 'low' },
      max_output_tokens: MAX_OUTPUT_TOKENS,
      // Do not keep the document in OpenAI's response storage.
      store: false,
    }),
    signal,
  });
  // 429 covers both "slow down" and "spend limit reached". Only the second mentions a limit or quota.
  if (response.status === 429 && /spend_limit|insufficient_quota/.test(await response.text())) {
    throw new AppError('ai_limit');
  }
  if (!response.ok) throw new AppError('ai_unavailable');

  const parsed = openAiOutput.safeParse(await response.json());
  const text = parsed.data?.output
    .flatMap((item) => item.content ?? [])
    .find((part) => part.type === 'output_text')?.text;
  if (!text) throw new AppError('invalid_answer');
  return text;
}
