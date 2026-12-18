# Trick Tac Toe

Play fifteen variations of tic-tac-toe against the computer, pass the device between players, or invite someone to a live Convex room. The interface supports English, Spanish, and French.

## Run locally

Use Node.js 22 or newer and pnpm 10.26.2.

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5174
```

Computer and pass-and-play games work without a backend. For online rooms, start a local Convex deployment in a separate terminal before starting Vite.

```sh
CONVEX_AGENT_MODE=anonymous pnpm exec convex dev
```

The Convex CLI writes the local deployment and VITE_CONVEX_URL to .env.local. Keep both terminals open. Use a separate browser profile or private window for the second player. Loopback invite links work on the same computer only.

## Play

Choose a variant using the arrows or scroll the game strip. **How to play** has a guided move and a free practice board. Use Tab to enter the board, arrow keys to move, and Enter or Space to play. Cover Up also supports dragging pieces.

| Mode | Rule |
| --- | --- |
| Classic | Connect three on a 3×3 grid. |
| Quantum | Link two free cells. Closing a cycle places the newest mark on the lower-numbered endpoint and resolves connected links. Simultaneous opposing lines draw. |
| 3D | Connect three in a layer or across the three stacked grids. |
| Wild | Either player may choose X or O. Complete three identical marks to win. |
| Numerical | X places odd digits and O even digits. Use each digit once. Complete a line totaling 15 to win. |
| Gravity | Drop marks into four columns and connect three. |
| Vanish | Each player keeps three marks. Placing a fourth removes their oldest. A game without a winner after 60 moves is drawn. |
| Cover Up | Play an unused piece on an empty cell or over a smaller piece. Connect three visible marks. A blocked player passes automatically. Two blocked players draw. |
| Four in a Row | Connect four anywhere on a 5×5 board. |
| Ultimate | Win three small boards in a line. A move points to the next board. If that board is closed, choose freely. |
| Gomoku | Connect at least five on a 9×9 board. |
| Misère | Completing your own line loses. |
| Notakto | Both players place X. Completing a line loses. |
| SOS | Choose either letter. The first SOS in any straight line wins. |
| Treblecross | Place X on a 15-cell strip. The first triple wins. |

Easy picks legal moves randomly. Medium evaluates the immediate result. Hard searches the full game tree for Classic, Misère, Notakto and Treblecross, and uses limited-depth search elsewhere. Adaptive starts at Medium and uses your five most recent computer results in that mode. Two more wins than losses select Hard and two more losses select Easy. Best of three is first to two wins. Draws leave both scores unchanged.

Daily puzzles refresh at midnight UTC. Share a solved result without revealing the answer. Replay links carry only moves and mode. Choose a highlighted mistake in Game analysis to see a missed win or an alternative that avoids an immediate loss. The trophy opens device-local achievements, statistics and the last 30 replays. Pass-and-play results are counted from X’s perspective. Clearing site data removes saved games, progress and the browser's room identity.

## Multiplayer

Choose Ultimate and Online to find a ranked opponent. Ranked games have 30-second turns and no rematches. Ratings start at 1200 Elo and use K = 32. Leaving during play forfeits the game. Clearing your browser identity loses access to your rating.

Casual rooms offer no limit or 15, 30, 60 or 120 seconds per turn. The server awards a timed-out round to the opponent. Invite-only rooms stay out of the public lobby. Anyone with a link can claim an open seat or spectate a full match. A random browser token identifies each player. Convex stores its hash separately from the board. Display names can match. Reload the same room link in the same browser profile to reconnect. Both players must agree to a rematch. Leaving explicitly closes the room for both.

Active players send a heartbeat every ten seconds. The interface flags an opponent as disconnected after 30 seconds. Abandoned waiting rooms expire after two minutes and joined rooms after 24 hours without activity. An indexed cleanup runs every minute. Older records in the legacy games table are preserved. In-progress games from the original API cannot be resumed in this version.

## Verification

```sh
pnpm verify
pnpm exec playwright install chromium
pnpm test:e2e
```

The first command runs Biome, TypeScript, Vitest and the production build. The browser suite expects Vite at http://127.0.0.1:5174 and a running Convex backend. Use PLAY_RANKED=1 only on an isolated test backend to include the two-player ranked forfeit test. Set PLAY_URL to override the address or PLAY_OFFLINE=1 to skip multiplayer. Set PLAY_CHANNEL=chrome to use an installed Chrome browser.

For the installable PWA, run the following commands in separate terminals after building.

```sh
pnpm preview --host 127.0.0.1 --port 5196 --strictPort
PLAY_URL=http://127.0.0.1:5196 PLAY_PWA=1 pnpm test:e2e
```

Open the production preview online once so the service worker caches the app. Offline play supports local games, AI, daily puzzles, and saved replays. Production hosting requires HTTPS for service workers and a reachable Convex deployment configured at build time.
