import { useState } from "react";
import { socket } from "./socket.js";
import { nudge, Err } from "./ui.jsx";
import Rules from "./Rules.jsx";

const invite = new URLSearchParams(location.search).get("room") || "";
const FIELDS = [
  ["maxPlayers", "Players", 2, 20],
  ["rounds", "Rounds", 2, 10],
  ["drawTime", "Draw time (s)", 15, 240],
  ["wordCount", "Word choices", 1, 5],
  ["hints", "Hints", 0, 5],
];

export default function Home({ error, setError }) {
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
      <Rules />
    </main>
  );
}
