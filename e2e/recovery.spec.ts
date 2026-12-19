import { expect, type Page, test } from "@playwright/test";

const url = process.env.PLAY_URL || "http://127.0.0.1:5174";
test.use({ channel: process.env.PLAY_CHANNEL || undefined });
const button = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" });

test("Home saves unfinished games, replacement and discard both need confirmation", async ({
  page: p,
}) => {
  await p.goto(url);
  await button(p, "Set up").click();
  await button(p, "Pass & play").click();
  await button(p, "Start game").click();
  await p.locator(".pf-cell").nth(4).click();
  await button(p, "All games").click();
  await p.reload();
  await button(p, "Start game").click();
  await button(p, "Cancel").click();
  await button(p, /Resume · Classic/).click();
  await expect(p.locator(".pf-stamp")).toHaveCount(1);
  await button(p, "All games").click();
  await button(p, /Discard · Classic/).click();
  await button(p, "Cancel").click();
  await button(p, /Discard · Classic/).click();
  await button(p, "Discard").click();
  await p.reload();
  await expect(button(p, /Resume · Classic/)).toHaveCount(0);
});

for (const [title, selector, width] of [
  ["Tournament", ".party-grid", 3],
  ["Amoeba", ".wk-grid", 15],
] as const)
  test(`${title} restores moves and has one keyboard entry point`, async ({
    page: p,
  }) => {
    await p.goto(url);
    await button(p, title).click();
    await button(p, "Start game").click();
    const grid = p.locator(selector);
    const cells = grid.locator("button");
    await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);
    await cells.first().focus();
    await p.keyboard.press("End");
    await expect(cells.nth(width - 1)).toBeFocused();
    await p.keyboard.press("ArrowDown");
    const square = cells.nth(width * 2 - 1);
    await expect(square).toBeFocused();
    await p.keyboard.press("Enter");
    await expect(square).toHaveText(/X/);
    await button(p, /All games/).click();
    await p.reload();
    await button(p, `Resume · ${title}`).click();
    await expect(square).toHaveText(/X/);
  });

test("blocked storage warns and disables ranked search until retry", async ({
  page: p,
}) => {
  test.skip(process.env.PLAY_OFFLINE === "1");
  await p.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("trick:"))
        throw new DOMException("Quota", "QuotaExceededError");
      original.call(this, key, value);
    };
    window.addEventListener("allow-storage", () => {
      Storage.prototype.setItem = original;
    });
  });
  await p.goto(url);
  await expect(p.getByRole("alert")).toContainText("Storage unavailable");
  await button(p, "Ultimate").click();
  await button(p, "Online").click();
  await p.getByPlaceholder("Your name").fill("Test");
  const search = button(p, /Find ranked match/);
  await expect(search).toBeDisabled();
  await p.evaluate(() => window.dispatchEvent(new Event("allow-storage")));
  await button(p, "Retry").click();
  await expect(p.getByRole("alert")).toHaveCount(0);
  await expect(search).toBeEnabled();
});
test("shared zero-move timeout shows its actual ending", async ({
  page: p,
}) => {
  await p.goto(`${url}#replay=v3!timeout!O!classic`);
  await expect(p.locator(".replay-ending")).toHaveText(/Time expired.*O/);
  await expect(button(p, "Copy replay link")).toBeVisible();
});
test("won regions and the next active region are visible and described", async ({
  page: p,
}) => {
  await p.goto(url);
  await button(p, "Free Ultimate").click();
  await button(p, "Pass & play").click();
  await button(p, "Start game").click();
  for (const i of [0, 9, 1, 10, 2]) await p.locator(".pf-cell").nth(i).click();
  await expect(p.locator('.v-region[data-result="X"]')).toHaveCount(1);
  await expect(p.locator(".pf-board")).toHaveAccessibleDescription(
    /Board 1, Won by X/,
  );
  await button(p, "All games").click();
  await button(p, "Reverse Ultimate").click();
  await button(p, "Start game").click();
  await p.locator(".pf-cell").first().click();
  await expect(p.locator(".v-region[data-active]")).toHaveCount(1);
});
