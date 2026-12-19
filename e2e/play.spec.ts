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
  await button(p, "Set up").click();
  await button(p, "Pass & play").click();
  const series = p.getByLabel("Best of three");
  await expect(series).toHaveCSS("width", "34px");
  await expect(series).toHaveCSS("padding", "2px");
  await series.check();
  await button(p, "Start game").click();
  for (const pos of [0, 3, 1, 4, 2]) await cell(p, pos).click();
  await expect(button(p, "Next round")).toBeVisible();
  await expect(p.locator(".next-games")).toHaveCount(0);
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
  test.setTimeout(180000);
  await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(url);
  await button(p, "Start game").click();
  await cell(p, 0).click();
  await expect(p.locator(".pf-stamp")).toHaveCount(2);
  await button(p, "All games").click();
  await button(p, "Set up").click();
  await button(p, "Pass & play").click();
  await p.keyboard.press("Escape");
  const cards = p.locator(".track button");
  await expect(cards).toHaveCount(55);
  for (let i = 0; i < 55; i++) {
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
  await button(x, "Set up").click();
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
  await expect(button(guest, "Set up")).toBeVisible();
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
  await button(p, "Set up").click();
  await button(p, "How to play").click();
  await p.locator("[data-hint]").focus();
  await p.keyboard.press("Enter");
  await expect(p.getByText("Well played!")).toBeVisible();
  await button(p, "Free play").click();
  await expect(p.locator(".pf-stamp")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await p.keyboard.press("Escape");
  await button(p, "Daily puzzle").click();
  await expect(p.getByText(/Win in one move/)).toBeVisible();
  await p.keyboard.press("Escape");
  await button(p, "Settings").click();
  await button(p, "Dark mode").click();
  await button(p, "Sound").click();
  await p.getByLabel("Language").selectOption("es");
  await p.reload();
  await expect(button(p, "Jugar")).toBeVisible();
  await button(p, "Ajustes").click();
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
    await button(p, "Set up").click();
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
    await p.keyboard.press("Escape");
  }
  await button(p, "Set up").click();
  await button(p, "Adaptive").click();
  await button(p, "Start game").click();
  await expect(p.locator(".players select")).toHaveValue("adaptive");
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
    if (p === x) {
      await expect(
        p.getByRole("heading", { name: "Finding an opponent…" }),
      ).toBeVisible();
      const firstSearch = p.url();
      await p.goBack();
      await expect(p.locator(".catalog")).toBeVisible();
      await expect(p.locator("aside.online-info")).toHaveCount(0);
      await button(p, "Set up").click();
      await p.getByRole("button", { name: /Find ranked match/ }).click();
      await expect(
        p.getByRole("heading", { name: "Finding an opponent…" }),
      ).toBeVisible();
      expect(p.url()).not.toBe(firstSearch);
    }
  }
  await button(x, "Ready to play").click();
  await expect(
    x.getByText(/Waiting for your opponent to confirm/),
  ).toBeVisible();
  await button(o, "Ready to play").click();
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
  await button(x, "Replay · Game analysis").click();
  await expect(x.locator(".replay-ending")).toHaveText(/Forfeit.*X/);
  await x.keyboard.press("Escape");
  await button(x, "Your stats").click();
  await x.locator("dialog .list").first().click();
  await expect(x.locator(".replay-ending")).toHaveText(/Forfeit.*X/);
  await Promise.all([x.close(), o.close()]);
});

test("3D layers stack top to bottom with reachable cells and keyboard navigation", async ({
  page: p,
}) => {
  await p.goto(url);
  for (const name of ["3D", "Pass & play", "Start game"])
    await button(p, name).click();
  await expect(p.locator(".pf-layer > span")).toHaveText([
    "Layer 1",
    "Layer 2",
    "Layer 3",
  ]);
  for (const width of [320, 1200]) {
    await p.setViewportSize({ width, height: 850 });
    await p.locator(".pf-board").scrollIntoViewIfNeeded();
    const layers = await p
      .locator(".pf-layer")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().y),
      );
    expect(layers[0]).toBeLessThan(layers[1]);
    expect(layers[1]).toBeLessThan(layers[2]);
    expect(
      await p.locator(".pf-cell").evaluateAll(
        (nodes) =>
          nodes.filter((node) => {
            const r = node.getBoundingClientRect();
            return node.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            );
          }).length,
      ),
    ).toBe(27);
  }
  await cell(p, 5).hover();
  await expect(p.locator(".pf-cell[data-aligned]")).toHaveCount(2);
  await expect(cell(p, 14)).toHaveAttribute("data-aligned", "true");
  await expect(cell(p, 23)).toHaveAttribute("data-aligned", "true");
  await cell(p, 4).focus();
  await p.keyboard.press("PageDown");
  await expect(cell(p, 13)).toBeFocused();
  await expect(cell(p, 4)).toHaveAttribute("data-aligned", "true");
  await expect(cell(p, 22)).toHaveAttribute("data-aligned", "true");
  await p.keyboard.press("ArrowDown");
  await expect(cell(p, 16)).toBeFocused();
  await p.keyboard.press("ArrowDown");
  await expect(cell(p, 19)).toBeFocused();
  for (const n of [0, 1, 13, 3, 26]) await cell(p, n).click();
  await expect(p.locator(".pf-cell[data-line]")).toHaveCount(3);
});

