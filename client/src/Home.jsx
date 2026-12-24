import { useState } from "react";
import { socket } from "./socket.js";
import { nudge, Err } from "./ui.jsx";
import Rules from "./Rules.jsx";

const invite = new URLSearchParams(location.search).get("room") || "";
// key, label, min, max, placeholder, help text
const FIELDS = [
  ["maxPlayers", "Players", 2, 20, "Enter 2 to 20", "How many people can join"],
  ["rounds", "Rounds", 2, 10, "Enter 2 to 10", "Everyone draws once per round"],
  [
    "drawTime",
    "Draw time",
    15,
    240,
    "Enter 15 to 240",
    "Seconds for each drawing",
  ],
  [
    "wordCount",
    "Word choices",
    1,
    5,
    "Enter 1 to 5",
    "Words the drawer picks from",
  ],
  [
    "hints",
    "Hints",
    0,
    5,
    "Enter 0 to 5",
    "Letters revealed, 0 turns hints off",
  ],
];

export default function Home({ error, setError }) {
  const [name, setName] = useState(""),
    [code, setCode] = useState(invite),
    [bad, setBad] = useState({});
  const [s, set] = useState({
    maxPlayers: "",
    rounds: "",
    drawTime: "",
    wordCount: "",
    hints: "",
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
          b[k] = `Please enter ${min} to ${max}.`;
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
        placeholder: "Enter your name",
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
            placeholder: "Enter the 6-character room code",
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
            {FIELDS.map(([k, label, min, max, placeholder, help]) => (
              <label key={k}>
                {label}
                {field(k, {
                  type: "number",
                  min,
                  max,
                  placeholder,
                  value: s[k],
                  onChange: (e) => set({ ...s, [k]: e.target.value }),
                })}
                <small>{help}</small>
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
            placeholder="Optional: add your own words, comma separated"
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
