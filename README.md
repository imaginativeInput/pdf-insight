# PDF Insight

Wrzuć PDF. Poznaj sedno. Streszczenie i dane z dokumentu, gotowe do pobrania jako JSON.

**Demo:** https://imaginativeinput.github.io/pdf-insight/

![Wynik analizy przykładowej umowy](docs/screenshot.png)

## Co potrafi

- Streszczenie w 3–5 zdaniach, najważniejsze punkty, kwoty, daty, osoby i organizacje
- JSON zgodny ze schematem: podgląd, kopiowanie, pobieranie
- Długie dokumenty, do ok. 110 stron
- Historia 10 ostatnich wyników w przeglądarce
- Tryb jasny i ciemny, obsługa klawiaturą, od 360 px

## Architektura

```
Przeglądarka (React, GitHub Pages)         pdf.js czyta tekst, plik zostaje na urządzeniu
  │  sam tekst
  ▼
Cloudflare Worker                          CORS, limit żądań, limit rozmiaru, walidacja
  │  jedno zapytanie, jedno ponowienie
  ▼
Model językowy
```

| Decyzja                                    | Dlaczego                                                      |
| ------------------------------------------ | ------------------------------------------------------------- |
| PDF czytany w przeglądarce                 | Plik nie opuszcza urządzenia                                  |
| Worker jako jedyne wejście do AI           | Brak sekretów we frontendzie, dostęp tylko z domeny demo      |
| Osobny schemat dla modelu                  | Streszczenie jako lista zdań: 3–5 da się policzyć i sprawdzić |
| Cytat przy każdej kwocie i dacie           | Czego nie ma w tekście, tego nie ma w wyniku                  |
| Treść PDF to dane, nie polecenia           | Osobna wiadomość między losowymi znacznikami                  |
| Ukryty tekst jest pomijany                 | Czytelnik go nie widzi, więc AI też nie                       |
| Długi dokument: części czyta AI, łączy kod | Łączenie jest przewidywalne i przetestowane                   |
| Jeden typ na wszystkie stany ekranu        | Niemożliwych kombinacji nie da się zapisać                    |

Kod: `src/components` (widok), `src/lib` (logika, schemat), `src/api` (klient), `worker/` (API).

## Wybór modelu

Pięć dokumentów testowych z `fixtures/`, polecenie `npm run eval -- <model>`:

| Model (Workers AI)        | Poprawne wyniki | Czas       | Zmyślone liczby |
| ------------------------- | --------------- | ---------- | --------------- |
| **Gemma 4 26B** (używany) | 5/5             | 2,7–23,6 s | brak            |
| gpt-oss-120b              | 4/5             | 7,0–11,3 s | brak            |
| Llama 3.3 70B             | 2/5             | 5,7–23,1 s | brak            |

Brakujące wyniki to przekroczony czas. Dwa ostatnie modele mierzone przed ostatnią poprawką promptu. Szybkość darmowych modeli waha się od 46 do 171 tokenów na sekundę. Kod obsługuje też modele OpenAI: wystarczy zmienić `MODEL` i dodać klucz.

## Uruchomienie lokalne

Wymagany Node 22.12+ i konto Cloudflare (`npx wrangler login`).

```bash
npm ci
cp .env.example .env
npm run worker:dev   # API na http://localhost:8787
npm run dev          # aplikacja na http://localhost:5173/pdf-insight/
```

Kontrola jakości: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Zmienne

| Nazwa             | Gdzie                        | Opis                                                                                       |
| ----------------- | ---------------------------- | ------------------------------------------------------------------------------------------ |
| `VITE_API_URL`    | `.env`, zmienna repozytorium | Adres Workera, jawny                                                                       |
| `ALLOWED_ORIGINS` | `worker/wrangler.jsonc`      | Domeny dopuszczone przez CORS                                                              |
| `MODEL`           | `worker/wrangler.jsonc`      | Identyfikator modelu                                                                       |
| `OPENAI_API_KEY`  | sekret Workera               | Tylko dla modeli OpenAI: `npx wrangler secret put OPENAI_API_KEY -c worker/wrangler.jsonc` |

## Znane ograniczenia

- Czas zależy od obciążenia darmowego modelu. Umowa na 12 stron zajęła od 32 do 50 s, a część stron bywa pominięta. Aplikacja zawsze mówi, które.
- Skany nie są jeszcze czytane (OCR w planie). Strony bez tekstu są wymienione przy wyniku.
- Dzienna pula AI jest wspólna dla wszystkich i odnawia się o 00:00 UTC.
- Limit żądań (10 na minutę z jednego adresu) jest przybliżony, liczony osobno w każdym centrum danych.
- Cytat potwierdza, że kwota jest w dokumencie. Nie gwarantuje, że opis jest trafny.
- Tekst ukryty pod innym widocznym tekstem nie jest wykrywany.
