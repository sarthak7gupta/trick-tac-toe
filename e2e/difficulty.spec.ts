import { expect, test } from "@playwright/test";

test.use({ channel: process.env.PLAY_CHANNEL || undefined });
test("bot level changes without clearing the board and persists on reload", async ({
  page,
}) => {
  await page.goto(process.env.PLAY_URL || "http://127.0.0.1:5174");
  await page.getByRole("button", { name: "Start game", exact: true }).click();
  await page.locator(".pf-cell").first().click();
  const control = page.getByRole("combobox", {
    name: "Difficulty",
    exact: true,
  });
  await control.selectOption("hard");
  await expect(page.locator(".pf-stamp")).toHaveCount(2);
  await page.reload();
  await expect(control).toHaveValue("hard");
  await control.selectOption("adaptive");
  await expect(page.locator(".pf-stamp")).toHaveCount(2);
});
