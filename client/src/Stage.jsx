import Canvas from "./Canvas.jsx";
import { socket } from "./socket.js";
import { Err } from "./ui.jsx";

export default function Stage({ g, ranked, host, mine, error, start }) {
  const me = g.players.find((p) => p.id === socket.id);
  const drawer = g.players.find((p) => p.id === g.drawerId);
  return (
    <div className="stage">
      <Canvas socket={socket} canDraw={mine && g.phase === "drawing"} />
      {g.phase !== "drawing" && (
        <div className="overlay">
          {g.phase === "lobby" && (
            <>
              <h2>Waiting for players</h2>
              {host ? (
                <>
                  <button id="start" className="main" onClick={start}>
                    Start game
                  </button>
                  <Err>{error}</Err>
                </>
              ) : (
                <button className="main" onClick={() => socket.emit("ready")}>
                  {me?.ready ? "Not ready yet" : "I’m ready"}
                </button>
              )}
            </>
          )}
          {g.phase === "choosing" &&
            (mine ? (
              <>
                <h2>Pick a word</h2>
                {g.wordOptions.map((w) => (
                  <button
                    key={w}
                    className="main"
                    onClick={() => socket.emit("word_chosen", { word: w })}
                  >
                    {w}
                  </button>
                ))}
              </>
            ) : (
              <h2>{drawer?.name} is picking a word</h2>
            ))}
          {g.phase === "round_end" && (
            <h2>{g.word ? `The word was “${g.word}”` : "Turn skipped"}</h2>
          )}
          {g.phase === "game_over" && (
            <>
              {Array.from({ length: 30 }, (_, i) => (
                <i
                  key={i}
                  className="confetti"
                  style={{
                    left: i * 3.4 + "%",
                    background: `hsl(${i * 47} 80% 60%)`,
                    animationDelay: (i % 7) * 0.15 + "s",
                  }}
                />
              ))}
              <h2>
                {ranked
                  .filter((p) => p.score === ranked[0].score)
                  .map((p) => p.name)
                  .join(" and ")}{" "}
                won!
              </h2>
              <ol>
                {ranked.map((p) => (
                  <li key={p.id}>
                    {p.name}: {p.score}
                  </li>
                ))}
              </ol>
              {host && (
                <button className="main" onClick={start}>
                  Play again
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
