import { randomBytes } from "crypto";
import { Room, Player } from "./room.js";

const rooms = new Map();
const sessions = new Map(); // token -> { room, id, timer }
const GRACE_MS = 30000;

function drop(token) {
  const s = sessions.get(token);
  if (!s) return;
  clearTimeout(s.timer);
  sessions.delete(token);
  s.room.remove(s.id);
  if (!s.room.players.size) {
    s.room.game.reset();
    rooms.delete(s.room.id);
  }
}

// one per connection: validates each event and passes it to the room or game
export class MessageHandler {
  constructor(io, socket) {
    Object.assign(this, {
      io,
      socket,
      token: String(socket.handshake.auth.token),
      room: null,
    });
    socket.data.handler = this;
    const events = {
      create_room: this.create,
      join_room: this.join,
      rejoin: this.rejoin,
      leave_room: this.leave,
      ready: () => {
        this.me.ready = !this.me.ready;
        this.room.sync();
      },
      start_game: (_, ack) => {
        if (
          this.isHost &&
          ["lobby", "game_over"].includes(this.room.game.phase)
        )
          ack({ error: this.room.game.start() });
      },
      kick: ({ playerId }) => {
        if (this.isHost && playerId !== socket.id) this.eject(playerId);
      },
      votekick: ({ playerId }) => {
        if (
          playerId !== socket.id &&
          this.room.players.has(playerId) &&
          this.room.vote(socket.id, playerId)
        )
          this.eject(playerId);
      },
      word_chosen: ({ word }) => {
        if (socket.id === this.room.game.drawerId) this.room.game.choose(word);
      },
      guess: ({ text }) => this.room.game.guess(this.me, text),
      chat: ({ text }) => this.room.game.guess(this.me, text),
      sync_canvas: () => socket.emit("canvas_sync", this.room.game.strokes),
    };
    for (const [ev, type] of [
      ["draw_start", "start"],
      ["draw_move", "move"],
      ["draw_end", "end"],
      ["draw_undo", "undo"],
      ["canvas_clear", "clear"],
    ])
      events[ev] = (d) => this.room.game.draw(socket.id, type, d);
    const open = ["create_room", "join_room", "rejoin"]; // allowed outside a room
    for (const [ev, fn] of Object.entries(events))
      socket.on(ev, (data, ack) => {
        if (!open.includes(ev) && !this.me) return;
        try {
          fn.call(this, data ?? {}, typeof ack === "function" ? ack : () => {});
        } catch (err) {
          console.error(ev, err.message);
        } // bad input must not crash the server
      });
    socket.on("disconnect", () => {
      const s = sessions.get(this.token);
      if (s?.id === socket.id) s.timer = setTimeout(drop, GRACE_MS, this.token);
    });
  }
  get me() {
    return this.room?.players.get(this.socket.id);
  }
  get isHost() {
    return this.room.hostId === this.socket.id;
  }
  canJoin(r) {
    return r.players.size < r.settings.maxPlayers && !r.banned.has(this.token);
  }
  leave() {
    if (!this.room) return;
    this.socket.leave(this.room.id);
    this.room = null;
    drop(this.token);
  }
  enter(room, name, ack) {
    this.leave();
    drop(this.token);
    this.room = room;
    this.socket.join(room.id);
    sessions.set(this.token, { room, id: this.socket.id });
    ack({ roomId: room.id });
    room.add(new Player(this.socket.id, name));
  }
  create({ hostName, settings }, ack) {
    const id = randomBytes(3).toString("hex").toUpperCase();
    rooms.set(id, new Room(this.io, id, settings ?? {}));
    this.enter(rooms.get(id), hostName, ack);
  }
  join({ roomId, playerName }, ack) {
    const r = roomId
      ? rooms.get(String(roomId).trim().toUpperCase())
      : [...rooms.values()].find(
          (r) => !r.settings.isPrivate && this.canJoin(r),
        );
    if (!r)
      return ack({
        error: roomId
          ? "No room has that code. Check it and try again."
          : "No public room is open. Create one.",
      });
    if (!this.canJoin(r))
      return ack({
        error: "You can’t join: the room is full or you were removed.",
      });
    this.enter(r, playerName, ack);
  }
  rejoin(_, ack) {
    const s = sessions.get(this.token);
    if (!s) return ack({ ok: false });
    const old = this.io.sockets.sockets.get(s.id);
    if (old && old !== this.socket) {
      old.data.handler.room = null;
      old.emit("replaced");
    }
    clearTimeout(s.timer);
    s.room.rename(s.id, this.socket.id);
    s.id = this.socket.id;
    this.room = s.room;
    this.socket.join(s.room.id);
    ack({ ok: true });
    s.room.sync();
    this.socket.emit("canvas_sync", s.room.game.strokes);
  }
  eject(playerId) {
    const target = this.io.sockets.sockets.get(playerId);
    if (!target || !this.room.players.has(playerId)) return;
    this.room.banned.add(target.data.handler.token);
    target.emit("kicked");
    target.data.handler.leave();
  }
}
