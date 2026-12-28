import { track } from "./analytics";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import {
  Settings,
  ChartNoAxesColumn,
  Play,
  Shuffle,
  Grid2x2,
  ChevronRight,
  ChevronLeft,
  CircleHelp,
  Star,
  Pause,
  Undo2,
  Redo2,
  RotateCcw,
  Lightbulb,
  X,
  Check,
  Palette,
  Timer,
  Trophy,
  House,
  Volume2,
  Vibrate,
  Sparkles,
} from "lucide-react";
import { Board } from "./Board";
import { themes } from "./themes";
import { decode, tiers, score, solve, type Level } from "./engine";
import {
  useGame,
  restore,
  start,
  current,
  won,
  configure,
  select,
  slide,
  suggest,
  history,
  tick,
  unlock,
} from "./store";
import { control, gamepad } from "./controls";
import "./App.css";
const demo = decode(
  String.fromCharCode(47, 35, 38, 148, 151, 125, 57, 60, 136, 67),
);
const tutorial: Level = [String.fromCharCode(47, 145, 55), 3, 0];
const time = (s: number) =>
  Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const number = (n: number) => String(n).replace(/(\d)(?=(\d{3})+$)/g, "$1.");
const Stars = ({ n }: { n: number }) => (
  <span className="stars">
    {[1, 2, 3].map((x) => (
      <Star
        key={x}
        fill="currentColor"
        style={{ color: x <= n ? "#ffcd49" : "#46546a" }}
      />
    ))}
  </span>
);
const pending = (d: number) =>
  Array.from({ length: 2000 }, (_, i) => d * 2000 + i).filter(
    (i) => !useGame.getState().results[i],
  );
