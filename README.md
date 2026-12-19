# Trick Tac Toe

The library has 119 entries. Play 55 variants against the computer, pass the device between players, or invite someone to a live Convex room. Eleven additional entries offer local party games, tournaments and configurable boards. The other 53 are local arcade games and adventures. The interface supports English, Spanish, and French.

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

Quick Play starts your selected game. Pick a card to open setup or enter a local game. Browse ten mood collections, filter the catalogue, or spin the wheel. **Surprise me** uses the filtered list. Narrow the wheel by group size, estimated time or recent play. After a match or completed series, **Try next** offers two related games.

**Settings** offers Paper and Tiles designs independently of light and dark mode. Card previews and button presses respect reduced motion.

In a standard computer match, select Go first (X) or Go second (O). Change the level on the computer’s player card during play without clearing the board. Only rounds played entirely on Hard count toward Hard achievements. **How to play** has a guided move and a free practice board. Use Tab to enter the board, arrow keys to move, and Enter or Space to play. Cover Up also supports dragging pieces. On large boards, use the − and + controls next to Replay to resize cells and scroll to the edges. In 3D, layer 1 is on top. Rotate or spread the layers to inspect a winning line.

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
| Gomoku | Connect exactly five on a 15×15 board. Six or more in the same direction do not count. |
| Gomoku 9×9 | Connect at least five. Older saves, rooms and replay links use this version. |
| Order and Chaos | Both players may place X or O on a 6×6 board. Order wins if either player makes five matching symbols. Chaos wins if the board fills without five. |
| Trio | Nest three rings or connect three equal, increasing or decreasing ring sizes. |
| Misère | Completing your own line loses. |
| Notakto | Both players place X on any of three boards. The first player to complete a line loses. |
| Notakto Solo | Play on one board. Making three Xs loses. |
| Notakto · Last Board | A line closes its board. Closing the last board loses. |
| SOS | Choose either letter. The first SOS in any straight line wins. |
| Treblecross | Place X on a 15-cell strip. The first triple wins. |

On a library card, hover, focus with the keyboard or tap the question mark for a rules preview. Escape dismisses it. Search, filters and your return position stay with the tab.

### Arcade

The 48 local variants are grouped into reality twists, physics, mind games, strategy, party and geometry. Check the rules on each card for player count and controls. For hidden information games, pass the device before revealing the next player’s choices.

- **Roguelike · The Tower** starts with three lives. Choose upgrades between floors and face a boss every five floors. Reach floor 20 and defeat the final boss to win.
- **Boss Battles** lets you challenge one of ten bosses directly.
- **Laboratory** combines rules into a shareable recipe.
- **Decathlon** scores ten games with alternating starters.
- **Blitz Arcade** challenges you to solve as many one-move wins as possible in 60 seconds.

Reopen The Tower or Boss Battles to resume a saved run on this device. Other arcade games can lose progress when you leave. Each arcade entry registers through its own file in `src/arcade/`. Games in the same group may share rules, controls and tests.

### Saving and resuming

**All games** pauses unfinished local matches. You can keep one game per variant and opponent type. Resume from the library or confirm before replacing or discarding a game. Party and Workshop save one session per game, including tournament progress and custom settings. Hidden moves are concealed on screen but stored unencrypted on the device. Use the arrow keys to move between squares, Home or End for row edges, and Ctrl with Home or End for board edges.

If browser storage fails, a warning appears. The tab keeps pending changes in memory. Free some space or enable storage and choose **Retry** before reloading. Ranked play requires a persistent browser identity.

### More ways to play

- Move and rotate pieces in Edge Push, Three Men’s Morris, Terni Lapilli, Quarter Turn and Uncover. Try captures in Pente or play Revenge and Qubic.
- Try Crossing Lines, Pick 15, Word Trio, Quick, Coin Toss, Scoring SOS, Double and Wild Misère.
- Change the board with Orbit, Black Hole, Bomb, Magnetic, Mirror, Freeze, Tide, Fortress, Swap, Dice, Infection, Torus, Decay and Shapes.
- Explore Free Ultimate, Reverse Ultimate, Recursive, Choose the Collapse and Cube Gravity.

### Local only

Triple Threat, Four Corners, Team Tac Toe, Ring Royale and Battle Royale share one device. Tournament runs heats and a final. Custom rules, Infinite, Amoeba, Phantom and Sudden Death also support a computer opponent. Sudden Death resolves both choices together. Custom rules include blocked cells, gravity, rotation, exact five, piece limits, expiration and SOS scoring.

### Difficulty and replays

Easy picks legal moves randomly. Medium evaluates the immediate result. Hard searches the full game tree for Classic, Misère, Notakto Solo and Treblecross, and uses limited-depth search elsewhere. Adaptive starts at Medium and uses your five most recent computer results in that mode. Two more wins than losses select Hard and two more losses select Easy. Best of three is first to two wins. Draws leave both scores unchanged.

Daily puzzles refresh at midnight UTC. Share a solved result without revealing the answer. Replay links carry the mode, moves and, when needed, a seed to reproduce random events. New timeout and forfeit replays also include the winner and reason. Replay analysis and computer moves run in background workers. Choose a highlighted mistake in Game analysis to see a missed win or an alternative that avoids an immediate loss. The trophy opens device-local achievements, statistics and the last 30 replays. Pass-and-play results are counted from X’s perspective. Clearing site data removes saved games, progress and the browser's room identity.

## Multiplayer

Choose Ultimate and Online to find a ranked opponent. Both players have 30 seconds to confirm before play starts. Navigating away or hiding the page requests cancellation during search or confirmation. Once both players accept, the clock keeps running even when you leave the page. Use Resume ranked match to return. Ranked games have 30-second turns and no rematches. Ratings start at 1200 Elo and use K = 32. Leaving during play forfeits the game. Clearing your browser identity loses access to your rating.

Casual rooms offer no limit or 15, 30, 60 or 120 seconds per turn. The server awards a timed-out round to the opponent. Invite-only rooms stay out of the public lobby. Anyone with a link can claim an open seat or spectate a full match. A random browser token identifies each player. Convex stores its hash separately from the board. Display names can match. Reload the same room link in the same browser profile to reconnect. Both players must agree to a rematch. Leaving explicitly closes the room for both.

The server limits each browser identity to six casual room creations and ten ranked searches per rolling minute, 30 combined per hour and 20 hosted sessions for casual admission. A shared creation budget also limits bursts across identities. Unused rating profiles with zero games and no active session are eligible for cleanup after 30 days. Spectators cannot see player heartbeat timestamps.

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
