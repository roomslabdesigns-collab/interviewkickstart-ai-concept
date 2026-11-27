# InterviewKickstart concept: engineering rules

## Non-negotiable
- Every page shows a thin grey bar at the top: "Independent concept by Thamada Ashish · Not affiliated with or endorsed by Interview Kickstart · Uses only public information and sample data". No Interview Kickstart logo; use the plain text wordmark "InterviewKickstart".
- Module pages look like a real product page: no "Module N" eyebrow/title/intro header and no "Why this exists" panel, even where SPEC.md lists one.
- All sample data (sales calls, reviews, lessons, terms) is fictional, written by you, and labelled "Sample" in the UI. Never copy real reviews or private data.
- Every AI call imports the shared guardrails from lib/ai/guardrails.ts.
- No secrets in the client. The API key lives only in server routes.

## Stack
- Next.js (App Router) + TypeScript (strict) + Tailwind CSS
- Claude API via @anthropic-ai/sdk, called only from app/api/** route handlers. Key: ANTHROPIC_API_KEY in .env.local (add .env.example; never commit .env.local).
- Model names in one constant file lib/ai/models.ts: default "claude-sonnet-5-5"; use "claude-haiku-5-5" for cheap jobs (review labelling, eval judging) if quality holds.
- Structured outputs: ask for JSON, validate with zod, retry once on invalid JSON, then show a friendly error.
- Charts: Recharts. Retrieval: no vector DB; use simple keyword/BM25 search (minisearch) over the small data files and pass top passages with IDs for citations.
- Voice: browser Web Speech API only.
- Tests: Vitest for logic, Playwright for one happy-path test per module.

## Design system (match the reference site's style)
- Headings: Manrope (next/font/google), 40–44px page titles, weight 400 with key words in 700.
- Body/UI: Inter, 16px body, 20px intro text.
- Tailwind colour tokens: ink #324158, ink-dark #101828, muted #475467, muted-2 #667085, border #E4E7EC, surface #F9FAFB, accent #3996D2, danger #D14040, success #12B76A. Hero background gradient #EAF4FD → #FFFFFF (top to bottom).
- Primary button: linear-gradient(#49A9F8, #3478B0), white Inter 600 16px, radius 3px, padding 12px 22px.
- Secondary button: white, 1px #3478B0 border and text, radius 3px.
- Cards: white, 1px border, radius 8px, shadow 0 1px 2px rgba(16,24,40,0.05).
- Max width 1200px, generous white space, fully responsive.
- Extra tokens from the reference site: brand-bright #49A9F8 (stats, selected tabs/chips/sidebar item), link #429AE2, slate-blue #7897B2 (labels), navy #0C2941, navy-2 #1F4768 (footer), input #D0D5DD, brand-deep #1567A5, sky #F2F9FF (hover), sky-2 #EDF6FE.
- Component style from the reference site: 8px radius, card shadow 0 0 5px rgba(0,0,0,.1), blue glow 0 0 12px rgba(73,169,248,.25) on selected/focus, centred Manrope page titles on a light-blue grid band.
- On phones, grids use grid-cols-1 so columns shrink (no horizontal scroll at 360px).
- Navigation is a left sidebar listing every AI feature (slide-out drawer on mobile).
- Build shared components first and reuse them: Sidebar, Button, Card, Chip, Tag, DisclaimerBar, KpiCard.

## Layout
app/ (pages + app/api/<module>/route.ts), components/, lib/ai/ (client.ts, models.ts, guardrails.ts, json.ts, prompts/<module>.ts), lib/retrieval/, data/ (knowledge.json, written_terms.json, samples/, evals/, assessment/), tests/.

## Way of working
1. Before each phase, read its section in SPEC.md and write a short plan. Then build.
2. Keep prompts in lib/ai/prompts/<module>.ts, not in components.
3. After each phase run lint, typecheck, unit tests and that phase's Playwright test. Fix everything before reporting done.
4. Report: what you built, how to try it, what you'd improve next. Commit with a clear message. Then stop.
