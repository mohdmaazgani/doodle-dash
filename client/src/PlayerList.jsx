import { socket } from "./socket.js";

export default function PlayerList({ g, ranked, host }) {
  return (
    <ol className="players">
      {ranked.map((p) => (
        <li key={p.id} className={p.guessed ? "got" : ""}>
          <span
            className="avatar"
            style={{
              background: `hsl(${[...p.name].reduce((a, c) => a + c.charCodeAt(0) * 37, 0) % 360} 75% 72%)`,
            }}
          >
            {p.name[0].toUpperCase()}
          </span>
          <span>
            {p.name}
            {p.id === socket.id && " (you)"}
            <small>
              {g.phase === "lobby"
                ? p.id === g.hostId
                  ? "Host"
                  : p.ready
                    ? "Ready"
                    : "Not ready"
                : p.score + " points"}
              {p.id === g.drawerId && ", drawing"}
            </small>
          </span>
          {host && p.id !== socket.id && (
            <button onClick={() => socket.emit("kick", { playerId: p.id })}>
              Kick
            </button>
          )}
          {!host && p.id !== socket.id && g.players.length > 2 && (
            <button onClick={() => socket.emit("votekick", { playerId: p.id })}>
              Vote out
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}
