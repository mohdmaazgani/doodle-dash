import { socket } from "./socket.js";
import { nudge } from "./ui.jsx";
import PlayerList from "./PlayerList.jsx";
import Stage from "./Stage.jsx";
import Chat from "./Chat.jsx";

export default function Game({ g, log, time, error, setError, leave }) {
  const me = g.players.find((p) => p.id === socket.id);
  const host = g.hostId === socket.id,
    mine = g.drawerId === socket.id;
  const ranked = [...g.players].sort((a, b) => b.score - a.score);
  const idle = g.phase === "lobby" || g.phase === "game_over";
  const start = () =>
    socket.emit("start_game", {}, (r) => {
      setError(r.error || "");
      if (r.error) setTimeout(() => nudge("start"));
    });
  const back = () => {
    if (!idle && !confirm("Leave this game?")) return;
    leave();
    history.replaceState(null, "", location.pathname);
  };
  const drawing = g.phase === "drawing";

  return (
    <>
      <header>
        <button onClick={back}>← Back</button>
        <b>
          {idle
            ? "Room " + g.roomId
            : `Round ${g.round} of ${g.settings.rounds}`}
        </b>
        <strong>
          {g.word ||
            (g.phase === "drawing"
              ? g.hints === "?"
                ? "Word hidden"
                : g.hints
              : "")}
        </strong>
        {idle ? (
          <button
            onClick={() =>
              navigator.clipboard.writeText(
                `${location.origin}?room=${g.roomId}`,
              )
            }
          >
            Copy invite link
          </button>
        ) : (
          <b className={"time" + (time <= 10 ? " low" : "")}>{time}s</b>
        )}
      </header>
      <PlayerList g={g} ranked={ranked} host={host} />
      <Stage
        g={g}
        ranked={ranked}
        host={host}
        mine={mine}
        error={error}
        start={start}
      />
      <Chat
        log={log}
        drawing={drawing}
        guessing={drawing && !mine && !me?.guessed}
      />
    </>
  );
}
