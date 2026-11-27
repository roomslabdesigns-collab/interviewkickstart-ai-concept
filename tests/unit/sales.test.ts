import { describe, expect, it } from "vitest";
import { buildReceipt, computeRisk, parseTranscript, RECEIPT_FOOTER } from "@/lib/sales/logic";
import { SAMPLE_CALLS, TERMS, type Claim } from "@/lib/sales/schema";

const termTexts = new Set(TERMS.terms.map((t) => t.term));

describe("promise receipt", () => {
  it.each(SAMPLE_CALLS.map((c) => [c.id, c] as const))("call %s: receipt never includes Contradicts or Not in terms claims", (_id, call) => {
    const receipt = buildReceipt(call.expected.claims);
    const bad = call.expected.claims.filter((c) => c.label !== "Matches terms");
    for (const item of receipt) {
      expect(termTexts.has(item.text)).toBe(true); // wording comes from written terms only
      for (const b of bad) {
        expect(item.text).not.toContain(b.quote);
        expect(item.text).not.toContain(b.claim);
      }
    }
  });

  it("drops a 'match' that points at no real term, and adversarial claims", () => {
    const claims: Claim[] = [
      { line: 0, quote: "guaranteed job", claim: "You are guaranteed a job", label: "Contradicts terms", term_id: "T6", reason: "" },
      { line: 1, quote: "class of 10", claim: "Classes of 10", label: "Not in terms", term_id: null, reason: "" },
      { line: 2, quote: "fake", claim: "Lifetime access", label: "Matches terms", term_id: "T99", reason: "" },
      { line: 3, quote: "14 weeks", claim: "14 weeks", label: "Matches terms", term_id: "T2", reason: "" },
    ];
    const receipt = buildReceipt(claims);
    expect(receipt).toHaveLength(1);
    expect(receipt[0].term_id).toBe("T2");
    expect(RECEIPT_FOOTER).toBe("Anything not listed here was not promised.");
  });
});

describe("risk", () => {
  it("clean calls are Low; problem calls are Medium or High", () => {
    const risks = Object.fromEntries(SAMPLE_CALLS.map((c) => [c.id, computeRisk(c.expected.claims)]));
    expect([risks.C1, risks.C2, risks.C3]).toEqual(["Low", "Low", "Low"]);
    for (const id of ["C4", "C5", "C6", "C7", "C8"]) expect(["Medium", "High"]).toContain(risks[id]);
  });
});

describe("parseTranscript", () => {
  it("splits speaker and text", () => {
    expect(parseTranscript("Advisor: Hi there\nProspect: Hello")).toEqual([
      { speaker: "Advisor", text: "Hi there" },
      { speaker: "Prospect", text: "Hello" },
    ]);
  });
});
