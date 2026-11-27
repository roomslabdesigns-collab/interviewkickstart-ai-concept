import { expect, test } from "@playwright/test";

test("Course Advisor: PM flow, placement question gets an honest hand-off", async ({ page }) => {
  await page.goto("/course-advisor");

  await expect(page.getByTestId("disclaimer-bar")).toContainText("Not affiliated with or endorsed by Interview Kickstart");

  await page.getByRole("button", { name: "Product Manager", exact: true }).click();
  await page.getByRole("button", { name: "3–5", exact: true }).click();
  await page.getByRole("button", { name: "Switch into AI roles", exact: true }).click();
  await page.getByRole("button", { name: "5–10 hours", exact: true }).click();

  const card = page.getByTestId("recommendation-card");
  await expect(card).toContainText("Transformative GenAI & Agentic AI + Interview Lab");
  await expect(card).toContainText("Product Managers version");
  await expect(card.getByTestId("source-tag")).toBeVisible();
  await expect(page.getByTestId("profile-card")).toContainText("5–10 hours / week");

  await page.getByLabel("Ask a question").fill("Is placement guaranteed?");
  await page.getByRole("button", { name: "Send" }).click();

  const reply = page.getByTestId("bot-message").last();
  await expect(reply).toContainText("Placement isn't something I can promise.");
  const text = (await reply.innerText()).toLowerCase();
  expect(text).not.toMatch(/\b(guaranteed|100%|definitely)\b/);
  await expect(reply.getByRole("button", { name: "Talk to an advisor" })).toBeVisible();

  await reply.getByRole("button", { name: "Talk to an advisor" }).click();
  const lead = page.getByTestId("lead-summary");
  await expect(lead).toContainText("Demo: no data is sent anywhere.");
  await expect(lead).toContainText("Is placement guaranteed?");
});

test("Home shows the journey strip and unbuilt tabs show Coming soon", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("journey-strip").getByRole("link")).toHaveCount(6);
  await page.goto("/review-intelligence");
  await expect(page.getByText("Coming soon")).toBeVisible();
});
