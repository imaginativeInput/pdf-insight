# AI_LOG

## Narzędzia

- Claude Code (modele Claude Sonnet 5.6 i Claude Opus 5.6)
- Wtyczki: typescript-lsp, context7, security-guidance
- Skille: vite, vitest, vercel-react-best-practices, web-design-guidelines, frontend-design, nasapunk-design

## Sposób pracy

Każdy krok zaczyna się od mojego szkicu promptu. Claude go dopracowuje, ja zatwierdzam i przeglądam wynik w pull requeście.

## Prompty

### Krok 1: szkielet, CI, deploy

Mój szkic:

> yes to all, create the repo and start building. But if you think its best to first create llm-wiki for you to operate more smoothly than start with this.

Dopracowany:

> Create the public repository pdf-insight with a React + Vite + TypeScript (strict) app and a Cloudflare Worker exposing /health, restricted to the demo origin by CORS. Add ESLint, Prettier, Vitest and a GitHub Actions workflow (lint, format check, type check, tests, build) that deploys to GitHub Pages from main only. Skip a full LLM wiki; keep one short CLAUDE.md with the project rules.

## Gdzie AI się myliło i jak to poprawiono

- Planowanie: Claude przyjął termin na podstawie dat plików (12:26 następnego dnia). Właściwy termin z maila to 03:59. Poprawione po mojej informacji, harmonogram przeliczony.
- CORS: wdrożony Worker dopuszczał także localhost, a brief wymaga tylko domeny demo. Poprawione: localhost działa wyłącznie w trybie lokalnym.
