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
  const isInSource = ({ quote }: { quote: string }) => source.includes(withoutSpaces(quote));

  const result = analysisSchema.safeParse({
    ...answer,
    document: { fileName, pages, ...answer.document },
    summary: answer.summary.join(' '),
    amounts: answer.amounts.filter(isInSource),
    dates: answer.dates.filter(isInSource),
  });
  if (!result.success) throw new AppError('invalid_answer');
  return result.data;
}

/** Line breaks and spacing differ between a PDF and a quote. NFKC also unifies ligatures. */
function withoutSpaces(value: string): string {
  return value.normalize('NFKC').replace(/\s+/g, '');
}
