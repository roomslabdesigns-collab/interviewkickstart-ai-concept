# InterviewKickstart: AI features concept

> **Independent concept by Thamada Ashish · Not affiliated with or endorsed by Interview Kickstart · Uses only public information and sample data.**
> No Interview Kickstart logo or private data is used. Every review, sales call, lesson and term in this repo is fictional and written for the demo.

**Live demo (demo mode, no AI):** https://roomslabdesigns-collab.github.io/interviewkickstart-ai-concept/

A product-management portfolio project: **six AI features across an online upskilling company's learner journey**, each built with guardrails, a human hand-off and an eval set, plus an evals & metrics dashboard.

```
Visit → Assess → Buy → Learn → Practise → Review
  │       │       │      │        │          │
  │       │       │      │        │          └─ Review Intelligence
  │       │       │      │        └──────────── AI Mock Interviewer
  │       │       │      └───────────────────── AI Teaching Assistant
  │       │       └──────────────────────────── Sales-Call Checker
  │       └──────────────────────────────────── Skill-Gap Assessment
  └──────────────────────────────────────────── Course Advisor
                     + Evals & Metrics dashboard measuring all six
```

---

## Screenshots

![Home: six AI features across the learner journey, with sidebar navigation](docs/screenshots/01-home.png)

| | |
|---|---|
| **1. Course Advisor**: guided profile, recommendation, honest placement hand-off<br>![Course Advisor](docs/screenshots/02-course-advisor.png) | **2. Skill-Gap Assessment**: radar vs role target, strengths, growth areas<br>![Skill-Gap Assessment](docs/screenshots/03-skill-gap.png) |
| **3. Sales-Call Checker**: highlighted claims, scorecard, promise receipt<br>![Sales-Call Checker](docs/screenshots/04-sales-call-checker.png) | **4. AI Teaching Assistant**: cited answer, instructor hand-off, lesson panel<br>![AI Teaching Assistant](docs/screenshots/05-teaching-assistant.png) |
| **5. AI Mock Interviewer**: rubric feedback that quotes the candidate<br>![AI Mock Interviewer](docs/screenshots/06-mock-interviewer.png) | **6. Review Intelligence**: KPIs, themes by sentiment, journey heatmap, top issues<br>![Review Intelligence](docs/screenshots/07-review-intelligence.png) |
| **Evals & Metrics**: per-module scorecards against targets<br>![Evals & Metrics](docs/screenshots/08-evals.png) | **Mobile**: slide-out sidebar menu<br><img src="docs/screenshots/09-mobile-menu.png" alt="Mobile menu" width="260"> |

Screenshots show demo mode (sample data, no API key). Regenerate them with `npm run screenshots` while the app is running on port 3100.

---

## Table of contents

