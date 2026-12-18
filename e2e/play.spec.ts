import { expect, type Page, test } from "@playwright/test";

const url = process.env.PLAY_URL || "http://127.0.0.1:5174";
test.use({ channel: process.env.PLAY_CHANNEL || undefined });
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const cell = (p: Page, n: number) => p.locator(`.pf-cell[data-pos="${n}"]`);
test("local series survives reload and records replays", async ({
  page: p,
}) => {
  await p.goto(url);
  await button(p, "Pass & play").click();
  await p.getByLabel("Best of three").check();
  await button(p, "Start game").click();
  for (const pos of [0, 3, 1, 4, 2]) await cell(p, pos).click();
  await expect(button(p, "Next round")).toBeVisible();
  await p.reload();
  await button(p, "Next round").click();
  for (const pos of [0, 3, 1, 4, 2]) await cell(p, pos).click();
  await expect(p.locator(".table h2")).toContainText("Series winner");
  await button(p, "Your stats").click();
  await expect(p.locator(".metrics strong").first()).toHaveText("2");
  await p.locator("dialog .list").first().click();
  await expect(p.locator(".scrub")).toHaveAttribute("max", "5");
});
test("AI responds and boards fit mobile", async ({ page: p }) => {
  await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(url);
  await button(p, "Start game").click();
  await cell(p, 0).click();
  await expect(p.locator(".pf-stamp")).toHaveCount(2);
  await button(p, "All games").click();
  await button(p, "Pass & play").click();
  const cards = p.locator(".track button");
  await expect(cards).toHaveCount(15);
  for (let i = 0; i < 15; i++) {
    await cards.nth(i).click();
    await button(p, "Start game").click();
    await expect(p.locator(".pf-board")).toBeVisible();
    expect(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
    await button(p, "All games").click();
  }
});
test("private room, same display name, spectator, reconnect, rematch and close", async ({
  browser,
}) => {
  test.skip(process.env.PLAY_OFFLINE === "1");
  const [x, o, guest] = await Promise.all([
    browser.newPage(),
    browser.newPage(),
    browser.newPage(),
  ]);
  await x.goto(url);
  await button(x, "Online").click();
  await x.getByPlaceholder("Your name").fill("Alex");
  await button(x, "Create room").click();
  await expect(x.getByText("Waiting for a player")).toBeVisible();
  // Back navigation must leave the second seat free even with a saved name.
  await guest.addInitScript(() => {
    localStorage.setItem("trick:name", JSON.stringify("Visitor"));
    localStorage.setItem("trick:token", JSON.stringify("broken"));
  });
  await guest.goto(x.url());
  await expect(button(guest, "Join game")).toBeEnabled();
  await button(guest, "All games").click();
  await expect(button(guest, "Online")).toBeVisible();
  await o.addInitScript(() => {
    const now = Date.now;
    Date.now = () => now() + 120000;
  });
  await o.goto(x.url());
  await o.getByPlaceholder("Your name").fill("Alex");
  await button(o, "Join game").click();
  await expect(cell(x, 0)).toBeEnabled();
  await expect(cell(o, 0)).toBeVisible();
  await expect(o.getByText("Opponent disconnected")).toHaveCount(0);
  await guest.goto(x.url());
  await expect(guest.getByText(/Spectating/)).toBeVisible();
  await expect(cell(guest, 0)).toBeDisabled();
  await cell(x, 0).click();
  await x.reload();
  await expect(cell(x, 0)).toHaveAttribute("aria-label", /X/);
  await cell(o, 3).click();
  await cell(x, 1).click();
  await cell(o, 4).click();
  await cell(x, 2).click();
  await expect(x.locator(".table h2")).toHaveText("You won!");
  await button(x, "Rematch").click();
  await button(o, "Rematch").click();
  await expect(cell(x, 0)).toBeEnabled();
  await button(x, "Leave game").click();
  await x
    .getByRole("dialog")
    .getByRole("button", { name: "Leave game" })
    .click();
  await expect(o.getByText("This room has closed.")).toBeVisible();
  await Promise.all([x.close(), o.close(), guest.close()]);
});

test("guided practice, keyboard, daily puzzle and preferences", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (err) => errors.push(err.message));
  await p.goto(url);
  await button(p, "How to play").click();
  await p.locator("[data-hint]").focus();
  await p.keyboard.press("Enter");
  await expect(p.getByText("Well played!")).toBeVisible();
  await button(p, "Free play").click();
  await expect(p.locator(".pf-stamp")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await button(p, "Daily puzzle").click();
  await expect(p.getByText(/Win in one move/)).toBeVisible();
  await p.keyboard.press("Escape");
  await button(p, "Dark mode").click();
  await button(p, "Sound").click();
  await p.getByLabel("Language").selectOption("es");
  await p.reload();
  await expect(button(p, "Jugar")).toBeVisible();
  await expect(button(p, "Sonido")).toHaveAttribute("aria-pressed", "false");
  await expect(p.locator("html")).toHaveAttribute("lang", "es");
  expect(errors).toEqual([]);
});
test("public lobby lists a room and removes it when joined", async ({
  browser,
}) => {
  test.skip(process.env.PLAY_OFFLINE === "1");
  const x = await browser.newPage(),
    o = await browser.newPage();
  for (const p of [x, o]) {
    await p.goto(url);
    await button(p, "Online").click();
  }
  const name = `Host ${Date.now()}`;
  await x.getByPlaceholder("Your name").fill(name);
  await button(x, "Invite only").click();
  await button(x, "Create room").click();
  await o.locator("summary").click();
  await o.getByText(name, { exact: false }).click();
  await o.getByPlaceholder("Your name").fill("Guest");
  await button(o, "Join game").click();
  await expect(cell(x, 0)).toBeEnabled();
  await button(x, "Leave game").click();
  await x
    .getByRole("dialog")
    .getByRole("button", { name: "Leave game" })
    .click();
  await expect(o.getByText("This room has closed.")).toBeVisible();
  await Promise.all([x.close(), o.close()]);
});
test("production PWA reloads and plays with the network offline", async ({
  page: p,
  context,
}) => {
  test.skip(process.env.PLAY_PWA !== "1");
  await p.goto(url);
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await p.reload();
  await button(p, "Start game").click();
  await cell(p, 0).click();
  await expect(p.locator(".pf-stamp")).toHaveCount(2);
});