test("the computer can open every variant and the preference persists", async ({
  page: p,
}) => {
  test.setTimeout(180000);
  await p.goto(url);
  await button(p, "Set up").click();
  await expect(button(p, "Go first")).toHaveAttribute("aria-pressed", "true");
  await button(p, "Go second").click();
  await button(p, "Pass & play").click();
  await expect(button(p, "Go second")).toHaveCount(0);
  await button(p, "Computer").click();
  await p.keyboard.press("Escape");
  const cards = p.locator(".track button");
  const count = await cards.count();
  for (let i = 0; i < count; i++) {
    const toss =
      (await cards.nth(i).getAttribute("aria-label")) === "Coin Toss";
    await cards.nth(i).click();
    await expect(button(p, "Go second")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await button(p, "Start game").click();
    if (toss)
      await expect(
        p.getByText("Your turn", { exact: true }).or(p.locator(".result")),
      ).toBeVisible({ timeout: 15000 });
    else await expect(p.locator(".table h2")).toHaveText("Your turn");
    await expect(p.locator(".players > div").nth(1)).toContainText("You");
    await expect(
      p.getByRole("button", {
        name: toss ? /Replay · ([1-9]|Game analysis)$/ : /Replay · 1$/,
      }),
    ).toBeVisible();
    await button(p, "All games").click();
  }
});
test("playing second survives reload and rematches and scores for O", async ({
  page: p,
}) => {
  await p.goto(url);
  await button(p, "Set up").click();
  await button(p, "Go second").click();
  await button(p, "Start game").click();
  await expect(p.locator(".table h2")).toHaveText("Your turn");
  await p.reload();
  await expect(p.locator(".players > div").nth(1)).toContainText("You");
  for (let i = 0; i < 4; i++) {
    await expect(p.locator(".table h2")).toHaveText("Your turn");
    await p.locator(".pf-cell[aria-disabled=false]").first().click();
    if (await p.locator(".result").count()) break;
    await expect(p.locator(".table h2")).not.toHaveText("Thinking…");
    if (await p.locator(".result").count()) break;
  }
  const winner = await p.locator(".table h2").innerText();
  await button(p, "Your stats").click();
  const index = winner === "You won!" ? 0 : winner === "It’s a draw" ? 2 : 1;
  await expect(p.locator(".metrics strong").nth(index)).toHaveText("1");
  await p.keyboard.press("Escape");
  await button(p, "Rematch").click();
  await expect(p.getByRole("button", { name: /Replay · 1$/ })).toBeVisible();
  await expect(p.locator(".table h2")).toHaveText("Your turn");
  await button(p, "All games").click();
  await button(p, "Set up").click();
  await button(p, "Go first").click();
  await button(p, "Start game").click();
  await button(p, "Start over").click();
  await expect(p.locator(".players > div").first()).toContainText("You");
  await expect(p.locator(".pf-stamp")).toHaveCount(0);
});

test("guided actions keep the intended size and source square", async ({
  page: p,
}) => {
  await p.goto(url);
  for (const mode of ["Edge Push", "Trio"]) {
    await button(p, mode).click();
    await button(p, "How to play").click();
    const dialog = p.locator("dialog").last();
    if (mode === "Edge Push") {
      await expect(dialog.locator('[data-pos="24"]')).toHaveAttribute(
        "aria-disabled",
        "true",
      );
      await dialog.locator("[data-hint]").click();
    } else
      await expect(
        dialog.getByRole("button", { name: "Medium" }),
      ).toBeDisabled();
    await dialog.locator("[data-hint]").click();
    await expect(p.getByText("Well played!")).toBeVisible();
    await p.keyboard.press("Escape");
    await p.keyboard.press("Escape");
  }
});
test("search the library and play in the far corner of zoomed Gomoku", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(url);
  await expect(p.locator(".standalone button")).toHaveCount(11);
  await p.getByLabel("Search games").fill("Gomoku");
  await button(p, "Gomoku").click();
  await button(p, "Pass & play").click();
  await button(p, "Start game").click();
  await expect(p.locator(".pf-cell")).toHaveCount(225);
  await expect(p.locator(".actions .board-scale button")).toHaveCount(2);
  await button(p, "Zoom in").click();
  await expect(button(p, "Zoom in")).toBeDisabled();
  await cell(p, 224).click();
  await expect(cell(p, 224)).toHaveAttribute("data-owner", "X");
  await button(p, "Fit board").click();
  expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(
    true,
  );
});

