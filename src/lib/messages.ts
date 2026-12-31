import type { AppError, ErrorCode } from './errors.ts';

interface Message {
  title: string;
  hint: string;
}

/** What happened and what to do about it. */
const MESSAGES: Record<ErrorCode, Message> = {
  too_many_files: { title: 'Za dużo plików', hint: 'Wrzuć jeden PDF naraz.' },
  empty_file: { title: 'Pusty plik', hint: 'Ten plik ma 0 bajtów. Wybierz inny.' },
  too_large: { title: 'Plik za duży', hint: 'Limit to 10 MB. Zmniejsz plik lub wybierz inny.' },
  not_pdf: { title: 'To nie jest PDF', hint: 'Zapisz dokument jako PDF i spróbuj ponownie.' },
  locked: { title: 'PDF chroniony hasłem', hint: 'Zdejmij hasło i wrzuć plik jeszcze raz.' },
  damaged: { title: 'PDF uszkodzony', hint: 'Nie da się go otworzyć. Pobierz plik ponownie.' },
  no_text: { title: 'Brak tekstu', hint: 'To wygląda na skan. Wybierz PDF z tekstem.' },
  offline: { title: 'Brak połączenia', hint: 'Sprawdź internet i spróbuj ponownie.' },
  unexpected: { title: 'Coś poszło nie tak', hint: 'Odśwież stronę i spróbuj ponownie.' },
  bad_request: { title: 'Nie udało się wysłać tekstu', hint: 'Odśwież stronę i spróbuj ponownie.' },
  too_long: { title: 'Dokument za długi', hint: 'Limit to ok. 100 stron tekstu. Podziel plik.' },
  too_many_requests: { title: 'Za dużo zapytań', hint: 'Odczekaj minutę i spróbuj ponownie.' },
  ai_limit: { title: 'Limit AI wyczerpany', hint: 'Wróć po 00:00 UTC. Wtedy się odnawia.' },
  ai_unavailable: { title: 'AI nie odpowiada', hint: 'Spróbuj ponownie za chwilę.' },
  invalid_answer: { title: 'Błędna odpowiedź AI', hint: 'Spróbuj ponownie, zwykle pomaga.' },
  timeout: { title: 'To trwa za długo', hint: 'AI nie zdążyło. Spróbuj ponownie.' },
};

export function messageFor(error: AppError): Message {
  const { title, hint } = MESSAGES[error.code];
  return { title: error.detail ? `${title} (${error.detail})` : title, hint };
}