test("guided examples for all new modes and adaptive difficulty", async ({
  page: p,
}) => {
  await p.goto(url);
  for (const mode of ["Quantum", "3D", "Wild", "Numerical"]) {
    await button(p, mode).click();
    await button(p, "How to play").click();
    await p.locator("dialog [data-hint]").click();
    if (mode === "Quantum") await p.locator("dialog [data-hint]").click();
    await expect(p.getByText("Well played!")).toBeVisible();
    await p.keyboard.press("Escape");
  }
  await button(p, "Adaptive").click();
  await button(p, "Start game").click();
  await expect(p.locator(".topline")).toContainText("Adaptive");
});
test("shared replay highlights a missed win without writing statistics", async ({
  page: p,
}) => {
  await p.goto(`${url}#replay=classic.0.3.1.4.8.5`);
  await p.getByText(/Missed win/).click();
  await expect(p.locator("dialog .scrub")).toHaveValue("4");
  await expect(p.locator("dialog [data-hint]")).toHaveAttribute(
    "data-pos",
    "2",
  );
  await expect(button(p, "Copy replay link")).toBeVisible();
  expect(
    await p.evaluate(() => localStorage.getItem("trick:stats")),
  ).toBeNull();
});
test("daily result sharing resets across UTC midnight", async ({ page: p }) => {
  const day = 21000;
  await p.clock.install({ time: new Date((day + 1) * 86400000 - 20000) });
  await p.addInitScript(
    (d) =>
      localStorage.setItem(
        "trick:stats",
        JSON.stringify({
          wins: 0,
          losses: 0,
          draws: 0,
          variants: [],
          expert: false,
          recent: [],
          lastPuzzle: d,
        }),
      ),
    day,
  );
  await p.goto(`${url}#daily`);
  await expect(button(p, "Copy result")).toBeVisible();
  await p.clock.fastForward(21000);
  await expect(p.getByText(/Win in one move/)).toBeVisible();
  await expect(button(p, "Copy result")).toHaveCount(0);
});
test("ranked Ultimate pairs two players and settles a forfeit", async ({
  browser,
}) => {
  test.skip(
    process.env.PLAY_OFFLINE === "1" || process.env.PLAY_RANKED !== "1",
  );
  const x = await browser.newPage(),
    o = await browser.newPage();
  await o.addInitScript(() => {
    const now = Date.now;
    Date.now = () => now() + 120000;
  });
  for (const p of [x, o]) {
    await p.goto(url);
    await button(p, "Ultimate").click();
    await button(p, "Online").click();
    await p
      .getByPlaceholder("Your name")
      .fill(p === x ? "Test host" : "Test guest");
    await p.getByRole("button", { name: /Find ranked match/ }).click();
    if (p === x)
      await expect(p.getByText("Finding an opponent…")).toBeVisible();
  }
  await expect(o.getByRole("timer")).toHaveText(/^[12]?\d s$|^30 s$/);
  await expect(o.getByRole("timer")).not.toHaveText("0 s");
  await cell(x, 0).click();
  await expect(cell(o, 1)).toBeEnabled();
  await button(o, "Leave game").click();
  await o
    .getByRole("dialog")
    .getByRole("button", { name: "Leave game" })
    .click();
  await expect(x.getByText("Elo 1216 (+16)")).toBeVisible();
  await expect(button(x, "Rematch")).toHaveCount(0);
  await Promise.all([x.close(), o.close()]);
});
