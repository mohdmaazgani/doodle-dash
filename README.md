# Doodle Dash (skribbl.io clone)
**Live URL:** _add your Netlify URL here after deploying_

## Run locally (Node 18+)
    cd server && npm install && npm start      # http://localhost:3001
    cd client && npm install && npm run dev    # http://localhost:5173

## Deploy
Netlify cannot host a long-running WebSocket server, so the app is split.
1. Push to GitHub.
2. Render > New Web Service: root `server`, build `npm install`, start `npm start`.
3. Netlify > import the repo (netlify.toml is used). Set `VITE_SERVER_URL` to the Render URL, then deploy.
4. On Render set `CLIENT_URL` to the Netlify URL (no trailing slash).

Render's free tier sleeps when idle, so the first connection can be slow.

## Architecture
    React (Netlify) <-- Socket.IO --> Express server (Render) > Room > Player
- **Server is the authority** for turns, timer, scores and words. Guessers never receive the word.
- **Phases:** lobby > choosing > drawing > round_end > (next turn) > game_over.
- **Drawing:** pointer events are scaled to 800x600, sent as draw_start/move/end, stored as strokes, and broadcast as draw_data to everyone (drawer included, so all canvases match). Undo and clear resend the stroke list; late joiners get it too.
- **Matching:** trimmed, spaces collapsed, case-insensitive, exact. One-letter misses get a private "close" hint; partial words do not score.
- **Scoring:** 100 + up to 400 for speed, minus 30 per earlier solver (min 50). Drawer earns points / (players - 1) per solver.
- **OOP:** `Room` owns participants, game state and broadcasting; `Player` holds per-user state.

## Events added to the suggested list
`ready`, `kick`, `votekick`, `leave_room`, `sync_canvas`, `tick`, `canvas_sync`.

## Limits
State is in memory (one server instance). A refresh leaves the room. A kick ban is tied to the browser tab, so it is easy to bypass.
