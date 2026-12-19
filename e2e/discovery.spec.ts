import { expect, test } from "@playwright/test";

const url = process.env.PLAY_URL || "http://127.0.0.1:5174";
test.use({ channel: process.env.PLAY_CHANNEL || undefined });
test("illustrations animate only while previewed and honor reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);
  const card = page.getByRole("button", { name: "Gravity", exact: true });
  const piece = card.locator('[data-piece="X"]').first();
  await expect(piece).toHaveCSS("animation-name", "none");
  await card.hover();
  await expect(piece).toHaveCSS("animation-name", "demo-drop");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(piece).toHaveCSS("animation-name", "none");
});
