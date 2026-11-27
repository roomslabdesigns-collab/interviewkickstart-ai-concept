import { LABELS, type Call, type Claim, type ClaimLabel, type Line, type Risk, TERMS } from "./schema";

export function countLabels(claims: Claim[]): Record<ClaimLabel, number> {
  const counts = Object.fromEntries(LABELS.map((l) => [l, 0])) as Record<ClaimLabel, number>;
  for (const c of claims) counts[c.label]++;
  return counts;
}

/** Deterministic risk: any contradiction → High; any pressure or unsupported claim → Medium; else Low. */
export function computeRisk(claims: Claim[]): Risk {
  const c = countLabels(claims);
  if (c["Contradicts terms"] > 0) return "High";
  if (c["Pressure tactic"] > 0 || c["Not in terms"] > 0) return "Medium";
  return "Low";
}

export const RISK_ORDER: Record<Risk, number> = { High: 0, Medium: 1, Low: 2 };

export type ReceiptItem = { term_id: string | null; text: string };

/**
 * Student-facing promise receipt. Includes ONLY claims labelled "Matches terms",
 * using the written term's own wording, never the advisor's phrasing.
 */
export function buildReceipt(claims: Claim[]): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  const seen = new Set<string>();
  for (const c of claims) {
    if (c.label !== "Matches terms") continue;
    const term = c.term_id ? TERMS.terms.find((t) => t.id === c.term_id) : undefined;
    if (!term) continue; // a "match" must point at a real written term
    if (seen.has(term.id)) continue;
    seen.add(term.id);
    items.push({ term_id: term.id, text: term.term });
  }
  return items.sort((a, b) => (a.term_id ?? "").localeCompare(b.term_id ?? ""));
}

export const RECEIPT_FOOTER = "Anything not listed here was not promised.";

/** Parse a pasted transcript: "Advisor: ..." / "Prospect: ..." per line. */
export function parseTranscript(text: string): Line[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = l.match(/^([A-Za-z][\w ]{0,30}):\s*(.+)$/);
      return m ? { speaker: m[1].trim(), text: m[2].trim() } : { speaker: "Unknown", text: l };
    });
}

export function callToText(call: Call): string {
  return call.lines.map((l, i) => `[${i}] ${l.speaker}: ${l.text}`).join("\n");
}