export default function App() {
  const { settings, run: r, results, saved, hint, selected, aim } = useGame();
  const [page, go] = useState("loading"),
    [panel, show] = useState(""),
    [d, tier] = useState(0),
    [block, setBlock] = useState(0);
  const game = page === "game",
    win = !!r && won(r),
    training = r?.id === -1;
  const list = Object.values(results),
    stars = list.reduce((s, x) => s + x.stars, 0);
  const home = () => {
    show("");
    go("home");
  };
  useEffect(() => {
    restore()
      .then(() => go("home"))
      .catch(() => go("error"));
  }, []);
  useEffect(() => {
    if (page !== "home" || !("serviceWorker" in navigator)) return;
    let active = true;
    const update = () => {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (active && reg?.waiting) {
          navigator.serviceWorker.addEventListener(
            "controllerchange",
            () => location.reload(),
            { once: true },
          );
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }
      });
    };
    update();
    const id = setInterval(update, 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [page]);
  useEffect(() => {
    if (!game || panel) return;
    if (win) {
      const id = setTimeout(
        () => {
          if (settings.animate)
            confetti({ particleCount: 95, spread: 95, origin: { y: 0.63 } });
          show("win");
        },
        settings.animate ? 600 : 20,
      );
      return () => clearTimeout(id);
    }
    const timer = setInterval(tick, 1000);
    const pause = () => {
      if (document.hidden) show("pause");
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [game, panel, win, settings.animate]);
  useEffect(() => {
    function handle(key: string, pad = false) {
      if (game && !panel && !win) {
        if (key === "Escape") {
          useGame.setState({ aim: undefined });
          show("pause");
        } else if (training && key === "Enter") {
          const run = useGame.getState().run!;
          slide(solve(decode(run.code).cars, current(run))[0]);
        } else control(key);
      } else if (key === "Escape") {
        if (panel === "win") home();
        else if (panel) show("");
        else if (page !== "loading") home();
      } else if (pad) {
        const btns = Array.from(
          document.querySelectorAll<HTMLButtonElement>(
            (panel ? ".modal" : "main") + " button:not(:disabled)",
          ),
        );
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        if (key === "Enter")
          (i >= 0
            ? btns[i]
            : (btns.find((b) => b.classList.contains("primary")) ?? btns[0])
          )?.click();
        else
          btns[
            (i + (/Left|Up|q/.test(key) ? -1 : 1) + btns.length) % btns.length
          ]?.focus();
      }
    }
    const listen = (e: KeyboardEvent) => {
      if (
        game &&
        !panel &&
        [
          "Tab",
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Enter",
          "q",
          "e",
          "h",
          "z",
          "y",
        ].includes(e.key)
      )
        e.preventDefault();
      handle(e.key);
    };
    window.addEventListener("keydown", listen);
    const stop = gamepad((k) => handle(k, true));
    return () => {
      stop();
      window.removeEventListener("keydown", listen);
    };
  }, [page, panel, win, training, game]);
  async function play(id: number, free = false) {
    show("");
    go("loading");
    try {
      const pack: Level[] = await (
        await fetch(
          "/levels/" +
            Math.floor(id / 2000) +
            "-" +
            Math.floor((id % 2000) / 100) +
            ".json",
        )
      ).json();
      start(id, pack[id % 100], free);
      go("game");
    } catch {
      go("error");
    }
  }
  function random(t: number) {
    const ids = pending(t);
    if (ids.length)
      void play(ids[Math.floor(Math.random() * ids.length)], true);
    else {
      show("");
      go("free");
    }
  }
  function resume() {
    if (saved) {
      useGame.setState({
        run: saved,
        aim: undefined,
        hint: undefined,
        selected: undefined,
      });
      go("game");
    } else
      void play(
        Array.from({ length: 12000 }, (_, i) => i).find((i) => !results[i]) ??
          0,
      );
  }
  function reset() {
    if (r) {
      if (r.id >= 0) track("restart", { level: r.id + 1 });
      start(r.id, [r.code, r.min, 0], r.free);
      show("");
    }
  }
  const difficulty = r ? Math.floor(r.id / 2000) : 0;
  const pos = r ? r.steps[win ? r.index - 1 : r.index] : "";
  const cars = r ? decode(r.code).cars : [];
  const tip = training && !win ? solve(cars, pos)[0] : hint;
  const best = r && results[r.id];
  const bar = (
    <header>
      <button className="brand" onClick={home}>
        <img src="/icon.svg" />
        Parking<span>Free</span>
      </button>
      <div className="utilities">
        <button title="Estadísticas" onClick={() => show("stats")}>
          <ChartNoAxesColumn />
        </button>
        <button title="Temáticas" onClick={() => show("themes")}>
          <Palette />
        </button>
        <button title="Ajustes" onClick={() => show("settings")}>
          <Settings />
        </button>
      </div>
    </header>
  );
  return (
    <main
      className={settings.animate ? "" : "still"}
      onPointerDown={unlock}
      onKeyDown={unlock}
    >
      {!game && bar}
      {page === "home" && (
        <section className="hero">
          <div className="intro">
            <div className="eyebrow">
              <i /> 12.000 PUZLES
            </div>
            <h1>
              Parking<span>Free</span>
            </h1>
            <p>Despeja el camino y saca el coche rojo.</p>
          </div>
          <div className="scene" onClick={resume}>
            <Board {...demo} theme={settings.theme} />
          </div>
          <div className="actions">
            <button className="primary big" onClick={resume}>
              <Play fill="currentColor" />
              {saved ? "Continuar" : "Jugar"}
              <ChevronRight />
            </button>
            <div className="pair">
              <button onClick={() => go("tiers")}>
                <Grid2x2 />
                Niveles
              </button>
              <button onClick={() => go("free")}>
                <Shuffle />
                Juego libre
              </button>
            </div>
            <button
              className="link"
              onClick={() => {
                start(-1, tutorial);
                go("game");
              }}
            >
              <CircleHelp />
              Cómo jugar
            </button>
          </div>
        </section>
      )}
      {page === "loading" && <p>Cargando…</p>}
      {page === "error" && (
        <button onClick={() => location.reload()}>
          No se pudo cargar. Reintentar
        </button>
      )}
      {["tiers", "free", "levels"].includes(page) && (
        <section className="picker">
          <div className="row">
            <button
              title="Volver"
              onClick={() => go(page === "levels" ? "tiers" : "home")}
            >
              <ChevronLeft />
            </button>
            <h2>
              {page === "levels"
                ? tiers[d]
                : page === "free"
                  ? "Juego libre"
                  : "Niveles"}
            </h2>
            <strong>★ {number(stars)}</strong>
          </div>
          {page !== "levels" ? (
            <>
              <p>
                {page === "free"
                  ? "Juega un nivel pendiente al azar."
                  : "Elige la dificultad para ver tus niveles."}
              </p>
              {tiers.map((t, i) => {
                const done = 2000 - pending(i).length;
                return (
                  <button
                    className="tier"
                    key={t}
                    disabled={page === "free" && done === 2000}
                    onClick={() => {
                      if (page === "free") random(i);
                      else {
                        tier(i);
                        setBlock(
                          Math.floor(((pending(i)[0] ?? 0) % 2000) / 25),
                        );
                        go("levels");
                      }
                    }}
                  >
                    <span className={"rank r" + i}>{i + 1}</span>
                    {t}
                    <small>{done} / 2.000</small>
                    <ChevronRight />
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <div className="row pages">
                <button disabled={!block} onClick={() => setBlock(block - 1)}>
                  <ChevronLeft />
                </button>
                <select
                  aria-label="Grupo de niveles"
                  value={block}
                  onChange={(e) => setBlock(+e.target.value)}
                >
                  {Array.from({ length: 80 }, (_, i) => (
                    <option value={i} key={i}>
                      {i * 25 + 1} – {i * 25 + 25}
                    </option>
                  ))}
                </select>
                <button
                  disabled={block === 79}
                  onClick={() => setBlock(block + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
              <div className="levels">
                {Array.from({ length: 25 }, (_, i) => {
                  const id = d * 2000 + block * 25 + i,
                    res = results[id];
                  return (
                    <button
                      key={id}
                      onClick={() => play(id)}
                      title={
                        res
                          ? res.moves + " mov. · " + time(res.time)
                          : "Pendiente"
                      }
                    >
                      {(id % 2000) + 1}
                      <Stars n={res?.stars || 0} />
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}
      {game && r && (
        <section className="game">
          <div className="hud">
            <div>
              <small>{training ? "Tutorial" : tiers[difficulty]}</small>
              {training
                ? "Paso " + Math.min(3, r.index + 1)
                : "Nivel " + ((r.id % 2000) + 1)}
            </div>
            <div>
              <small>Movimientos</small>
              {r.index} <em>/ {r.min}</em>
            </div>
            <div>
              <small>Récord</small>
              {best?.moves ?? "–"}
            </div>
            <button
              title="Pausa"
              disabled={win}
              onClick={() => {
                useGame.setState({ aim: undefined });
                show("pause");
              }}
            >
              <Pause fill="currentColor" />
            </button>
          </div>
          <div className="table">
            <Board
              key={r.code + String(!!panel)}
              cars={cars}
              pos={
                aim && !win && aim[1] !== 6
                  ? pos.slice(0, aim[0]) + aim[1] + pos.slice(aim[0] + 1)
                  : pos
              }
              theme={settings.theme}
              selected={selected}
              hint={tip}
              move={panel || aim ? undefined : slide}
              select={select}
              won={win}
              animate={settings.animate}
            />
          </div>
          <div className="foot">
            <div className="note">
              {training ? (
                [
                  "Desliza el taxi dos casillas a la izquierda",
                  "Baja el vehículo largo tres casillas",
                  "Arrastra el rojo fuera por la derecha",
                ][r.index]
              ) : aim ? (
                aim[1] === 6 ? (
                  "Salir · A / Intro"
                ) : (
                  "A / Intro para confirmar"
                )
              ) : tip ? (
                tip[1] === 6 ? (
                  "Desliza el rojo fuera del tablero"
                ) : (
                  "Sigue la flecha · " +
                  Math.abs(tip[1] - Number(pos[tip[0]])) +
                  " casilla(s)"
                )
              ) : (
                <>
                  <Timer />
                  {time(r.seconds)} <span>·</span>{" "}
                  {best
                    ? "Mejor " + time(best.time)
                    : "Objetivo " + r.min + " mov."}
                </>
              )}
            </div>
            <div className="tools">
              <button disabled={!r.index || win} onClick={() => history(-1)}>
                <Undo2 />
                Deshacer
              </button>
              <button
                disabled={win || r.index + 1 >= r.steps.length}
                onClick={() => history(1)}
              >
                <Redo2 />
                Rehacer
              </button>
              <button disabled={win} onClick={reset}>
                <RotateCcw />
                Reiniciar
              </button>
              <button
                disabled={training || win || r.hints >= 3 || !!hint}
                onClick={suggest}
              >
                <Lightbulb />
                Pista · {3 - r.hints}
              </button>
            </div>
          </div>
        </section>
      )}
      {panel && (
        <div className="overlay">
          <motion.div
            className="modal"
            role="dialog"
            aria-modal="true"
            initial={{ scale: settings.animate ? 0.92 : 1 }}
            animate={{ scale: 1 }}
          >
            {panel !== "win" && (
              <button
                className="close"
                title="Cerrar"
                onClick={() => show(game && panel !== "pause" ? "pause" : "")}
              >
                <X />
              </button>
            )}
            {panel === "stats" && (
              <>
                <h2>Estadísticas</h2>
                <p>
                  Niveles completados <b>{number(list.length)} / 12.000</b>
                </p>
                <p>
                  Estrellas <b>{number(stars)} / 36.000</b>
                </p>
                <p>
                  Mejor tiempo{" "}
                  <b>
                    {list.length
                      ? time(Math.min(...list.map((x) => x.time)))
                      : "–"}
                  </b>
                </p>
                <p>
                  Récord de movimientos{" "}
                  <b>
                    {list.length ? Math.min(...list.map((x) => x.moves)) : "–"}
                  </b>
                </p>
              </>
            )}
            {panel === "settings" && (
              <>
                <h2>Ajustes</h2>
                {(["sound", "vibrate", "animate"] as const).map((key, i) => (
                  <button
                    key={key}
                    aria-pressed={settings[key]}
                    onClick={() => configure({ [key]: !settings[key] })}
                  >
                    {
                      [
                        <Volume2 key="s" />,
                        <Vibrate key="v" />,
                        <Sparkles key="a" />,
                      ][i]
                    }
                    {["Sonidos", "Vibración", "Animaciones"][i]}
                    <span className="switch" />
                  </button>
                ))}
                <p>
                  Usa Q y E para seleccionar y las flechas para mover. En mando,
                  usa LB y RB y la cruceta. Para mover varias casillas, pulsa
                  Intro o A antes y después del desplazamiento.
                </p>
              </>
            )}
            {panel === "settings" && <p style={{fontSize: "0.8rem", lineHeight: 1.4}}>Analítica de juego: contamos aperturas, acciones y resultados agregados, además del tipo de dispositivo y navegador. No guardamos tu IP, User-Agent completo ni identificadores en la analítica, ni usamos cookies de medición. Respetamos DNT y GPC del navegador.</p>}
{panel === "themes" && (
              <>
                <h2>Temáticas</h2>
                {themes.map(([name, color, edge, mark], i) => (
                  <button key={name} onClick={() => configure({ theme: i })}>
                    <i
                      style={{
                        background: color,
                        borderColor: edge,
                        color: mark,
                      }}
                    >
                      P
                    </i>
                    {name}
                    {settings.theme === i && <Check />}
                  </button>
                ))}
              </>
            )}
            {panel === "pause" && (
              <>
                <h2>Pausa</h2>
                <button className="primary" onClick={() => show("")}>
                  <Play />
                  Continuar
                </button>
                <button onClick={() => show("themes")}>
                  <Palette />
                  Temáticas
                </button>
                <button onClick={() => show("settings")}>
                  <Settings />
                  Ajustes
                </button>
                <button onClick={home}>
                  <House />
                  Menú principal
                </button>
                <p>
                  Cada pista reduce en una estrella la puntuación máxima, hasta
                  un mínimo de una.
                </p>
              </>
            )}
            {panel === "win" && r && (
              <div className="victory">
                <Trophy />
                <h2>{training ? "¡Ya sabes jugar!" : "¡Nivel superado!"}</h2>
                <Stars n={score(r.index, r.min, r.hints)} />
                <p>
                  {r.index} movimientos · {time(r.seconds)} · {r.hints} pistas
                </p>
                <button
                  className="primary"
                  onClick={() =>
                    training
                      ? resumeFromTutorial()
                      : r.free
                        ? random(difficulty)
                        : play((r.id + 1) % 12000)
                  }
                >
                  {training
                    ? "Jugar"
                    : r.free
                      ? "Otro al azar"
                      : "Siguiente nivel"}
                  <ChevronRight />
                </button>
                <button onClick={reset}>
                  <RotateCcw />
                  Repetir
                </button>
                <button onClick={home}>
                  <House />
                  Menú principal
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </main>
  );
  function resumeFromTutorial() {
    show("");
    resume();
  }
}
