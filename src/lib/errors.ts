/** Every way an analysis can fail. The interface has one Polish message per code. */
export type ErrorCode =
  'too_many_files' | 'empty_file' | 'too_large' | 'not_pdf' | 'locked' | 'damaged' | 'no_text';

export class AppError extends Error {
  readonly code: ErrorCode;
  /** Extra fact for the message, such as the actual file size. */
  readonly detail?: string;

  constructor(code: ErrorCode, detail?: string) {
    super(code);
    this.name = 'AppError';
    this.code = code;
    this.detail = detail;
  }
}

interface Message {
  title: string;
  hint: string;
}

const MESSAGES: Record<ErrorCode, Message> = {
  too_many_files: { title: 'Za dużo plików', hint: 'Wrzuć jeden PDF naraz.' },
  empty_file: { title: 'Pusty plik', hint: 'Ten plik ma 0 bajtów. Wybierz inny.' },
  too_large: { title: 'Plik za duży', hint: 'Limit to 10 MB. Zmniejsz plik lub wybierz inny.' },
  not_pdf: { title: 'To nie jest PDF', hint: 'Zapisz dokument jako PDF i spróbuj ponownie.' },
  locked: { title: 'PDF chroniony hasłem', hint: 'Zdejmij hasło i wrzuć plik jeszcze raz.' },
  damaged: { title: 'PDF uszkodzony', hint: 'Nie da się go otworzyć. Pobierz plik ponownie.' },
  no_text: { title: 'Brak tekstu', hint: 'To wygląda na skan. Wybierz PDF z tekstem.' },
};

export function messageFor(error: AppError): Message {
  const { title, hint } = MESSAGES[error.code];
  return { title: error.detail ? `${title} (${error.detail})` : title, hint };
}
