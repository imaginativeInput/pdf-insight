import { AppError } from './errors.ts';
import { analysisSchema, type Analysis, type ModelAnswer } from './schema.ts';

interface Source {
  fileName: string;
  pages: number;
  text: string;
}

/** Turns the model's answer into the public result. Amounts and dates without proof are dropped. */
export function toAnalysis(answer: ModelAnswer, { fileName, pages, text }: Source): Analysis {
  const source = withoutSpaces(text);
  const isInSource = (quote: string) => source.includes(withoutSpaces(quote));

  const result = analysisSchema.safeParse({
    ...answer,
    document: { fileName, pages, ...answer.document },
    summary: answer.summary.join(' '),
    amounts: answer.amounts.filter((amount) => isInSource(amount.quote) && provesValue(amount)),
    dates: answer.dates.filter((entry) => isInSource(entry.quote) && provesDate(entry)),
  });
  if (!result.success) throw new AppError('invalid_answer');
  return result.data;
}

/** The digits of the value must be in the quote. Zeros at the ends may differ: "1,5 mln". */
function provesValue({ value, quote }: { value: number; quote: string }): boolean {
  const digits = String(value)
    .replace(/\D/g, '')
    .replace(/^0+|0+$/g, '');
  return quote.replace(/\D/g, '').includes(digits);
}

/** The quote must name the day and the year. "W sobotę" is in the text, but it proves no date. */
function provesDate({ date, quote }: { date: string; quote: string }): boolean {
  const [year = 0, , day = 0] = date.split('-').map(Number);
  const numbers = (quote.match(/\d+/g) ?? []).map(Number);
  return numbers.includes(day) && (numbers.includes(year) || numbers.includes(year % 100));
}

/** Line breaks and spacing differ between a PDF and a quote. NFKC also unifies ligatures. */
function withoutSpaces(value: string): string {
  return value.normalize('NFKC').replace(/\s+/g, '');
}
