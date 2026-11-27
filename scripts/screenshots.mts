/**
 * npm run screenshots  → captures README screenshots into docs/screenshots/
 * Needs the app running: npm run build && npx next start -p 3100  (or set BASE_URL)
 */
import { chromium, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { BANKS } from "../lib/assessment/bank";
import { shuffledOptions } from "../lib/assessment/engine";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const OUT = "docs/screenshots";

async function shot(page: Page, name: string) {
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`saved ${OUT}/${name}.png`);
}

async function scrollTo(page: Page, selector: string, offset = 90) {
  await page.evaluate(
    ([sel, off]) => {
      const el = document.querySelector(sel as string);
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - (off as number));
    },
    [selector, offset],
  );
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

// Home
await page.goto(`${BASE}/`);
await shot(page, "01-home");

// Course Advisor: guided flow + placement hand-off
await page.goto(`${BASE}/course-advisor`);
for (const name of ["Product Manager", "3–5", "Switch into AI roles", "5–10 hours"]) {
  await page.getByRole("button", { name, exact: true }).click();
}
await page.getByLabel("Ask a question").fill("Is placement guaranteed?");
await page.getByRole("button", { name: "Send" }).click();
await page.getByText("Placement isn't something I can promise.").waitFor();
await shot(page, "02-course-advisor");

// Skill-Gap Assessment: complete the quiz, show results
await page.goto(`${BASE}/skill-gap`);
await page.getByRole("button", { name: "AI Product Manager" }).click();
// A realistic learner: strong in most areas, weaker in LLM basics and stakeholder communication.
const WEAK_AREAS = new Set(["llm", "stakeholders"]);
for (let i = 0; i < 14; i++) {
  if (await page.getByTestId("self-rating").isVisible()) {
    await page.getByRole("button", { name: "Next" }).click();
    continue;
  }
  const text = (await page.getByTestId("mcq").locator("h2").innerText()).trim();
  const q = BANKS["ai-pm"].questions.find((x) => x.q === text);
  const { correct } = q ? shuffledOptions(q) : { correct: 0 };
  const pick = q && WEAK_AREAS.has(q.area) ? (correct + 1) % 4 : correct;
  await page.getByTestId("mcq").getByRole("button").nth(pick).click();
}
await page
  .getByLabel("Your answer")
  .fill("Build an eval set with risky price and refund questions, launch only at 100% safe, track qualified leads as the metric and run an A/B test with human review.");
await page.getByRole("button", { name: "See my results" }).click();
await page.getByTestId("results").waitFor();
await scrollTo(page, "[data-testid=results]", 20);
await shot(page, "03-skill-gap");

// Sales-Call Checker: risky call
await page.goto(`${BASE}/sales-call-checker`);
await page.getByRole("button", { name: /C4/ }).first().click();
await page.getByTestId("scorecard").waitFor();
await scrollTo(page, "[data-testid=transcript]", 140);
await shot(page, "04-sales-call-checker");

// AI Teaching Assistant: cited answer + hand-off
await page.goto(`${BASE}/teaching-assistant`);
await page.getByLabel("Your question").fill("What is recall at k?");
await page.getByRole("button", { name: "Ask" }).click();
await page.getByTestId("ta-answer").first().waitFor();
await page.getByLabel("Your question").fill("How do I configure Kubernetes autoscaling?");
await page.getByRole("button", { name: "Ask" }).click();
await page.getByText("I've sent it to your instructor.").waitFor();
await page.getByTestId("ta-answer").first().getByRole("button", { name: /Lesson 2/ }).first().click();
await scrollTo(page, "[data-testid=ta-log]", 190);
await shot(page, "05-teaching-assistant");

// AI Mock Interviewer: sample feedback report
await page.goto(`${BASE}/mock-interviewer`);
await page.getByRole("button", { name: "View sample report" }).click();
await page.getByTestId("feedback").waitFor();
await scrollTo(page, "[data-testid=feedback]", 20);
await shot(page, "06-mock-interviewer");

// Review Intelligence: dashboard
await page.goto(`${BASE}/review-intelligence`);
await page.getByRole("button", { name: "Load sample data" }).click();
await page.getByTestId("kpis").waitFor();
await scrollTo(page, "[data-testid=review-dashboard]", 20);
await shot(page, "07-review-intelligence");

// Evals & Metrics
await page.goto(`${BASE}/evals`);
await page.getByRole("button", { name: "Run evals" }).nth(4).click(); // Skill-Gap set runs without a key
await page.waitForTimeout(800);
await shot(page, "08-evals");

// Mobile menu
const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
await phone.goto(`${BASE}/teaching-assistant`);
await phone.getByRole("button", { name: "Menu" }).click();
await phone.mouse.move(380, 800); // move off the menu so no item shows a hover state
await shot(phone, "09-mobile-menu");

await browser.close();
