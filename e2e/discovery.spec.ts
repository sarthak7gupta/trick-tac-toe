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
test("finished games offer related boards without losing the rematch", async ({
  page,
}) => {
  await page.goto(url);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Set up").click();
  await button("Pass & play").click();
  await button("Start game").click();
  await expect(page.locator(".next-games")).toHaveCount(0);
  for (const pos of [0, 3, 1, 4, 2])
    await page.locator(`.pf-cell[data-pos="${pos}"]`).click();
  await expect(page.locator(".next-game")).toHaveCount(2);
  await page.locator(".next-game").filter({ hasText: "Vanish" }).click();
  await expect(page.getByRole("dialog")).toContainText("Vanish");
  await button("Start game").click();
  await expect(page.locator(".pf-stamp")).toHaveCount(0);
  await expect(page.locator(".table")).toContainText("Vanish");
});
