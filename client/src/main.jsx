import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { io } from "socket.io-client";
import Canvas from "./Canvas.jsx";
import "./style.css";

let token = (sessionStorage.token ||= Math.random().toString(36).slice(2));
const socket = io(
  import.meta.env.DEV ? "http://localhost:3001" : location.origin,
  { auth: { token } },
);
const invite = new URLSearchParams(location.search).get("room") || "";
const FIELDS = [
  ["maxPlayers", "Players", 2, 20],
  ["rounds", "Rounds", 2, 10],
  ["drawTime", "Draw time (s)", 15, 240],
  ["wordCount", "Word choices", 1, 5],
  ["hints", "Hints", 0, 5],
];

// red message + shake (and phone vibration) on the field that needs attention
function nudge(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.focus();
  navigator.vibrate?.(200);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    el.animate(
      [0, -10, 10, -7, 7, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      400,
    );
}
const Err = ({ children }) =>
  children ? (
    <span className="err" role="alert">
      {children}
    </span>
  ) : null;
const STEPS = [
  ["Get a room", "Host a game and share the invite link, or join with a code."],
  ["Ready up", "Guests press ready, then the host starts."],
  ["Draw", "On your turn, pick a word and draw it. No writing the answer."],
  ["Guess", "Type what you see. Faster guesses earn more points."],
  ["Win", "After the last round, the highest score wins."],
];

function Home({ error, setError }) {
  const [name, setName] = useState(""),
    [code, setCode] = useState(invite),
    [bad, setBad] = useState({});
  const [s, set] = useState({
    maxPlayers: 8,
    rounds: 3,
    drawTime: 80,
    wordCount: 3,
    hints: 2,
    wordMode: "normal",
    category: "all",
    isPrivate: true,
    customWords: "",
  });
  const go = (ev, data) => {
    const b = {};
    if (!name.trim()) b.name = "Enter your name to continue.";
    if (ev === "join_room" && "roomId" in data && !code.trim())
      b.code = "Enter a room code.";
    if (ev === "create_room")
      FIELDS.forEach(([k, , min, max]) => {
        if (
          String(s[k]) === "" ||
          !Number.isInteger(+s[k]) ||
          s[k] < min ||
          s[k] > max
        )
          b[k] = `Use ${min} to ${max}.`;
      });
    setBad(b);
    setError("");
    if (Object.keys(b).length) return nudge(Object.keys(b)[0]);
    socket.emit(ev, data, (r) => {
      if (r.error) {
        setError(r.error);
        nudge("code");
      }
    });
  };
  const field = (id, props) => (
    <>
      <input id={id} aria-invalid={!!bad[id]} {...props} />
      <Err>{bad[id]}</Err>
    </>
  );
  const select = (k, label, opts) => (
    <label>
      {label}
      <select value={s[k]} onChange={(e) => set({ ...s, [k]: e.target.value })}>
        {opts.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
  return (
    <main className="home">
      <svg className="doodles" viewBox="0 0 800 160" aria-hidden="true">
        <path pathLength="1" d="M40 90q30-70 60 0t60 0" />
        <path
          pathLength="1"
          d="M660 40l15 35 38 3-29 25 9 37-33-20-33 20 9-37-29-25 38-3z"
        />
      </svg>
      <h1 aria-label="Doodle Dash">
        {[..."Doodle Dash"].map((ch, i) => (
          <span
            key={i}
            aria-hidden="true"
            style={{ animationDelay: i * 0.08 + "s" }}
          >
            {ch}
          </span>
        ))}
      </h1>
      <p>Draw it badly. Guess it fast.</p>
      {field("name", {
        "aria-label": "Your name",
        placeholder: "Your name",
        maxLength: 16,
        value: name,
        onChange: (e) => {
          setName(e.target.value);
          setBad({});
        },
      })}
      <div className="cols">
        <section>
          <h2>Join a game</h2>
          {field("code", {
            "aria-label": "Room code",
            placeholder: "Room code",
            value: code,
            onChange: (e) => {
              setCode(e.target.value);
              setBad({});
            },
          })}
          <Err>{error}</Err>
          <button
            className="main"
            onClick={() =>
              go("join_room", { roomId: code.trim(), playerName: name })
            }
          >
            Join room
          </button>
          <button onClick={() => go("join_room", { playerName: name })}>
            Join a public room
          </button>
        </section>
        <section>
          <h2>Host a game</h2>
          <div className="grid">
            {FIELDS.map(([k, label, min, max]) => (
              <label key={k}>
                {label}
                {field(k, {
                  type: "number",
                  min,
                  max,
                  value: s[k],
                  onChange: (e) => set({ ...s, [k]: e.target.value }),
                })}
              </label>
            ))}
            {select("wordMode", "Word mode", [
              "normal",
              "hidden",
              "combination",
            ])}
            {select("category", "Category", [
              "all",
              "animals",
              "objects",
              "actions",
              "places",
            ])}
          </div>
          <input
            aria-label="Custom words"
            placeholder="Extra words, comma separated"
            value={s.customWords}
            onChange={(e) => set({ ...s, customWords: e.target.value })}
          />
          <label className="row">
            <input
              type="checkbox"
              checked={s.isPrivate}
              onChange={(e) => set({ ...s, isPrivate: e.target.checked })}
            />
            Private (invite only)
          </label>
          <button
            className="main"
            onClick={() => go("create_room", { hostName: name, settings: s })}
          >
            Create room
          </button>
        </section>
      </div>
      <section className="rules">
        <h2>How to play</h2>
        <p>
          Doodle Dash is an online drawing and guessing game for 2 to 20
          players. Each turn, one person draws a secret word while everyone else
          races to guess it.
        </p>
        <ol>
          {STEPS.map(([t, d]) => (
            <li key={t}>
              <b>{t}.</b> {d}
            </li>
          ))}
        </ol>
        <h2>Rules</h2>
        <ul>
          <li>Spelling must match; capitals and extra spaces don’t matter.</li>
          <li>Hints reveal letters over time, if the host turns them on.</li>
          <li>The drawer earns points when others guess correctly.</li>
          <li>The host can kick; players can vote someone out.</li>
        </ul>
      </section>
    </main>
  );
}

function App() {
  const [g, setG] = useState(null),
    [log, setLog] = useState([]),
    [time, setTime] = useState(0);
  const [offline, setOffline] = useState(false);
  const [text, setText] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    socket.on("game_state", (s) => {
      setG(s);
      setTime(s.timeLeft);
    });
    socket.on("tick", setTime);
    socket.on("chat_message", (m) => setLog((l) => [...l.slice(-80), m]));
    const out = (msg) => {
      setG(null);
      setLog([]);
      setError(msg);
    };
    socket.on("kicked", () =>
      out("The host or a vote removed you from the room."),
    );
    socket.on("replaced", () => {
      token = sessionStorage.token = Math.random().toString(36).slice(2);
      socket.auth = { token };
      out("This game was opened in another tab.");
    });
    // runs on first load and after every drop: reclaim the seat if it is still held
    const rejoin = () =>
      socket.emit("rejoin", {}, (r) => {
        setOffline(false);
        if (!r.ok) setG(null);
      });
    socket.on("connect", rejoin);
    if (socket.connected) rejoin();
    socket.on("disconnect", (reason) => {
      setOffline(true);
      if (reason === "io server disconnect") socket.connect();
    });
    return () => socket.removeAllListeners();
  }, []);
  const banner = offline && (
    <p className="banner" role="status">
      Reconnecting… a sleeping server can take about a minute.
    </p>
  );
  if (!g)
    return (
      <>
        {banner}
        <Home error={error} setError={setError} />
      </>
    );

  const me = g.players.find((p) => p.id === socket.id),
    host = g.hostId === socket.id;
  const drawer = g.players.find((p) => p.id === g.drawerId),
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
    socket.emit("leave_room");
    setG(null);
    setLog([]);
    setError("");
    history.replaceState(null, "", location.pathname);
  };
  const send = (e) => {
    e.preventDefault();
    if (!text.trim()) return nudge("guess");
    socket.emit(g.phase === "drawing" ? "guess" : "chat", { text });
    setText("");
  };

  return (
    <main className="game">
      {banner}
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
              <button
                onClick={() => socket.emit("votekick", { playerId: p.id })}
              >
                Vote out
              </button>
            )}
          </li>
        ))}
      </ol>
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
            {g.phase === "round_end" && <h2>The word was “{g.word}”</h2>}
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
      <aside>
        <div className="log" aria-live="polite">
          {[...log].reverse().map((m, i) => (
            <p key={log.length - i} className={m.kind}>
              {m.playerName && <b>{m.playerName}: </b>}
              {m.text}
            </p>
          ))}
        </div>
        <form onSubmit={send}>
          <input
            id="guess"
            aria-label="Guess or chat"
            maxLength="80"
            placeholder={
              g.phase === "drawing" && !mine && !me?.guessed
                ? "Type your guess"
                : "Say something"
            }
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </form>
      </aside>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
