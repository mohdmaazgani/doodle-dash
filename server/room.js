import { WORDS } from "./words.js";
import { clamp, clean, shuffle, isClose, pointsFor } from "./rules.js";
import { Game } from "./game.js";

export class Player {
  constructor(id, name) {
    Object.assign(this, {
      id,
      name: clean(name, 16) || "Player",
      score: 0,
      ready: false,
      guessed: false,
    });
  }
}

export class Room {
  constructor(io, id, s = {}) {
    this.io = io;
    this.id = id;
    this.players = new Map();
    this.banned = new Set();
    this.settings = {
      maxPlayers: clamp(s.maxPlayers, 2, 20, 8),
      rounds: clamp(s.rounds, 2, 10, 3),
      drawTime: clamp(s.drawTime, 15, 240, 80),
      wordCount: clamp(s.wordCount, 1, 5, 3),
      hints: clamp(s.hints, 0, 5, 2),
      isPrivate: !!s.isPrivate,
      wordMode: ["normal", "hidden", "combination"].includes(s.wordMode)
        ? s.wordMode
        : "normal",
      category: Object.hasOwn(WORDS, s.category) ? s.category : "all",
      customWords: String(s.customWords ?? "")
        .split(",")
        .map((w) => clean(w, 30).toLowerCase())
        .filter(Boolean)
        .slice(0, 200),
    };
    this.game = new Game(this);
  }
  emit(ev, data) {
    this.io.to(this.id).emit(ev, data);
  }
  system(text, kind = "info", to = this.id) {
    this.io.to(to).emit("chat_message", { text, kind });
  }
  list() {
    return [...this.players.values()];
  }
  leaderboard() {
    return this.list().sort((a, b) => b.score - a.score);
  }
  sync() {
    for (const p of this.list())
      this.io.to(p.id).emit("game_state", {
        roomId: this.id,
        hostId: this.hostId,
        settings: this.settings,
        players: this.list().map(({ votes, ...rest }) => rest),
        phase: this.game.phase,
        round: this.game.round,
        drawerId: this.game.drawerId,
        timeLeft: this.game.timeLeft,
        word:
          this.game.knows(p) || this.game.phase === "round_end"
            ? this.game.word
            : "",
        hints: this.game.mask(),
        wordOptions:
          p.id === this.game.drawerId && this.game.phase === "choosing"
            ? this.game.options
            : [],
      });
  }
  add(p) {
    this.players.set(p.id, p);
    this.hostId ??= p.id;
    this.emit("player_joined", { player: p, players: this.list() });
    this.system(`${p.name} joined`);
    this.sync();
    this.io.to(p.id).emit("canvas_sync", this.game.strokes);
  }
  remove(id) {
    const p = this.players.get(id);
    if (!p) return;
    this.players.delete(id);
    this.game.queue = this.game.queue.filter((q) => q !== id);
    if (this.hostId === id) this.hostId = this.players.keys().next().value;
    this.emit("player_left", { playerId: id, players: this.list() });
    this.system(`${p.name} left`);
    if (
      this.game.phase !== "lobby" &&
      this.game.phase !== "game_over" &&
      this.players.size < 2
    )
      this.game.finish();
    else if (
      id === this.game.drawerId &&
      (this.game.phase === "choosing" || this.game.phase === "drawing")
    )
      this.game.endRound();
    else this.game.checkAllGuessed();
    this.sync();
  }
  vote(voter, target) {
    const votes = (this.players.get(target).votes ??= new Set());
    votes.add(voter);
    const count = [...votes].filter((v) => this.players.has(v)).length;
    const needed = Math.max(2, Math.floor((this.players.size - 1) / 2) + 1);
    this.system(
      `Vote to remove ${this.players.get(target).name}: ${count}/${needed}`,
      "warn",
    );
    return count >= needed;
  }
  chat(p, text, to = this.id) {
    this.io
      .to(to)
      .emit("chat_message", { playerId: p.id, playerName: p.name, text });
  }
  // a returning player keeps seat, score and turn under the new socket id
  rename(from, to) {
    const p = this.players.get(from);
    if (!p) return false;
    p.id = to;
    this.players = new Map(
      [...this.players].map(([id, v]) => [id === from ? to : id, v]),
    );
    if (this.hostId === from) this.hostId = to;
    if (this.game.drawerId === from) this.game.drawerId = to;
    this.game.queue = this.game.queue.map((q) => (q === from ? to : q));
    return true;
  }
}
