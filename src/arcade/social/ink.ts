export type Point = { x: number; y: number };
const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const last = (s: Point[]) => s[s.length - 1];
function diagonal(s: Point[]) {
  const a = s[0],
    b = last(s);
  const dx = b.x - a.x,
    dy = b.y - a.y;
  if (
    Math.min(Math.abs(dx), Math.abs(dy)) < 30 ||
    Math.abs(dx / dy) > 2 ||
    Math.abs(dy / dx) > 2
  )
    return 0;
  if (
    s.some(
      (p) => Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) > length(a, b) * 12,
    )
  )
    return 0;
  return Math.sign(dx * dy);
}
function crosses(s: Point[], t: Point[]) {
  const a = s[0],
    b = last(s);
  const side = (p: Point) =>
    (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x);
  return side(t[0]) * side(last(t)) < 0;
}
export function recognize(paths: Point[][]) {
  const [s, t] = paths;
  if (!s?.length) return "";
  if (
    paths.length === 2 &&
    t.length &&
    diagonal(s) * diagonal(t) === -1 &&
    crosses(s, t) &&
    crosses(t, s)
  )
    return "X";
  if (paths.length !== 1 || s.length < 7 || length(s[0], last(s)) > 20)
    return "";
  const xs = s.map((p) => p.x),
    ys = s.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs),
    h = Math.max(...ys) - Math.min(...ys);
  if (Math.min(w, h) < 32 || Math.max(w, h) > 2 * Math.min(w, h)) return "";
  let area = 0,
    perimeter = 0;
  s.forEach((p, i) => {
    const q = s[(i + 1) % s.length];
    area += p.x * q.y - q.x * p.y;
    perimeter += length(p, q);
  });
  return Math.abs(area) * 2 * Math.PI > 0.68 * perimeter ** 2 ? "O" : "";
}
