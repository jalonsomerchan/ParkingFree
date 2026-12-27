import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import {
  apply,
  decode,
  layout,
  solve,
  score,
  bounds,
  encode,
  type Level,
} from "../src/engine";
import {
  start,
  restore,
  useGame,
  history,
  slide,
  suggest,
  configure,
  current,
} from "../src/store";
const level: Level = [String.fromCharCode(47, 145, 55), 3, 0];
const { cars, pos } = decode(level[0]);
test("orientación fija, límites y colisiones en todo el recorrido", () => {
  expect(encode(cars, pos)).toBe(level[0]);
  expect(bounds(cars[1], 0, layout(cars, pos))).toEqual([0, 0]);
  expect(() => apply(cars, pos, [1, 3])).toThrow();
  expect(() => apply(cars, pos, [0, 4])).toThrow();
  expect(() => apply(cars, pos, [2, -1])).toThrow();
  expect(() => apply(cars, pos, [2, 1.5])).toThrow();
  expect(() => layout(cars, "012")).toThrow();
  const s = apply(cars, pos, [2, 0]);
  expect(s).toBe("000");
  expect(cars[2]).toEqual({ k: 3, l: 2, v: false });
  expect(apply(cars, s, [1, 3])).toBe("030");
});
test("salida explícita solo para el rojo y óptimo BFS", () => {
  expect(() => apply(cars, pos, [0, 6])).toThrow();
  expect(() => apply(cars, "030", [2, 6])).toThrow();
  expect(apply(cars, "030", [0, 4])).toBe("430");
  expect(apply(cars, "030", [0, 6])).toBe("win");
  const path = solve(cars, pos);
  expect(path.length).toBe(3);
  expect(path.reduce((s, m) => apply(cars, s, m), pos)).toBe("win");
  expect(() => solve([cars[0], { v: false, k: 2, l: 2 }], "02")).toThrow();
});
test("estrellas y penalización", () => {
  expect([10, 13, 14].map((n) => score(n, 10, 0))).toEqual([3, 2, 1]);
  expect([1, 2, 3].map((h) => score(10, 10, h))).toEqual([2, 1, 1]);
});
test("pistas, historial, restauración de Dexie y récord", async () => {
  const get = useGame.getState;
  start(8, level);
  suggest();
  expect(get().hint).toEqual([2, 0]);
  slide([2, 0]);
  history(-1);
  expect(current(get().run!)).toBe(pos);
  history(1);
  expect(get().run!.index).toBe(1);
  await configure({ theme: 5 });
  useGame.setState({ saved: undefined, run: undefined });
  await restore();
  expect(get().run!.index).toBe(1);
  expect(get().settings.theme).toBe(5);
  suggest();
  expect(get().hint).toEqual([1, 3]);
  slide([1, 3]);
  suggest();
  suggest();
  expect(get().run!.hints).toBe(3);
  slide([0, 6]);
  await restore();
  expect(get().saved).toBeUndefined();
  expect(get().results[8]).toMatchObject({ stars: 1, moves: 3 });
});
import { control } from "../src/controls";
test("precisión con teclado y mando en un solo movimiento", () => {
  start(9, level);
  for (const key of ["q", "Enter", "ArrowLeft", "ArrowLeft", "Enter"])
    control(key);
  expect(current(useGame.getState().run!)).toBe("000");
  expect(useGame.getState().run!.index).toBe(1);
});
