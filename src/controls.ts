import { bounds, decode, layout } from "./engine";
import {
  current,
  history,
  select,
  slide,
  suggest,
  useGame,
  won,
} from "./store";
export function control(key: string) {
  const { run, selected, hint, aim } = useGame.getState();
  if (!run || won(run)) return;
  const s = current(run),
    { cars } = decode(run.code);
  const i = selected ?? 0,
    c = cars[i],
    p = +s[i];
  if (key === "z") return history(-1);
  if (key === "y") return history(1);
  if (key === "h" && run.id >= 0) return suggest();
  if (key === "Enter") {
    if (hint) return slide(hint);
    if (aim && aim[1] !== p) return slide(aim);
    return useGame.setState({ selected: i, aim: aim ? undefined : [i, p] });
  }
  if (key === "Tab" || key === "q" || key === "e")
    return select((i + (key === "q" ? -1 : 1) + cars.length) % cars.length);
  const dir = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(key);
  if (dir < 0) return;
  const sign = dir % 2 ? 1 : -1;
  if (c.v !== dir > 1) return select((i + sign + cars.length) % cars.length);
  const [a, b] = bounds(c, p, layout(cars, s));
  if (aim) {
    const dest = aim[1] === 6 ? 4 : aim[1] + sign;
    if (!i && dest === 5 && b === 4) useGame.setState({ aim: [i, 6] });
    else if (dest >= a && dest <= b) useGame.setState({ aim: [i, dest] });
    return;
  }
  const value =
    hint?.[0] === i && Math.sign(hint[1] - p) === sign
      ? hint[1]
      : !i && sign > 0 && b === 4
        ? 6
        : p + sign;
  if ((value === 6 && !i) || (value >= a && value <= b)) {
    slide([i, value]);
    select(i);
  }
}
// Keep a held button latched when navigation remounts the listener.
let last = "";
export function gamepad(handle: (key: string) => void) {
  let frame = 0;
  function poll() {
    const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
    if (pad) {
      const keys = [
        "Enter",
        "Escape",
        "z",
        "h",
        "q",
        "e",
        "",
        "",
        "",
        "Escape",
        "",
        "",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
      ];
      const [x, y] = pad.axes;
      const key =
        keys[pad.buttons.findIndex((b) => b.pressed)] ||
        (Math.abs(x) > 0.6
          ? x > 0
            ? "ArrowRight"
            : "ArrowLeft"
          : Math.abs(y) > 0.6
            ? y > 0
              ? "ArrowDown"
              : "ArrowUp"
            : "");
      if (key && key !== last) handle(key);
      last = key;
    } else last = "";
    frame = requestAnimationFrame(poll);
  }
  poll();
  return () => cancelAnimationFrame(frame);
}
