# PDF Insight

Wrzuć PDF. Poznaj sedno.

**Demo:** https://imaginativeinput.github.io/pdf-insight/

## Architektura

React (GitHub Pages) → Cloudflare Worker (proxy, klucz w sekretach) → API modelu.

## Uruchomienie lokalne

Wymagany Node 22.12+.

```bash
npm ci
cp .env.example .env
npm run worker:dev   # API na http://localhost:8787
npm run dev          # aplikacja na http://localhost:5173/pdf-insight/
```

## Kontrola jakości

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```
