import { WORDS } from "./words.js";
import { clamp, clean, shuffle, isClose, pointsFor } from "./rules.js";

export class Game {
  constructor(room) {
    this.room = room;
    this.reset();
  }
  reset() {
    clearInterval(this.timer);
    Object.assign(this, {
      phase: "lobby",
      round: 0,
      queue: [],
      drawerId: null,
      word: "",
      options: [],
      strokes: [],
      revealed: new Set(),
      timeLeft: 0,
    });
  }
  knows(p) {
    return p.id === this.drawerId || p.guessed;
  }

  mask() {
    if (this.room.settings.wordMode === "hidden") return "?";
    return [...this.word]
      .map((c, i) => (c === " " || this.revealed.has(i) ? c : "_"))
      .join("");
  }
  start() {
    if (this.room.players.size < 2)
      return "You need at least 2 players. Share the invite link.";
    if (
      this.phase === "lobby" &&
      this.room.list().some((p) => p.id !== this.room.hostId && !p.ready)
    )
      return "Waiting for everyone to ready up.";
    this.reset();
    this.room.list().forEach((p) => (p.score = 0));
    this.nextTurn();
  }
  countdown(seconds, onDone, onTick) {
    clearInterval(this.timer);
    this.timeLeft = seconds;
    this.timer = setInterval(() => {
      this.timeLeft--;
      this.room.emit("tick", this.timeLeft);
      onTick?.();
      if (this.timeLeft <= 0) onDone();
    }, 1000);
  }
  nextTurn() {
    if (!this.queue.length) {
      if (this.round >= this.room.settings.rounds) return this.finish();
      this.round++;
      this.queue = [...this.room.players.keys()];
    }
    this.drawerId = this.queue.shift();
    this.room.list().forEach((p) => (p.guessed = false));
    const { category, customWords, wordCount, wordMode } = this.room.settings;
    const pool = [
      ...new Set([
        ...(category === "all" ? Object.values(WORDS).flat() : WORDS[category]),
        ...customWords,
      ]),
    ];
    this.options = shuffle(pool).slice(0, wordCount * 2);
    this.options =
      wordMode === "combination"
        ? this.options
            .slice(0, wordCount)
            .map((w, i) => `${w} ${this.options[wordCount + i] ?? pool[0]}`)
        : this.options.slice(0, wordCount);
    Object.assign(this, {
      phase: "choosing",
      word: "",
      strokes: [],
      revealed: new Set(),
    });
    this.room.emit("canvas_sync", []);
    this.countdown(15, () => this.choose(this.options[0]));
    this.room.io
      .to(this.drawerId)
      .emit("round_start", {
        drawerId: this.drawerId,
        wordOptions: this.options,
        drawTime: this.room.settings.drawTime,
      });
    this.room.sync();
  }
  choose(word) {
    if (this.phase !== "choosing" || !this.options.includes(word)) return;
    this.word = word;
    this.phase = "drawing";
    const { drawTime, hints, wordMode } = this.room.settings;
    const letters = shuffle(
      [...word].map((c, i) => (c === " " ? -1 : i)).filter((i) => i >= 0),
    );
    const total =
      wordMode === "hidden" ? 0 : Math.min(hints, letters.length - 1);
    this.countdown(
      drawTime,
      () => this.endRound(),
      () => {
        const due = Math.floor(
          (drawTime - this.timeLeft) / (drawTime / (total + 1)),
        );
        if (this.revealed.size < Math.min(due, total)) {
          this.revealed.add(letters[this.revealed.size]);
          this.room.sync();
        }
      },
    );
    this.room.sync();
  }
  guess(p, text) {
    text = clean(text);
    if (!text) return;
    if (this.phase !== "drawing") return this.room.chat(p, text);
    // drawer and solvers talk privately so the word cannot leak
    if (this.knows(p))
      return this.room
        .list()
        .filter((q) => this.knows(q))
        .forEach((q) => this.room.chat(p, text, q.id));
    const g = text.toLowerCase(),
      w = this.word.toLowerCase();
    if (g !== w) {
      this.room.chat(p, text);
      this.room.io
        .to(p.id)
        .emit("guess_result", {
          correct: false,
          playerId: p.id,
          playerName: p.name,
          points: 0,
        });
      if (isClose(g, w)) this.room.system(`“${text}” is close!`, "warn", p.id);
      return;
    }
    const order = this.room.list().filter((q) => q.guessed).length;
    const points = pointsFor(this.timeLeft, this.room.settings.drawTime, order);
    p.guessed = true;
    p.score += points;
    const drawer = this.room.players.get(this.drawerId);
    if (drawer)
      drawer.score += Math.round(points / (this.room.players.size - 1));
    this.room.emit("guess_result", {
      correct: true,
      playerId: p.id,
      playerName: p.name,
      points,
    });
    this.room.system(`${p.name} guessed the word! +${points}`, "good");
    this.room.sync();
    this.checkAllGuessed();
  }
  checkAllGuessed() {
    if (
      this.phase === "drawing" &&
      this.room.list().every((p) => this.knows(p))
    )
      this.endRound();
  }
  endRound() {
    this.phase = "round_end";
    this.room.emit("round_end", {
      word: this.word,
      scores: this.room.leaderboard(),
      nextDrawer: this.queue[0],
    });
    this.countdown(5, () => this.nextTurn());
    this.room.sync();
  }
  finish() {
    clearInterval(this.timer);
    this.phase = "game_over";
    this.drawerId = null;
    const leaderboard = this.room.leaderboard();
    this.room.emit("game_over", { winner: leaderboard[0], leaderboard });
    this.room.sync();
  }
  draw(id, type, d = {}) {
    if (this.phase !== "drawing" || id !== this.drawerId) return;
    const point = [clamp(d.x, 0, 800, 0), clamp(d.y, 0, 600, 0)];
    const last = this.strokes.at(-1);
    if (type === "start") {
      if (this.strokes.length >= 2000) return;
      const s = {
        color: clean(d.color, 9),
        size: clamp(d.size, 1, 60, 6),
        points: [point],
        open: true,
      };
      this.strokes.push(s);
      this.room.emit("draw_data", { ...s, from: point, to: point });
    } else if (type === "move" && last?.open && last.points.length < 5000) {
      const from = last.points.at(-1);
      last.points.push(point);
      this.room.emit("draw_data", {
        color: last.color,
        size: last.size,
        from,
        to: point,
      });
    } else if (type === "end" && last) last.open = false;
    else if (type === "undo" || type === "clear") {
      type === "undo" ? this.strokes.pop() : (this.strokes = []);
      this.room.emit("canvas_sync", this.strokes);
    }
  }
}
