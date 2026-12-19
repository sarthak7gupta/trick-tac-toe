import { actor, cells, type Side, token } from "./rules";
export type Point = { x: number; y: number };
export type Disc = Point & { side: Side; id: number };
export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
export function control(discs: Disc[]) {
  return cells.flatMap((cell) => {
    const cx = (cell % 3) * 100 + 50,
      cy = Math.floor(cell / 3) * 100 + 50;
    const distance = (d: Disc) => Math.hypot(d.x - cx, d.y - cy);
    const owner = discs
      .filter((d) => Math.floor(d.x / 100) + 3 * Math.floor(d.y / 100) === cell)
      .sort((a, b) => distance(a) - distance(b))[0];
    return owner ? [{ ...token(owner.id, cell), side: owner.side }] : [];
  });
}
export function shoot(
  board: Disc[],
  turn: number,
  start: number,
  angle: number,
  power: number,
  sling: boolean,
) {
  const a = (angle * Math.PI) / 180,
    speed = power * (sling ? 0.093 : 0.079);
  let bodies = [
    ...board.map((d) => ({ ...d, vx: 0, vy: 0 })),
    {
      id: turn,
      side: actor(turn),
      x: start,
      y: 340,
      vx: speed * Math.sin(a),
      vy: -speed * Math.cos(a),
    },
  ];
  const frames: Disc[][] = [];
  for (let step = 0; step < 360; step++) {
    for (const d of bodies) {
      d.x += d.vx;
      d.y += d.vy;
      d.vx *= 0.982;
      d.vy *= 0.982;
      if (sling && (d.x < 17 || d.x > 283)) {
        d.x = clamp(d.x, 17, 283);
        d.vx *= -0.88;
      }
    }
    for (const [i, p] of bodies.entries()) {
      for (const q of bodies.slice(i + 1)) {
        const dx = q.x - p.x,
          dy = q.y - p.y,
          r = Math.hypot(dx, dy);
        if (r >= 34 || !r) continue;
        const nx = dx / r,
          ny = dy / r,
          impulse = Math.max(
            0,
            ((p.vx - q.vx) * nx + (p.vy - q.vy) * ny) * 0.94,
          );
        p.vx -= nx * impulse;
        p.vy -= ny * impulse;
        q.vx += nx * impulse;
        q.vy += ny * impulse;
        const gap = (34 - r) / 2;
        p.x -= gap * nx;
        p.y -= gap * ny;
        q.x += gap * nx;
        q.y += gap * ny;
      }
    }
    bodies = bodies.filter(
      (d) =>
        d.x >= 0 &&
        d.x < 300 &&
        d.y >= 0 &&
        (d.y < 300 || (d.id === turn && d.vy < 0)),
    );
    frames.push(bodies.map(({ x, y, id, side }) => ({ x, y, id, side })));
    if (bodies.every((d) => Math.hypot(d.vx, d.vy) < 0.05)) break;
  }
  const settled = frames[frames.length - 1].filter((d) => d.y < 300);
  frames.push(settled);
  return frames;
}
export const pegs = [
  [45, 53, 6],
  [105, 53, 6],
  [195, 53, 6],
  [255, 53, 6],
  [75, 96, 15],
  [225, 96, 15],
  [150, 90, 7],
  [32, 138, 6],
  [112, 138, 6],
  [188, 138, 6],
  [268, 138, 6],
  [150, 173, 14],
];
export function bounce(start: number, angle: number, power: number) {
  let x = start,
    y = 18,
    vx = angle * 0.047,
    vy = power * 0.018;
  const frames: Point[] = [];
  for (let step = 0; step < 600 && y < 206; step++) {
    vy += 0.049;
    x += vx;
    y += vy;
    if (x < 10 || x > 290) {
      x = clamp(x, 10, 290);
      vx *= -0.88;
    }
    if (y < 10) {
      y = 10;
      vy = Math.abs(vy);
    }
    for (const [px, py, size] of pegs) {
      const dx = x - px,
        dy = y - py,
        r = Math.hypot(dx, dy);
      if (r >= size + 10 || !r) continue;
      const nx = dx / r,
        ny = dy / r;
      x = px + nx * (size + 10);
      y = py + ny * (size + 10);
      const impulse =
        Math.min(0, vx * nx + vy * ny) * (size > 10 ? 2.04 : 1.62);
      vx = clamp(vx - impulse * nx, -5, 5);
      vy = clamp(vy - impulse * ny, -5, 5);
      // Slight camber prevents a ball balancing forever on the crown.
      if (Math.abs(vx) < 0.12) vx = 0.23;
    }
    frames.push({ x, y });
  }
  return frames;
}
export function pocket(board: { cell: number }[], x: number) {
  return [0, 1, 2]
    .sort((a, b) => Math.abs(a * 100 + 50 - x) - Math.abs(b * 100 + 50 - x))
    .flatMap((col) => [6 + col, 3 + col, col])
    .find((cell) => !board.some((t) => t.cell === cell));
}
// Pinball frames use board coordinates, with the peg field above y=0.
export function pinShot(
  board: Disc[],
  turn: number,
  start: number,
  angle: number,
  power: number,
) {
  const path = bounce(start, angle, power);
  const last = path[path.length - 1];
  const cell = pocket(control(board), last.x);
  if (cell === undefined) return [board];
  const dest = { x: (cell % 3) * 100 + 50, y: Math.floor(cell / 3) * 100 + 50 };
  const frames = path.map(({ x, y }) => [
    ...board,
    { x, y: ((y - 210) * 100) / 54, id: turn, side: actor(turn) },
  ]);
  for (let i = 1; i <= 48; i++) {
    const t = i / 48;
    frames.push([
      ...board,
      {
        x: last.x + (dest.x - last.x) * Math.min(1, t * 4),
        y: dest.y * t * t,
        id: turn,
        side: actor(turn),
      },
    ]);
  }
  return frames;
}
