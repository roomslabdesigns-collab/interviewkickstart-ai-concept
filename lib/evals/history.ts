import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ModuleRun } from "./types";

const FILE = path.join(process.cwd(), "evals-results", "history.json");
const MAX_RUNS = 200;

export async function readHistory(): Promise<ModuleRun[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as ModuleRun[];
  } catch {
    return [];
  }
}

/** Local-file history so CLI runs and dashboard runs share one timeline. */
export async function appendHistory(runs: ModuleRun[]): Promise<void> {
  const all = [...(await readHistory()), ...runs.filter((r) => r.status !== "skipped")].slice(-MAX_RUNS);
  try {
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, JSON.stringify(all, null, 2));
  } catch {
    /* read-only filesystem (e.g. serverless): history isn't persisted */
  }
}