test("library rules preview on hover and keyboard focus without launching", async ({
  page: p,
}) => {
  await p.goto(url);
  const tip = p.getByRole("tooltip");
  const game = button(p, "Gomoku");
  await game.hover();
  await expect(tip).toContainText("exactly five");
  await expect(game).toHaveAttribute("aria-describedby", "rules-gomoku");
  await tip.hover();
  await expect(tip).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);
  await p.mouse.move(0, 0);
  await p.setViewportSize({ width: 360, height: 720 });
  const party = button(p, "Battle Royale");
  await party.hover();
  await expect(tip).toContainText("Last survivor wins");
  expect(
    await tip.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.left >= 0 &&
        r.right <= innerWidth &&
        r.top >= 0 &&
        r.bottom <= innerHeight
      );
    }),
  ).toBe(true);
  await p.mouse.move(0, 0);
  await expect(tip).toHaveCount(0);
  await p.keyboard.press("Tab");
  await party.focus();
  await expect(tip).toContainText("Last survivor wins");
  await p.keyboard.press("Tab");
  await expect(tip).toHaveCount(0);
  await button(p, "Settings").click();
  await p.getByLabel("Language").selectOption("es");
  await p.keyboard.press("Escape");
  await game.hover();
  await expect(tip).toContainText("Alinea exactamente cinco");
  await game.click();
  await expect(tip).toHaveCount(0);
  await expect(game).toHaveAttribute("aria-pressed", "true");
});

test("raised controls press, rebound and respect reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);
  await button(page, "Settings").click();
  await button(page, "Tiles").click();
  await page.keyboard.press("Escape");
  await button(page, "Set up").click();
  const choice = button(page, "Pass & play");
  await choice.hover({ position: { x: 45, y: 1 } });
  await page.mouse.down();
  await expect(choice).toHaveCSS("translate", "0px 5px");
  await page.mouse.up();
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await expect(choice).toHaveCSS("translate", "0px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const start = button(page, "Start game");
  await start.hover();
  await page.mouse.down();
  await expect(start).toHaveCSS("translate", "none");
  await page.mouse.up();
  await cell(page, 0).press("Enter");
  await expect(cell(page, 0)).toHaveAttribute("data-tile", "X");
  await expect(cell(page, 0)).toHaveCSS("translate", "none");
});

test("theme persists independently of dark mode and preserves a live board", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(url);
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-design", "paper");
  await button(page, "Set up").click();
  await button(page, "Pass & play").click();
  await button(page, "Start game").click();
  await cell(page, 0).click();
  await button(page, "Settings").click();
  await expect(button(page, "Paper")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Tiles").click();
  await button(page, "Dark mode").click();
  await page.reload();
  await expect(root).toHaveAttribute("data-design", "tiles");
  await expect(page.locator(".brand")).toHaveCSS("transform", "none");
  await expect(page.locator(".brand img")).toHaveCSS("transform", "none");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(cell(page, 0)).toHaveCSS(
    "background-color",
    "rgb(255, 101, 127)",
  );
  await button(page, "Settings").click();
  await button(page, "Paper").click();
  await page.keyboard.press("Escape");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(cell(page, 0)).not.toHaveCSS(
    "background-color",
    "rgb(255, 101, 127)",
  );
  await cell(page, 1).click();
  await expect(cell(page, 1)).toHaveAttribute("data-tile", "O");
});
