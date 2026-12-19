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
test("a wheel with a single filtered game offers exactly that game", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  await page.getByRole("searchbox").fill("Multiverse");
  await page.getByRole("button", { name: "Surprise me", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Spin", exact: true }).click();
  await expect(dialog.locator(".wheel-result")).toContainText("Multiverse");
  await dialog.getByRole("button", { name: "Start game", exact: true }).click();
  await expect(page.locator(".arcade-room h1")).toHaveText("Multiverse");
});
