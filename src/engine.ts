export const tiers = [
  "Principiante",
  "Fácil",
  "Normal",
  "Difícil",
  "Experto",
  "Maestro",
];
export const ranges = [3, 5, 7, 10, 14, 18, 60];
export type Car = { v: boolean; l: number; k: number };
export type Move = [number, number];
export type Level = [string, number, number];
export const axis = (c: Car, p: number) => (c.v ? c.k + 6 * p : c.k * 6 + p);
export function decode(code: string) {
  const cars: Car[] = [];
  let pos = "";
  for (const s of code) {
    const n = s.charCodeAt(0) - 35,
      b = n % 36,
      v = n >= 72;
    cars.push({
      v,
      l: 2 + (Math.floor(n / 36) % 2),
      k: v ? b % 6 : Math.floor(b / 6),
    });
    pos += v ? Math.floor(b / 6) : b % 6;
  }
  return { cars, pos };
}
export function encode(cars: Car[], pos: string) {
  return cars
    .map((c, i) =>
      String.fromCharCode(
        35 + axis(c, +pos[i]) + 36 * (c.l - 2) + 72 * Number(c.v),
      ),
    )
    .join("");
}
export function layout(cars: Car[], pos: string) {
  const grid = new Uint8Array(36);
  if (
    !cars.length ||
    cars[0].v ||
    cars[0].k !== 2 ||
    cars[0].l !== 2 ||
    pos.length !== cars.length
  )
    throw Error("objetivo");
  cars.forEach((c, i) => {
    const p = +pos[i];
    if (!(p >= 0 && p + c.l <= 6 && c.k >= 0 && c.k < 6))
      throw Error("límites");
    for (let j = 0; j < c.l; j++) {
      const b = axis(c, p + j);
      if (grid[b]) throw Error("colisión");
      grid[b] = i + 1;
    }
  });
  return grid;
}
export function bounds(c: Car, p: number, g: Uint8Array) {
  let a = p,
    b = p;
  while (a && !g[axis(c, a - 1)]) a--;
  while (b + c.l < 6 && !g[axis(c, b + c.l)]) b++;
  return [a, b];
}
export const replace = (s: string, i: number, p: number) =>
  s.slice(0, i) + p + s.slice(i + 1);
export function apply(cars: Car[], s: string, [i, p]: Move) {
  const [a, b] = bounds(cars[i], +s[i], layout(cars, s));
  if (!i && p === 6 && b === 4) return "win";
  if (!Number.isInteger(p) || p < a || p > b || p === +s[i])
    throw Error("movimiento ilegal");
  return replace(s, i, p);
}
export function explore(cars: Car[], start: string, full = false) {
  const queue = [start],
    parent = new Map([[start, ""]]),
    goals: string[] = [];
  const g = new Uint8Array(36);
  for (let h = 0; h < queue.length; h++) {
    const s = queue[h];
    g.fill(0);
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i],
        p = axis(c, +s[i]),
        d = c.v ? 6 : 1;
      g[p] = g[p + d] = 1;
      if (c.l === 3) g[p + 2 * d] = 1;
    }
    for (let i = 0; i < cars.length; i++) {
      const p = +s[i],
        [a, b] = bounds(cars[i], p, g);
      if (!i && b === 4) {
        goals.push(s);
        if (!full) return { queue, parent, goals };
      }
      for (let j = a; j <= b; j++)
        if (p !== j) {
          const t = replace(s, i, j);
          if (!parent.has(t)) {
            parent.set(t, s);
            queue.push(t);
          }
        }
    }
  }
  return { queue, parent, goals };
}
export function solve(cars: Car[], start: string) {
  layout(cars, start);
  const { parent, goals } = explore(cars, start);
  let s = goals[0];
  if (!s) throw Error("imposible");
  const moves: Move[] = [[0, 6]];
  while (s !== start) {
    const prev = parent.get(s)!;
    const i = cars.findIndex((_, i) => s[i] !== prev[i]);
    moves.push([i, +s[i]]);
    s = prev;
  }
  return moves.reverse();
}
export function score(n: number, min: number, hints: number) {
  return Math.max(
    1,
    Math.min(
      3 - hints,
      n === min ? 3 : n <= min + Math.ceil(min * 0.3) ? 2 : 1,
    ),
  );
}
