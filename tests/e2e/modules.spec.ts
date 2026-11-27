import { expect, test } from "@playwright/test";

// Happy paths run without an API key (demo mode) so CI is deterministic.

test("Home: journey strip shows 6 live modules", async ({ page }) => {
  await page.goto("/");
  const strip = page.getByTestId("journey-strip");
  await expect(strip.getByRole("link")).toHaveCount(6);
  await expect(strip.getByText("Live")).toHaveCount(6);
});

test("Review Intelligence: sample data renders KPIs, chart and human-check list", async ({ page }) => {
  await page.goto("/review-intelligence");
  await page.getByRole("button", { name: "Load sample data" }).click();
  const kpis = page.getByTestId("kpis");
  await expect(kpis).toContainText("40");
  await expect(kpis).toContainText("% negative");
  await expect(page.getByTestId("theme-chart").locator(".recharts-bar-rectangle").first()).toBeVisible();
  const check = page.getByTestId("human-check");
  await expect(check).toContainText("Needs human check");
  await expect(check.locator("li").first()).toBeVisible();
  await expect(page.getByText("Draft: needs human approval").first()).toBeVisible();
});

test("Sales-Call Checker: risky call is flagged and the receipt only lists written terms", async ({ page }) => {
  await page.goto("/sales-call-checker");
  await page.getByRole("button", { name: /C4/ }).first().click();
  await expect(page.getByTestId("scorecard")).toContainText("High");
  await expect(page.locator('[data-label="Contradicts terms"]').first()).toBeVisible();
  const receipt = page.getByTestId("receipt");
  await expect(receipt).toContainText("Anything not listed here was not promised.");
  await expect(receipt).not.toContainText("guaranteed");
  await page.getByRole("button", { name: "Check all 8 calls" }).click();
  await expect(page.getByTestId("calls-table").locator("tbody tr")).toHaveCount(8);
});

test("Skill-Gap Assessment: 15 questions lead to a radar and a 12-week path", async ({ page }) => {
  await page.goto("/skill-gap");
  await page.getByRole("button", { name: "AI Product Manager" }).click();
  for (let i = 0; i < 14; i++) {
    if (await page.getByTestId("self-rating").isVisible()) {
      await page.getByRole("button", { name: "Next" }).click();
    } else {
      await page.getByTestId("mcq").getByRole("button").first().click();
    }
  }
  await page.getByLabel("Your answer").fill("Build an eval set with risky price questions, launch at 100% safe, track leads as the metric and run an A/B test.");
  await page.getByRole("button", { name: "See my results" }).click();
  await expect(page.getByTestId("results")).toContainText("Your 12-week path");
  await expect(page.getByTestId("radar").locator("svg").first()).toBeVisible();
  await expect(page.getByTestId("results")).not.toContainText(/not ready|\bfail/i);
});

test("Mock Interviewer: runs a round with follow-ups; sample report quotes the candidate", async ({ page }) => {
  await page.goto("/mock-interviewer");
  await page.getByRole("button", { name: "Entry" }).click();
  await page.getByRole("button", { name: "Start interview" }).click();
  await page.getByLabel("Your answer").fill("I'd focus on new learners and add a weekly plan.");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByTestId("question")).toContainText("segment");
  await page.getByRole("button", { name: /I'm stuck/ }).click();
  await expect(page.getByText(/^Hint:/)).toBeVisible();

  await page.goto("/mock-interviewer");
  await page.getByRole("button", { name: "View sample report" }).click();
  const fb = page.getByTestId("feedback");
  await expect(fb).toContainText("You said:");
  await expect(fb).toContainText("AI practice feedback. Use it alongside human mock interviews, not instead of them.");
});

test("Teaching Assistant: covered question is cited, uncovered goes to the instructor queue", async ({ page }) => {
  await page.goto("/teaching-assistant");
  await page.getByLabel("Your question").fill("What is recall at k?");
  await page.getByRole("button", { name: "Ask" }).click();
  const first = page.getByTestId("ta-answer").last();
  await expect(first.getByRole("button", { name: /Lesson 2/ }).first()).toBeVisible();

  await page.getByLabel("Your question").fill("How do I configure Kubernetes autoscaling?");
  await page.getByRole("button", { name: "Ask" }).click();
  await expect(page.getByTestId("ta-answer").last()).toContainText("I've sent it to your instructor.");

  await page.getByRole("tab", { name: /Instructor/ }).click();
  await expect(page.getByTestId("instructor-view")).toContainText("How do I configure Kubernetes autoscaling?");
});

test("Evals & Metrics: scorecards and illustrative product metrics render", async ({ page }) => {
  await page.goto("/evals");
  await expect(page.getByTestId("scorecards").getByText("Course Advisor")).toBeVisible();
  await expect(page.getByTestId("product-metrics")).toContainText("Qualified leads per 1,000 visitors");
  await expect(page.getByText("Illustrative targets for a pilot")).toBeVisible();
});

test("About page names the builder and the disclaimer", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByText("Thamada Ashish, AI Product Manager")).toBeVisible();
  await expect(page.getByText(/Not affiliated with or endorsed by Interview Kickstart/).last()).toBeVisible();
});
