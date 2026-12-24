import { useState } from "react";
import { socket } from "./socket.js";
import { nudge } from "./ui.jsx";

export default function Chat({ log, drawing, guessing }) {
  const [text, setText] = useState("");
  const send = (e) => {
    e.preventDefault();
    if (!text.trim()) return nudge("guess");
    socket.emit(drawing ? "guess" : "chat", { text });
    setText("");
  };
  return (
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
          placeholder={guessing ? "Type your guess" : "Say something"}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </form>
    </aside>
  );
}
