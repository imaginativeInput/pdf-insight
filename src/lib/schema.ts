import { z } from 'zod';

export const DOCUMENT_TYPES = ['faktura', 'umowa', 'oferta', 'raport', 'inne'] as const;

const currencies = new Set(Intl.supportedValuesOf('currency'));
const languageNames = new Intl.DisplayNames(['en'], { type: 'language' });

const text = z.string().trim().min(1);
/** A real calendar day: 2026-02-30 fails. */
const isoDate = z.iso.date();
const currency = z.string().refine((code) => currencies.has(code), 'Not an ISO 4217 code');
const language = z
  .string()
  .regex(/^[a-z]{2}$/, 'Not an ISO 639-1 code')
  .refine((code) => languageNames.of(code) !== code, 'Unknown language');

const amount = z.object({ value: z.number(), currency, context: text });
const dateEntry = z.object({ date: isoDate, context: text });

const documentFacts = z.object({
  language,
  type: z.enum(DOCUMENT_TYPES),
  title: text.nullable(),
  date: isoDate.nullable(),
});

const sharedFields = {
  keyPoints: z.array(text).min(3).max(7),
  entities: z.object({ organizations: z.array(text), people: z.array(text) }),
  keywords: z.array(text),
};

/** The public result: exactly the format from section 04 of the brief. */
export const analysisSchema = z.object({
  document: z.object({
    fileName: text,
    pages: z.int().positive(),
    ...documentFacts.shape,
  }),
  summary: text,
  ...sharedFields,
  amounts: z.array(amount),
  dates: z.array(dateEntry),
});

/** Exact words copied from the document. Lets us check that a fact is really there. */
const quote = text;

/**
 * What the model returns. Differs from the public result in three ways: file name and page
 * count come from our own code, the summary is a list so sentences can be counted, and every
 * amount and date carries a quote.
 */
export const modelAnswerSchema = z.object({
  document: documentFacts,
  summary: z.array(text).min(3).max(5),
  ...sharedFields,
  amounts: z.array(amount.extend({ quote })),
  dates: z.array(dateEntry.extend({ quote })),
});

export type Analysis = z.infer<typeof analysisSchema>;
export type ModelAnswer = z.infer<typeof modelAnswerSchema>;
