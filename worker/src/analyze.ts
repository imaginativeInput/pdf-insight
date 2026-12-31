import {
  modelAnswerSchema,
  overviewSchema,
  partSchema,
  type AnalysisResponse,
} from '../../src/lib/schema.ts';
import { askForJson, type AskModel } from './askForJson.ts';
import { mergeFacts } from './mergeFacts.ts';
import { documentMessages, overviewMessages, partMessages } from './prompt.ts';
import { splitDocument } from './splitDocument.ts';

/** The title and the parties are usually at the top, so the last call sees it too. */
const FIRST_LINES_CHARS = 1_500;

/** A short document needs one call. A long one is read in parts, merged in code, then described. */
export async function analyze(text: string, ask: AskModel): Promise<AnalysisResponse> {
  const parts = splitDocument(text);
  if (parts.length <= 1) {
    const answer = await askForJson(modelAnswerSchema, documentMessages(text), ask);
    return { answer, skippedPages: [] };
  }

  const results = await Promise.allSettled(
    parts.map((part) => askForJson(partSchema, partMessages(part.text), ask)),
  );
  const answers = results.filter((result) => result.status === 'fulfilled');
  const failures = results.filter((result) => result.status === 'rejected');
  if (answers.length === 0) throw failures[0]?.reason;

  const facts = mergeFacts(answers.map((result) => result.value));
  const { entities, amounts, dates } = facts;
  const firstLines = text.slice(0, FIRST_LINES_CHARS);
  const overview = await askForJson(overviewSchema, overviewMessages(firstLines, facts), ask);
  return {
    answer: { ...overview, entities, amounts, dates },
    skippedPages: parts
      .filter((_, index) => results[index]?.status === 'rejected')
      .map(({ firstPage, lastPage }) => ({ first: firstPage, last: lastPage })),
  };
}
