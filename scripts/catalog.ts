import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import {
  decode,
  encode,
  layout,
  bounds,
  replace,
  solve,
  apply,
  ranges,
  tiers,
  type Car,
  type Level,
} from "../src/engine.ts";
let seed = 291245;
const rand = (n: number) =>
  Math.floor(
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n,
  );
const file = (d: number, p: number) => "public/levels/" + d + "-" + p + ".json";
const packs: Level[][] = tiers.map(() => []);
// Secondary ordering inside each optimal distance. An indirect car does
// not intersect the initial exit lane. Repeated moves measure dependencies.
function measure(cars: Car[], s: string, path: ReturnType<typeof solve>) {
  const g = layout(cars, s);
  const direct = new Set(g.slice(14 + Number(s[0]), 18));
  const moved = new Set(path.map((m) => m[0]));
  const indirect = [...moved].filter((i) => i && !direct.has(i + 1)).length;
  return (
    indirect * 1000 + (path.length - moved.size) * 40 + g.filter(Boolean).length
  );
}
function generate() {
  const pool: string[] = [];
  const structures = new Set<string>();
  for (let round = 1; packs.some((a) => a.length < 2000); round++) {
    const cars: Car[] = [{ v: false, l: 2, k: 2 }];
    let pos = String(rand(3));
    if (pool.length > 20 && rand(10)) {
      const base = decode(pool[rand(pool.length)]);
      pos = base.pos;
      cars.splice(0, 1, ...base.cars);
      for (let m = 1 + rand(3); m; m--) {
        const i = 1 + rand(cars.length - 1);
        cars.splice(i, 1);
        pos = pos.slice(0, i) + pos.slice(i + 1);
      }
    }
    const size = round < 3000 ? 9 + rand(6) : 13 + rand(3);
    for (let t = 0; t < 100 && cars.length < size; t++) {
      const v = !!rand(2),
        k = rand(6),
        l = rand(5) ? 2 : 3,
        p = rand(7 - l);
      if ((!v && k === 2) || (v && p <= 2 && p + l > 2 && k >= +pos[0]))
        continue;
      const c = { v, k, l };
      const g = layout(cars, pos);
      if (
        Array.from(
          { length: l },
          (_, i) => g[v ? k + (i + p) * 6 : k * 6 + i + p],
        ).some(Boolean)
      )
        continue;
      cars.push(c);
      pos += p;
    }
    if (!cars.some((c) => c.v && c.k >= 3)) continue;
    const key = cars
      .map((c) => Number(c.v) * 12 + c.k * 2 + c.l)
      .sort()
      .join(",");
    if (structures.has(key)) continue;
    structures.add(key);
    if (round % 2000 === 0)
      console.log(
        round,
        packs.map((a) => a.length),
      );
    // Materialize a bounded reversible component, then start a multi-source
    // BFS from every state that can exit in one slide.
    const queue = [pos],
      ids = new Map([[pos, 0]]),
      edges: number[][] = [],
      goals: number[] = [],
      dist = new Uint16Array(1500);
    for (let h = 0; h < queue.length && queue.length <= 1500; h++) {
      const s = queue[h],
        g = layout(cars, s),
        adj: number[] = [];
      edges.push(adj);
      for (let i = 0; i < cars.length; i++) {
        const [a, b] = bounds(cars[i], +s[i], g);
        if (!i && b === 4) {
          goals.push(h);
          dist[h] = 1;
        }
        for (let j = a; j <= b; j++)
          if (j !== +s[i]) {
            const t = replace(s, i, j);
            let id = ids.get(t);
            if (id === undefined) {
              id = queue.length;
              ids.set(t, id);
              queue.push(t);
            }
            adj.push(id);
          }
      }
    }
    if (queue.length > 1500) continue;
    for (let h = 0; h < goals.length; h++) {
      const id = goals[h];
      for (const j of edges[id])
        if (!dist[j]) {
          dist[j] = dist[id] + 1;
          goals.push(j);
        }
    }
    if (
      dist[goals.at(-1)!] >=
      (pool.length < 100 ? 12 : pool.length < 400 ? 15 : 18)
    )
      pool.push(encode(cars, queue[goals[rand(goals.length)]]));
    const chosen: string[] = [];
    for (let h = goals.length - 1; h >= 0 && chosen.length < 7; h--) {
      const s = queue[goals[h]],
        n = dist[goals[h]],
        d = ranges.findLastIndex((x) => x <= n);
      if (d < 0) break;
      if (packs[d].length === 2000) continue;
      if (chosen.some((t) => cars.filter((_, i) => s[i] !== t[i]).length < 4))
        continue;
      chosen.push(s);
      const complexity = measure(cars, s, solve(cars, s));
      packs[d].push([encode(cars, s), n, complexity]);
      if (packs[d].length % 500 === 0)
        console.log(
          round,
          packs.map((a) => a.length),
        );
    }
  }
  packs.forEach((a, d) => {
    a.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
    for (let p = 0; p < 20; p++)
      writeFileSync(
        file(d, p),
        JSON.stringify(a.slice(p * 100, p * 100 + 100)),
      );
  });
}
if (process.argv.includes("--generate")) generate();
const digest = createHash("sha256");
const seen = new Set(),
  report = [];
for (let d = 0; d < 6; d++) {
  let prev = 0;
  const counts: Record<number, number> = {};
  for (let p = 0; p < 20; p++) {
    const data = readFileSync(file(d, p), "utf8");
    digest.update(data);
    const a: Level[] = JSON.parse(data);
    if (a.length !== 100) throw Error("cantidad");
    for (const [code, n, c] of a) {
      const { cars, pos } = decode(code);
      if (
        encode(cars, pos) !== code ||
        cars.some((c) => c.l !== 2 && c.l !== 3)
      )
        throw Error("codificación");
      // Only the identity preserves both the right edge and row 2 on a 6x6 board.
      const key = code[0] + code.slice(1).split("").sort().join("");
      if (
        seen.has(key) ||
        n < ranges[d] ||
        n >= ranges[d + 1] ||
        n * 1e5 + c < prev
      )
        throw Error("catálogo");
      seen.add(key);
      prev = n * 1e5 + c;
      const path = solve(cars, pos);
      if (
        measure(cars, pos, path) !== c ||
        path.length !== n ||
        path.reduce((s, m) => apply(cars, s, m), pos) !== "win"
      )
        throw Error("solución");
      counts[n] = (counts[n] || 0) + 1;
    }
  }
  report.push({
    tier: tiers[d],
    levels: Object.values(counts).reduce((a, b) => a + b, 0),
    counts,
  });
}
const result = {
  seed: 291245,
  sha256: digest.digest("hex"),
  packs: 120,
  uniqueLegalSolvedBFS: seen.size,
  report,
};
console.log(result);
writeFileSync("verification.json", JSON.stringify(result, null, 2));
