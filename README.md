# 🎨 Doodle Dash

> A real-time multiplayer drawing and guessing game inspired by skribbl.io.
> **Draw it badly. Guess it fast.**

## 🚀 Live Demo

**https://doodle-dash-4jbz.onrender.com/**

---

## ✨ Features

- 🏠 Public and private rooms, joined by code or invite link
- ⚙️ Host settings: players (2–20), rounds (2–10), draw time (15–240 s), word choices (1–5), hints (0–5)
- ✏️ Real-time canvas with colors, brush sizes, eraser, undo and clear
- 💬 Guessing and chat, with private “close guess” alerts
- 🔤 Word modes (normal, hidden, combination), categories and custom words
- 🏆 Speed-based scoring, leaderboard and winner screen
- 🛡️ Host kick and player votekick
- 🔄 30-second window to rejoin after a refresh or dropped connection
- 📱 Responsive layout with mouse and touch drawing

## 🧰 Tech Stack

| Layer        | Technology                              |
| ------------ | --------------------------------------- |
| 🗣️ Languages | JavaScript (ES modules, JSX), HTML, CSS |
| 🖥️ Frontend  | React 18, Vite 6, HTML5 Canvas          |
| ⚙️ Backend   | Node.js, Express 4                      |
| 🔌 Real-time | Socket.IO 4 (WebSockets)                |
| 🧪 Testing   | Node’s built-in test runner             |
| ☁️ Hosting   | Render (single web service)             |

---

## 🏁 Getting Started

**Prerequisites:** Node.js 18 or newer, npm and Git.

### 🍴 Fork and clone

1. Click **Fork** at the top of [the repository](https://github.com/mohdmaazgani/doodle-dash).
2. Clone your fork:

```bash
git clone https://github.com/YOUR-USERNAME/doodle-dash.git
cd doodle-dash
```

### 💻 Run in development (two terminals)

```bash
# Terminal 1: server on http://localhost:3001
cd server
npm install
npm start
```

```bash
# Terminal 2: client on http://localhost:5173
cd client
npm install
npm run dev
```

### 📦 Run the production build (from the root folder)

```bash
npm run build   # installs dependencies and builds the client
npm start       # serves the game on http://localhost:3001
```

### 🧪 Run the tests

With server dependencies installed, run from the root folder:

```bash
npm test
```

The tests cover word matching and scoring, round ending and drawer reconnection.

---

## 🎮 How to Play

1. Enter your name, then create a room or join one.
2. Share the invite link. Guests press **Ready** and the host starts.
3. The drawer picks a word and draws it.
4. Everyone else types guesses. Faster correct guesses earn more.
5. The highest score after the last round wins.

---

## 🏗️ Architecture

```
Browser (React + Canvas)
        ⇅  Socket.IO
Express server → MessageHandler → Room → Game
                                   ↓       ↓
                                 Player  rules.js
```

| Class / module   | Responsibility                                                    |
| ---------------- | ----------------------------------------------------------------- |
| `MessageHandler` | One per connection: routes events, manages sessions and rejoining |
| `Room`           | Players, settings, chat, votes and state broadcasting             |
| `Game`           | Turns, timer, hints, scoring and strokes                          |
| `Player`         | Per-player state                                                  |
| `rules.js`       | Pure helpers for cleaning input, matching and points              |

### 🧩 Client components

```
main.jsx ── useGame.js ── socket.js
   ├── Home.jsx ── Rules.jsx
   └── Game.jsx
         ├── PlayerList.jsx
         ├── Stage.jsx ── Canvas.jsx
         └── Chat.jsx
```

### 📁 Folder Structure

```
doodle-dash/
├── package.json          # root build, start and test scripts
├── README.md
├── server/
│   ├── index.js          # Express + Socket.IO entry point
│   ├── handler.js        # MessageHandler
│   ├── room.js           # Room and Player
│   ├── game.js           # Game
│   ├── rules.js          # matching and scoring helpers
│   ├── words.js          # categorized word list
│   ├── game.test.js      # automated tests
│   └── package.json
└── client/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx        # entry point: shows Home or Game
        ├── Home.jsx        # name, join and create-room screen
        ├── Rules.jsx       # how to play and rules
        ├── Game.jsx        # game layout and top bar
        ├── Stage.jsx       # canvas area, lobby, word choice, results
        ├── Canvas.jsx      # drawing tools and stroke rendering
        ├── PlayerList.jsx  # scores, kick and vote out
        ├── Chat.jsx        # messages and guess input
        ├── useGame.js      # server-driven game state
        ├── socket.js       # Socket.IO connection
        ├── ui.jsx          # shake animation and error message
        └── style.css
```

### 🖌️ How drawing syncs

Pointer positions are scaled to a fixed 800×600 space and sent as `draw_start`, `draw_move` and `draw_end`. The server checks that the sender is the drawer, stores the stroke and broadcasts `draw_data` to the whole room. Undo, clear and late joins redraw from the stored strokes.

### 🔁 Game flow

`lobby → choosing → drawing → round_end → next turn … → game_over`

The server controls turns, timing and scores. The secret word is sent only to the drawer and to players who have guessed it, until the round ends.

### 🎯 Matching and scoring

- Guesses ignore capitals and extra spaces; partial words don’t score.
- Guesser: 100 plus up to 400 for speed, minus 30 per earlier solver (minimum 50).
- Drawer: the guesser’s points divided by the number of other players, per correct guess.

### 📡 Socket Events

| Area    | Client → Server                                                                               | Server → Client                                               |
| ------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Room    | `create_room`, `join_room`, `rejoin`, `leave_room`, `ready`, `start_game`, `kick`, `votekick` | `player_joined`, `player_left`, `kicked`, `replaced`          |
| Game    | `word_chosen`                                                                                 | `game_state`, `round_start`, `tick`, `round_end`, `game_over` |
| Drawing | `draw_start`, `draw_move`, `draw_end`, `draw_undo`, `canvas_clear`, `sync_canvas`             | `draw_data`, `canvas_sync`                                    |
| Chat    | `guess`, `chat`                                                                               | `guess_result`, `chat_message`                                |

---

## ☁️ Deployment (Render)

| Setting        | Value           |
| -------------- | --------------- |
| Language       | Node            |
| Root Directory | _(empty)_       |
| Build Command  | `npm run build` |
| Start Command  | `npm start`     |

No environment variables are required. Express serves the built client and the WebSocket server from one URL.

## ⚠️ Known Limitations

- Game state is held in memory, so a server restart clears all rooms.
- It runs as a single instance.
- Kick bans are tied to a browser tab.

## 🔮 Future Improvements

Spectator mode, round replay, avatar selection and word lists in more languages.

## 👤 Author

[mohdmaazgani](https://github.com/mohdmaazgani)
