import { useEffect, useState } from "react";
import { socket, resetToken } from "./socket.js";

// all server-driven state lives here; screens only render it
export function useGame() {
  const [g, setG] = useState(null),
    [log, setLog] = useState([]),
    [time, setTime] = useState(0);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState("");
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
      resetToken();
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
  const leave = () => {
    socket.emit("leave_room");
    setG(null);
    setLog([]);
    setError("");
  };
  return { g, log, time, offline, error, setError, leave };
}
