# InterviewKickstart: AI features concept

Independent portfolio concept by Thamada Ashish. Not affiliated with or endorsed by Interview Kickstart. Uses only public information and sample data.

Six AI features across the learner journey (Visit → Assess → Buy → Learn → Practise → Review), plus an evals dashboard. See `SPEC.md` for the product spec and `CLAUDE.md` for engineering rules.

## Run it

```
npm install
copy .env.example .env.local   # then add ANTHROPIC_API_KEY
npm run dev                    # http://localhost:3000
```

## With and without an API key

Every module works without a key in a labelled **demo mode**:

| Module | Without a key (demo) | With a key |
|---|---|---|
| Course Advisor | Guided flow, recommendation, risky-question hand-offs | + free-text answers |
| Review Intelligence | "Load sample data" shows pre-written labels | Labels any pasted/CSV reviews, writes reply drafts |
| Sales-Call Checker | 8 sample calls show pre-written labels | Checks pasted transcripts |
| Skill-Gap Assessment | Full quiz; scenario graded by keyword rubric | Scenario graded by Claude with the rubric |
| AI Mock Interviewer | Scripted follow-ups; sample feedback report | Natural follow-ups and quoted, rubric-based feedback |
| AI Teaching Assistant | Shows the most relevant cited passage; hand-offs work | Writes grounded, cited answers |
| Evals & Metrics | Skill-Gap set only | All six eval sets |

## Checks

```
npm run lint
npm run typecheck
npm test          # Vitest unit tests
npm run test:e2e  # Playwright (builds and starts the app on port 3100)
npm run evals     # eval scorecard (needs ANTHROPIC_API_KEY for AI modules)
```
