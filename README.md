# InterviewKickstart: AI features concept

Independent portfolio concept by Thamada Ashish. Not affiliated with or endorsed by Interview Kickstart. Uses only public information and sample data.

Six AI features across the upskilling journey (Visit → Assess → Buy → Learn → Practise → Review), plus an evals dashboard. See `SPEC.md` for the product spec and `CLAUDE.md` for engineering rules.

## Run it

```
npm install
copy .env.example .env.local   # then add ANTHROPIC_API_KEY
npm run dev                    # http://localhost:3000
```

Without an API key the app still runs: the guided Course Advisor flow, recommendations and risky-question hand-offs (price, refund, placement, salary, timings) are deterministic. Only open free-text answers need Claude.

## Checks

```
npm run lint
npm run typecheck
npm test          # Vitest unit tests
npm run test:e2e  # Playwright (builds and starts the app on port 3100)
```

## Status

| Phase | Module | Status |
|---|---|---|
| 1 | Foundation + Course Advisor | Built |
| 2 | Review Intelligence | Coming soon |
| 3 | Sales-Call Checker | Coming soon |
| 4 | Skill-Gap Assessment | Coming soon |
| 5 | AI Mock Interviewer | Coming soon |
| 6 | AI Teaching Assistant | Coming soon |
| 7 | Evals & Metrics + polish | Coming soon |