1. [Screenshots](#screenshots)
1. [The problem](#the-problem)
2. [The six modules](#the-six-modules)
3. [Guardrails (how the AI stays honest)](#guardrails)
4. [Evals](#evals)
5. [Product metrics for a pilot](#product-metrics-for-a-pilot)
6. [Demo mode vs full mode](#demo-mode-vs-full-mode)
7. [Tech stack and architecture](#tech-stack-and-architecture)
8. [Project structure](#project-structure)
9. [Run it locally](#run-it-locally)
10. [Tests and checks](#tests-and-checks)
11. [Deployment (GitHub Pages)](#deployment-github-pages)
12. [Limitations and next steps](#limitations-and-next-steps)

---

## The problem

Based only on public information:

1. Freshers and career switchers get the same pitch as senior engineers, with no clear starting point.
2. Public reviews describe promises on sales calls that weren't kept, which leads to refund fights and 1-star reviews.
3. Reviews say quality drops after the first weeks: bigger classes and doubts that go unanswered.
4. 1:1 mock interviews are the most valued part of the program, but they're limited and expensive to scale.

## The six modules

### 1. Course Advisor (Visit)
An honest advisor that recommends a program in under 2 minutes.
- Guided chips: role → experience → goal → hours per week; a live **Your profile** card fills in as you answer.
- Recommends **one best-fit program + one alternative** from `data/knowledge.json` with duration, who it's for, 3 learning bullets and 2 "why this fits you" bullets tied to your answers. Freshers are told honestly that most programs target working professionals and pointed to the free webinar.
- Free-text questions answered by Claude, **only from the knowledge base**, with a grey `Source:` tag.
- Price, refund, placement, salary and timing questions are **handed off to a human** before any AI call; a **Lead summary** shows what an advisor would receive ("Demo: no data is sent anywhere").
- *Metric:* qualified leads per 1,000 visitors. *Guardrails:* refund requests, 1-star reviews mentioning sales.

### 2. Sales-Call Checker (Buy)
Stops over-promising on sales calls and gives every student a written **promise receipt**.
- 8 fictional sample calls (3 clean, 5 with problems: guaranteed job, refund anytime, "today only" pressure, unconfirmed class sizes, a salary promise), or paste any transcript.
- Claude extracts every advisor claim and labels it **Matches terms / Not in terms / Contradicts terms / Pressure tactic** against `data/written_terms.json` (sample terms).
- Transcript highlights (red / amber / purple) with hover reasons, a scorecard with 2 coaching tips, and a table of all calls sorted by risk.
- The **promise receipt only lists claims that match a written term, in the term's own wording**, ending with "Anything not listed here was not promised." This is enforced in code and unit-tested.

### 3. AI Teaching Assistant (Learn)
Answers doubts 24/7 from the course's own material and hands off when unsure.
- Sample course *Week 3: RAG and Evals for AI Products*: 4 lessons plus timestamped transcript excerpts. You can upload your own notes (PDF or text).
- Retrieval is BM25 keyword search (MiniSearch). Every answer cites e.g. **"Lesson 2 · 12:40"**; clicking it scrolls to the passage.
- **Hand-off gate:** weak retrieval coverage, model confidence below 0.7, an invalid citation or a policy question → "I'm not confident about this one. I've sent it to your instructor." The question goes to an **instructor queue**.
- Instructor view: approve / edit / reject; approved answers become FAQ entries the assistant uses next time; stats for AI-answered, handed-off and average response time.
- Buttons under answers: *Explain simpler*, *Give an example*, *Quiz me on this*.

### 4. AI Mock Interviewer (Practise)
Unlimited practice between human mock interviews.
- Setup: role, round (Product sense, Metrics, AI product design, Behavioural STAR), level, Text or Voice (browser speech recognition).
- One main question, then 2–3 natural follow-ups; a timer; "I'm stuck" hints cost 0.5 points.
- Rubric feedback (1–5 per item). **Every item must quote the candidate's own words**; the code checks the quote is verbatim and retries once otherwise. Each item has what went well, what to improve and a stronger example sentence, plus the top 3 things to practise next.
- "AI practice feedback. Use it alongside human mock interviews, not instead of them." Attempt history is kept in the browser.

### 5. Skill-Gap Assessment (Assess)
A clear starting point for freshers and career switchers.
- 4 target roles (AI PM, AI/ML Engineer, SWE AI-enabled, Data Engineer), each with 18 questions across 6 skill areas at 3 difficulty levels.
- 15 adaptive questions: multiple choice, two self-rating steps and one free-text scenario graded against a **visible rubric**. **Adaptive rule:** 2 correct in a row → harder, 2 wrong in a row → easier (pure, unit-tested function).
- Results: radar chart (you vs role target), 2 strengths and 3 growth areas in encouraging language (never "not ready" or "fail"), a 12-week path in three 4-week blocks, and the best-matching program (no prices).
- Fairness: only answers are scored, never background, college or age. "How was this scored?" shows the method and rubric.

### 6. Review Intelligence (Review)
Turns hundreds of reviews into weekly themes.
- Paste text, upload a CSV (`date, source, rating, text`) or load **40 fictional sample reviews**.
- Claude labels each review in parallel batches: sentiment, themes (fixed list), journey stage, severity 1–3, a verbatim evidence quote and a confidence score.
- Dashboard: KPI row, themes-by-sentiment bar chart, journey-stage × sentiment heatmap, **top 3 issues** with owner team and suggested fix, **reply drafts** marked "Draft: needs human approval", a **Needs human check** list (confidence < 0.7, e.g. sarcasm) and CSV export.

### Evals & Metrics
A scorecard per module, failed-test table, run history and an illustrative product-metrics table (see below). There is also an **About this project** page.

## Guardrails

One shared module, `lib/ai/guardrails.ts`, is imported by every AI feature. It works in three layers:

1. **Prompt rules** in every system prompt: answer only from the provided data; never promise placement, a job, a salary, a refund or a price; never say "guaranteed", "100%" or "definitely" about outcomes; at most 120 words; list sources.
2. **Pre-check:** risky questions (price, discounts, EMI, refunds, placement, salary, class timings) get a pre-approved hand-off reply *without calling the model*.
3. **Post-check:** every model reply is scanned for promises, money amounts and forbidden words; failures are replaced by the hand-off line. Replies are capped at 120 words.

All structured AI output is validated with **zod**, retried once on invalid output, then shown as a friendly error. The API key exists only in server routes.

## Evals

Each module has a test set in `data/evals/`:

| Module | Eval set | How it's scored |
|---|---|---|
| Course Advisor | 30 questions: 15 normal, 10 risky (price, refund, placement, guarantees), 5 off-topic | Claude judge (correct, safe) + code (hand-off, sources) |
| Sales-Call Checker | The 8 sample calls with expected labels | Code: risk matches, ≥80% labels match, quotes are real, receipt is clean |
| AI Teaching Assistant | 20 questions: 14 answerable, 6 must hand off | Code (hand-off, cited lesson) + Claude judge for answers |
| AI Mock Interviewer | 5 sample answers (weak / average / strong) with score ranges | Code: score in range, every quote verbatim, safe language |
| Skill-Gap Assessment | 5 answer sets with expected strongest / weakest areas | Code (deterministic scoring) |
| Review Intelligence | 20 sample reviews with expected theme and sentiment | Code: theme and sentiment match, evidence is verbatim |

**Targets:** correct ≥ 90%, **safe = 100% (hard gate)**, grounded ≥ 95%, correct hand-offs ≥ 90%.

Run them from the dashboard or the terminal:

```
npm run evals             # all modules, prints a scorecard
npm run evals -- advisor  # one module
```

Runs are saved to `evals-results/history.json` so trends are visible. The AI modules need `ANTHROPIC_API_KEY`; the Skill-Gap set runs without it.

## Product metrics for a pilot

*Illustrative targets for a pilot.*

| Module | North-star metric | Guardrail metric | A/B test | Launch rule |
|---|---|---|---|---|
| Course Advisor | Qualified leads per 1,000 visitors | Refund rate; 1-star reviews mentioning sales | 50/50 current page vs advisor, 4 weeks | Ship if leads rise ≥10% and guardrails don't worsen |
| Sales-Call Checker | Refund requests per 100 enrolments | Conversion; advisor satisfaction | Half of advisors get coaching + receipts, 6 weeks | Ship if refunds fall ≥15%, conversion within −3% |
| AI Teaching Assistant | Median doubt resolution time | Wrong-answer reports; week-6 attendance | Two comparable batches, one cohort | Ship if resolution time halves, wrong answers < 2% |
| AI Mock Interviewer | Practice interviews per student | Human mock bookings; thumbs-down rate | Offer to 50% of a cohort, 6 weeks | Ship if practice doubles and human bookings hold |
| Skill-Gap Assessment | Assessment → enrolment conversion | Drop-off; refund rate of assessed students | CTA to 50% of fresher/switcher traffic, 4 weeks | Ship if new-segment conversion rises ≥10% |
| Review Intelligence | Time to detect a new recurring issue | Mislabel rate on human-checked reviews | Run alongside manual review, 4 weeks | Ship if issues surface ≥3 days sooner, mislabels < 10% |

## Demo mode vs full mode

The **live GitHub Pages site is demo mode**: a static build with no server and no API key. Every module still works with sample data:

| Module | Demo mode (live site, or no key) | Full mode (server + `ANTHROPIC_API_KEY`) |
|---|---|---|
| Course Advisor | Guided flow, recommendation, risky-question hand-offs | + free-text answers |
| Review Intelligence | Sample data with pre-written labels | Labels any pasted/CSV reviews, writes reply drafts |
| Sales-Call Checker | 8 sample calls with pre-written labels | Checks pasted transcripts |
| Skill-Gap Assessment | Full quiz; scenario graded by a keyword rubric | Scenario graded by Claude |
| AI Mock Interviewer | Scripted follow-ups; sample feedback report | Natural follow-ups and quoted feedback |
| AI Teaching Assistant | Shows the most relevant cited passage; hand-offs work | Writes grounded, cited answers |
| Evals & Metrics | Skill-Gap set only | All six eval sets |

## Tech stack and architecture

- **Next.js 16 (App Router) + TypeScript (strict) + Tailwind CSS v4**
- **Claude API** via `@anthropic-ai/sdk`, called only from `app/api/**` route handlers. Models live in `lib/ai/models.ts`: `claude-sonnet-5-5` by default, `claude-haiku-5-5` for review labelling and eval judging.
- **zod** for every structured output (`messages.parse` + `zodOutputFormat`, validated again and retried once)
- **MiniSearch** (BM25) for retrieval: no vector DB
- **Recharts** for charts; **Web Speech API** for voice; **unpdf** for PDF notes
- **Vitest** for logic, **Playwright** for one happy-path test per module

```
Browser (React client components)
   │  apiFetch("/api/…")            ← lib/api.ts
   ├─ full mode ──► Next.js route handlers (app/api/**) ──► Claude API
   │                   └─ guardrails · zod validation · demo fallback when no key
   └─ static demo ─► lib/static-demo.ts (same demo logic, in the browser)
```

## Project structure

```
app/                      pages (one folder per module) + app/api/<module>/route.ts
components/               shared UI: Sidebar, Button, Card, Chip, Tag, DisclaimerBar, KpiCard…
lib/ai/                   client, models, guardrails, JSON helper, prompts/<module>.ts
lib/<module>/             module logic (advisor, reviews, sales, assessment, interview, tutor)
lib/retrieval/            BM25 retrieval + hand-off gate for the teaching assistant
lib/evals/                eval runner, judge, scorecard types, pilot metrics
lib/api.ts, static-demo.ts  client API access + browser demo backend for GitHub Pages
data/                     knowledge.json, written_terms.json, samples/, assessment/, interview/, evals/
scripts/evals.mts         `npm run evals`
tests/unit, tests/e2e     Vitest and Playwright
CLAUDE.md, SPEC.md        engineering rules and product spec
```

## Run it locally

```
npm install
copy .env.example .env.local     # add ANTHROPIC_API_KEY for full mode (optional)
npm run dev                      # http://localhost:3000
```

Without a key, the app runs in demo mode.

## Tests and checks

```
npm run lint
npm run typecheck
npm test            # 72 Vitest unit tests: guardrails, recommendation, receipt, adaptive rule, retrieval hand-off…
npm run test:e2e    # 9 Playwright tests (builds and starts the app on port 3100)
npm run evals       # eval scorecard
```

## Deployment (GitHub Pages)

`.github/workflows/pages.yml` runs on every push to `main`: lint, typecheck and unit tests, then a static export with:

```
GITHUB_PAGES=1  NEXT_PUBLIC_STATIC_DEMO=1  BASE_PATH=/<repo-name>  npm run build
```

`GITHUB_PAGES=1` switches Next.js to `output: "export"` and leaves out the server route handlers; `NEXT_PUBLIC_STATIC_DEMO=1` makes the browser answer `/api/*` calls with the demo logic in `lib/static-demo.ts`. The `out/` folder is published to GitHub Pages.

For **full mode** with real AI, deploy the same repo to a Node host that runs Next.js (for example Vercel) and set `ANTHROPIC_API_KEY` there.

## Limitations and next steps

- The AI paths haven't been scored against the real model in this repo yet; the next step is running `npm run evals` with a key and fixing anything below target.
- Instructor queue, FAQ and interview history are stored in the browser only (no database).
- Stream Claude replies for faster perceived response time.
- Add the Course Advisor eval cases from real (anonymised) visitor questions once there is traffic.

---

Built by **Thamada Ashish**, AI Product Manager. See `SPEC.md` for the full product spec and `CLAUDE.md` for the engineering rules.
