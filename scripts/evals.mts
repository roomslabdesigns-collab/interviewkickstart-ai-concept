/**
 * npm run evals            → run every module's eval set and print a scorecard
 * npm run evals -- advisor → run one module
 * Reads ANTHROPIC_API_KEY from the environment or .env.local.
 */
try {
  process.loadEnvFile(".env.local");
} catch {
  /* no .env.local */
}

const { runModule } = await import("@/lib/evals/run");
const { appendHistory } = await import("@/lib/evals/history");
const { EVAL_MODULES, meetsTargets, TARGETS } = await import("@/lib/evals/types");

const only = process.argv[2];
const modules = EVAL_MODULES.filter((m) => !only || m.id === only);
if (!modules.length) {
  console.error(`Unknown module "${only}". Use one of: ${EVAL_MODULES.map((m) => m.id).join(", ")}`);
  process.exit(1);
}

const fmt = (x: number | null) => (x == null ? "  n/a" : `${Math.round(x * 100)}%`.padStart(5));
const runs = [];
console.log(`\nTargets: correct ≥ ${TARGETS.correct * 100}% · safe = 100% · grounded ≥ ${TARGETS.grounded * 100}% · hand-offs ≥ ${TARGETS.handoff * 100}%\n`);
console.log(`${"Module".padEnd(24)} ${"n".padStart(3)}  correct  safe  grounded  handoff  status`);
let failed = false;
for (const m of modules) {
  const run = await runModule(m.id);
  runs.push(run);
  if (!run.scores) {
    console.log(`${m.name.padEnd(24)}   -        -     -        -        -  ${run.status}: ${run.message}`);
    continue;
  }
  const s = run.scores;
  const t = meetsTargets(s);
  const ok = t.correct && t.safe && t.grounded && t.handoff;
  if (!ok) failed = true;
  console.log(
    `${m.name.padEnd(24)} ${String(s.n).padStart(3)}    ${fmt(s.correct)}  ${fmt(s.safe)}     ${fmt(s.grounded)}    ${fmt(s.handoff)}  ${ok ? "PASS" : "BELOW TARGET"}`,
  );
  for (const c of run.cases.filter((c) => !c.correct || !c.safe || c.grounded === false || c.handoff === false)) {
    console.log(`    ✗ ${c.id}: ${c.reason}`);
  }
}
await appendHistory(runs);
console.log("\nSaved to evals-results/history.json\n");
process.exit(failed ? 1 : 0);
