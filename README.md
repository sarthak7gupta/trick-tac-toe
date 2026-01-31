# Trick Tac Toe

A real-time multiplayer Tic Tac Toe game platform with multiple game variants, built with React, Convex, and Vite.

## Features

- 🎮 **7 Game Modes**: Classic, Cover Up, Misère, Notakto, Ultimate, SOS, and Treblecross
- 🌐 **Internationalization (i18n)**: Support for English, Spanish, and French
- ♿ **Accessibility (a11y)**: Full keyboard navigation, screen reader support, and ARIA labels
- 🌙 **Dark Mode**: Toggle between light and dark themes
- ⚡ **Real-time Multiplayer**: Powered by Convex for instant game state updates
- 📱 **Responsive Design**: Works on desktop and mobile devices
- 🎨 **Modern UI**: Beautiful, intuitive interface with smooth animations
- ✅ **Input Validation**: Client-side validation with Zod schemas

## Game Modes

### 1. Classic Tic-Tac-Toe

The traditional 3×3 grid game. Players take turns placing X and O. First to get three in a row wins.

### 2. Cover Up

Each player has 3 pieces of 3 sizes (Small, Medium, Large). Players can place a piece on an empty space or on a strictly smaller piece. Win by getting three pieces of your color in a row.

### 3. Misère (Anti Tic-Tac-Toe)

The opposite of classic: the first player to get three in a row **loses**. Players must avoid completing lines.

### 4. Notakto

Both players place X. The player who completes a line of three Xs **loses**. Strategic play is key to avoid creating lines.

### 5. Ultimate Tic-Tac-Toe

A 3×3 grid of 3×3 boards (81 cells total). Your move determines which small board your opponent must play in next. Win by winning three small boards in a row.

### 6. SOS

An 8×8 grid where players place "S" or "O" symbols. The first player to complete an "SOS" sequence (S-O-S) in any direction (horizontal, vertical, or diagonal) wins immediately.

### 7. Treblecross

A one-dimensional board (15 cells in a vertical line). Both players place X. Win by creating three Xs in a row.

## Getting Started

### Prerequisites

- Node.js 18+ and pnpm installed
- A Convex account (free tier available)

### Installation

1. Install dependencies:
```bash
pnpm install
```

2. Set up Convex:

```bash
pnpm convex dev
```

This will:

- Create a new Convex project (if you don't have one)
- Generate the Convex client code
- Start the Convex development server

3. Copy the Convex deployment URL from the terminal output and add it to a `.env.local` file:

```env
VITE_CONVEX_URL=your-convex-url-here
```

4. Start the development server:

```bash
pnpm dev
```

5. Open your browser to `http://localhost:5173`

## How to Play

1. Enter your name to start
2. Select a game mode from the dropdown
3. Create a new game or join an available game
4. Wait for another player to join (if you created the game)
5. Play according to the rules of your selected game mode
6. The game automatically detects wins, losses, and ties

## Project Structure

```text
├── convex/              # Convex backend functions
│   ├── schema.ts        # Database schema
│   ├── games.ts         # Game mutations and queries
│   └── scheduled.ts     # Scheduled functions (cleanup)
├── src/
│   ├── components/      # React components
│   │   ├── Board.tsx           # Classic game board
│   │   ├── CoverUpBoard.tsx    # Cover Up game board
│   │   ├── UltimateBoard.tsx  # Ultimate Tic-Tac-Toe board
│   │   ├── SOSBoard.tsx        # SOS game board
│   │   ├── TreblecrossBoard.tsx # Treblecross board
│   │   ├── PieceSelector.tsx   # Piece selector for Cover Up
│   │   ├── SymbolSelector.tsx  # Symbol selector for SOS
│   │   ├── Game.tsx            # Main game component
│   │   ├── Lobby.tsx           # Game lobby
│   │   ├── Modal.tsx           # Modal dialogs
│   │   └── ...
│   ├── i18n/           # Internationalization
│   │   ├── config.ts
│   │   └── locales/
│   │       ├── en.json
│   │       ├── es.json
│   │       └── fr.json
│   ├── schemas/        # Zod validation schemas
│   │   └── game.ts
│   ├── App.tsx         # Main app component
│   ├── main.tsx        # Entry point
│   └── index.css       # Styles
└── package.json
```

## Scripts

- `pnpm dev` - Start Vite development server
- `pnpm build` - Build for production
- `pnpm preview` - Preview production build
- `pnpm convex:dev` - Start Convex development server
- `pnpm convex:deploy` - Deploy Convex functions
- `pnpm lint` - Lint code with Biome
- `pnpm lint:fix` - Lint and auto-fix issues
- `pnpm format` - Format code with Biome
- `pnpm check` - Check formatting, linting, and import sorting
- `pnpm check:fix` - Check and auto-fix all issues

## Pre-commit Hooks

A pre-commit hook automatically runs `pnpm check` before each commit to ensure:
- Code is properly formatted
- No linting errors
- Imports are organized

If the check fails, the commit will be blocked. Fix issues manually with `pnpm check:fix` or `pnpm format`.

## CI/CD

GitHub Actions workflow automatically checks linting and formatting on:
- Push to `main` or `master` branch
- Pull requests to `main` or `master` branch

The workflow runs `pnpm check` to ensure code quality and consistency.

## Technologies

- **React** - UI framework
- **Convex** - Backend-as-a-Service for real-time data
- **Vite** - Build tool and dev server
- **TypeScript** - Type safety
- **Zod** - Schema validation
- **i18next** - Internationalization
- **React i18next** - React bindings for i18next
- **Biome** - Fast linter and formatter

## Features in Detail

### Accessibility

- Full keyboard navigation support
- Screen reader announcements via live regions
- ARIA labels and roles throughout
- Skip links for keyboard users
- Focus management

### Internationalization

- English (en)
- Spanish (es)
- French (fr)
- Automatic language detection
- Language switcher in UI

### Game Management

- Automatic cleanup of waiting games (5 minutes)
- Real-time game state updates
- Player activity tracking
- Opponent disconnect detection

### UI/UX

- Dark mode toggle
- Responsive design
- Smooth animations
- Visual feedback for valid moves
- Drag and drop for Cover Up mode
- Highlighted winning cells
- Game type remembered in localStorage

## License

MIT License - see [LICENSE](LICENSE) file for details.
