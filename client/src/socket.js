import { io } from "socket.io-client";

const token = (sessionStorage.token ||= Math.random().toString(36).slice(2));
export const socket = io(
  import.meta.env.DEV ? "http://localhost:3001" : location.origin,
  { auth: { token } },
);

// used when another tab takes over this player's seat
export function resetToken() {
  sessionStorage.token = Math.random().toString(36).slice(2);
  socket.auth = { token: sessionStorage.token };
}
