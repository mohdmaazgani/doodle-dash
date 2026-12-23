// pure game rules, kept apart so they can be unit tested
export const clamp = (v, min, max, d) =>
  Number.isFinite(+v) ? Math.min(max, Math.max(min, Math.round(+v))) : d;
export const clean = (s, n = 80) =>
  String(s ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, n);
export const shuffle = (a) =>
  a
    .map((x) => [Math.random(), x])
    .sort((p, q) => p[0] - q[0])
    .map((p) => p[1]);
// true when one inserted, deleted or changed letter separates a and b
export const isClose = (a, b) => {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] && a[i] === b[i]) i++;
  return [
    [1, 1],
    [1, 0],
    [0, 1],
  ].some(([x, y]) => a.slice(i + x) === b.slice(i + y));
};
export const pointsFor = (timeLeft, drawTime, order) =>
  Math.max(50, Math.round(100 + (400 * timeLeft) / drawTime) - order * 30);
