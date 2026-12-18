import { expect, type Page, test } from "@playwright/test";

const url = process.env.PLAY_URL || "http://127.0.0.1:5174";
test.use({
  channel: process.env.PLAY_CHANNEL || undefined,
  hasTouch: true,
  viewport: { width: 360, height: 640 },
});

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("touch rules toggle without selecting or launching a game", async ({
  page,
}) => {
  await page.goto(url);
  await expect(page.locator(".preview-game")).toHaveCount(
    await page.locator(".game-card").count(),
  );
  const tip = page.getByRole("tooltip");
  for (const [title, rule] of [
    ["Gomoku", "exactly five"],
    ["Battle Royale", "Last survivor wins"],
  ]) {
    const preview = button(page, `How to play · ${title}`);
    await preview.tap();
    await expect(preview).toHaveAttribute("aria-expanded", "true");
    await expect(preview).toHaveAccessibleDescription(new RegExp(rule));
    await expect(tip).toContainText(rule);
    await expect(tip).toBeInViewport({ ratio: 1 });
    await preview.tap();
    await expect(tip).toHaveCount(0);
    await preview.tap();
    await page.touchscreen.tap(2, 2);
    await expect(tip).toHaveCount(0);
    await expect(preview).toHaveAttribute("aria-expanded", "false");
  }
  await expect(button(page, "Gomoku")).toHaveAttribute("aria-pressed", "false");
});

for (const [category, level, query, title] of [
  ["Big boards", "hard", "o", "Gomoku"],
  ["Local only", "medium", "e", "Battle Royale"],
  ["Local only", "hard", "a", "Phantom"],
]) {
  test(`return from ${title} restores the filtered library and scroll`, async ({
    page,
  }) => {
    await page.goto(url);
    const search = page.getByRole("searchbox");
    const difficulty = page.getByLabel("All difficulties");
    await search.fill(query);
    await difficulty.selectOption(level);
    await button(page, category).tap();
    const card = button(page, title);
    await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const top = () =>
      page
        .locator(".catalog")
        .evaluate((el) => Math.round(el.getBoundingClientRect().top));
    const before = await top();
    await card.tap();
    if (category === "Big boards") {
      const start = button(page, "Start game");
      await expect(start).toBeInViewport({ ratio: 1 });
      await start.tap();
      await expect(page.locator(".pf-board")).toBeVisible();
      await page.reload();
    }
    await page.getByRole("button", { name: /All games/ }).tap();
    await expect(search).toHaveValue(query);
    await expect(difficulty).toHaveValue(level);
    await expect(button(page, category)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect
      .poll(async () => Math.abs((await top()) - before))
      .toBeLessThanOrEqual(1);
    await expect(card).toBeInViewport();
  });
}
