import { track, completion } from "./analytics";
import Dexie, { type Table } from "dexie";
import { create } from "zustand";
import { apply, decode, score, solve, type Move, type Level } from "./engine";
export type Run = {
  id: number;
  code: string;
  min: number;
  steps: string[];
  index: number;
  hints: number;
  seconds: number;
  free: boolean;
};
type Result = { id: number; stars: number; moves: number; time: number };
const settings = { sound: true, vibrate: true, animate: true, theme: 0 };
const db = new Dexie("ParkingFree") as Dexie & {
  records: Table<Result, number>;
  data: Table<Run | typeof settings, string>;
};
db.version(1).stores({ records: "id", data: "" });
type State = {
  run?: Run;
  saved?: Run;
  results: Record<number, Result>;
  settings: typeof settings;
  hint?: Move;
  aim?: Move;
  selected?: number;
};
export const useGame = create<State>(() => ({ settings, results: {} }));
const get = useGame.getState,
  set = useGame.setState;
function journal(run: Run) {
  const text = JSON.stringify(run);
  try {
    localStorage.setItem("pending-run", text);
  } catch {
    /* Dexie remains available */
  }
  return () => {
    try {
      if (localStorage.getItem("pending-run") === text)
        localStorage.removeItem("pending-run");
    } catch {
      /* restricted storage */
    }
  };
}
let writing: Promise<unknown> = Promise.resolve();
export async function restore() {
  await writing;
  const results = Object.fromEntries(
    (await db.records.toArray()).map((r) => [r.id, r]),
  );
  const saved = (await db.data.get("active")) as Run | undefined;
  set({
    results,
    saved,
    run: saved,
    settings: ((await db.data.get("settings")) as typeof settings) || settings,
  });
  let pending: string | null = null;
  try {
    pending = localStorage.getItem("pending-run");
  } catch {
    /* restricted storage */
  }
  if (pending) save(JSON.parse(pending));
}
export function configure(change: Partial<typeof settings>) {
  const settings = { ...get().settings, ...change };
  set({ settings });
  return db.data.put(settings, "settings");
}
export const current = (r: Run) => r.steps[r.index];
export const won = (r: Run) => current(r) === "win";
export function start(id: number, [code, min]: Level, free = false) {
  const run = {
    id,
    code,
    min,
    steps: [decode(code).pos],
    index: 0,
    hints: 0,
    seconds: 0,
    free,
  };
  if (id >= 0) track("game_start", { level: id + 1 });
  else track("mode_training");
  set({ aim: undefined, selected: undefined, hint: undefined });
  save(run);
}
function save(run: Run) {
  if (run.id < 0) {
    set({ run });
    return;
  }
  const clear = journal(run);
  if (!won(run)) {
    set({ run, saved: run });
    writing = db.data.put(run, "active").then(clear);
    return;
  }
  const { id, index, seconds, hints, min } = run,
    old = get().results[id];
  const result = {
    id,
    stars: Math.max(old?.stars || 0, score(index, min, hints)),
    moves: Math.min(old?.moves ?? Infinity, index),
    time: Math.min(old?.time ?? Infinity, seconds),
  };
  set({ run, saved: undefined, results: { ...get().results, [id]: result } });
  writing = db
    .transaction("rw", db.records, db.data, async () => {
      await db.records.put(result);
      await db.data.delete("active");
    })
    .then(clear);
}
export function tick() {
  const r = get().run;
  if (r && !won(r)) save({ ...r, seconds: r.seconds + 1 });
}
export function select(i: number) {
  set({ aim: undefined, selected: i });
}
export function slide(m: Move) {
  const r = get().run!;
  if (won(r)) return;
  const { cars } = decode(r.code),
    s = current(r);
  if (r.id < 0 && String(m) !== String(solve(cars, s)[0])) return;
  const t = apply(cars, s, m);
  set({ aim: undefined, hint: undefined, selected: undefined });
  save({
    ...r,
    index: r.index + 1,
    steps: [...r.steps.slice(0, r.index + 1), t],
  });
  if (t === "win") {
    if (r.id >= 0) completion({ level: r.id + 1, duration_ms: r.seconds * 1000 });
    else track("tutorial_completed");
  }
  feedback(t === "win" ? 880 : 320);
}
export function history(delta: number) {
  const r = get().run!,
    index = r.index + delta;
  if (index < 0 || index >= r.steps.length) return;
  set({ aim: undefined, selected: undefined, hint: undefined });
  save({ ...r, index });
  if (r.id >= 0 && delta < 0) track("undo_used", { level: r.id + 1 });
  feedback(245);
}
export function suggest() {
  const r = get().run!;
  if (r.hints >= 3 || won(r) || get().hint) return;
  const hint = solve(decode(r.code).cars, current(r))[0];
  set({ aim: undefined, hint, selected: hint[0] });
  save({ ...r, hints: r.hints + 1 });
  if (r.id >= 0) track("hint_used", { level: r.id + 1 });
  feedback(610);
}
let audio: AudioContext | undefined;
export function unlock() {
  if (get().settings.sound && window.AudioContext) {
    audio ??= new AudioContext();
    void audio.resume();
  }
}
function feedback(f: number) {
  const { sound, vibrate } = get().settings;
  if (vibrate) navigator.vibrate?.(16);
  if (!sound || !audio) return;
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(
    f === 880 ? 1320 : f * 0.6,
    t + 0.09,
  );
  gain.gain.value = 0.065;
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(gain).connect(audio.destination);
  o.start();
  o.stop(t + 0.23);
}
