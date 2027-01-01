# Ludo Night

Ludo Night is a browser-based version of the classic Ludo board game. Play online with friends using a room code, or set up a local game for people sharing one device. No account or sign-up is required.

## Features

- **Online rooms:** Host a room and share its six-character code or invite link. Rooms support up to four players.
- **Local play:** Choose two to four seats and configure each as a human or computer player. Pass the device between local players.
- **Game rules:** Roll to bring tokens out, move around the board, capture opponents, earn bonus rolls, and race all four tokens home.
- **Reconnect support:** Online players can reconnect to their room; disconnected seats are handled by the host's automatic play logic.
- **Accessible, responsive interface:** Designed for desktop and mobile, with keyboard-friendly controls and game status announcements.

Online multiplayer uses PeerJS data connections and requires an internet connection. Room state is hosted by the player who creates the room, so that player needs to keep the game open while the room is active. Local player names are remembered in the browser; game state is not saved as a permanent account or cloud profile.

## Run locally

### Requirements

- Node.js
- pnpm (the repository pins pnpm 12.3.4 in `package.json`)

### Install and start

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

To create a production build and run it locally:

```bash
pnpm build
pnpm start
```

## How to play

1. Enter a player name.
2. Choose **Create room** to host an online game, then share the displayed invite code/link. Friends can join with the code. The host starts once at least two players are in the room.
3. Or choose **Play on this device**, select two, three, or four seats, configure the players, and start.
4. Roll the die and select a highlighted token when a move is available. The game explains the current event and whose turn it is.

An invitation link can prefill the room code on the home screen. Room codes contain six letters or numbers.

## Technology

- Next.js 16 App Router and React 19
- TypeScript
- Tailwind CSS 4
- PeerJS for online peer-to-peer room connections
- Lucide icons, Sonner notifications, and Vercel Web Analytics in production

## Project structure

- `app/` — App Router entry point, root layout, metadata, and global styles
- `components/ludo/` — Home screen, local setup, online lobby, board, and game views
- `hooks/` — Local game, online room, automatic play, sound, and token display behavior
- `lib/ludo/` — Game rules, board/color definitions, and sound helpers

## Available scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Start the production server after building |
