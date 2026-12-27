import { useRef, useState } from "react";
import { motion } from "motion/react";
import { bounds, layout, type Car, type Move } from "./engine";
import { themes } from "./themes";
// Painted stencils are decorative and never change the playing area.
const stencil = [
  "M-16 20V-20H3A12 12 0 0 1 3 4H-16",
  "M-18 17L-15 -9H15L18 17ZM-8 -4V-13A8 8 0 1 1 8 -13V-4",
  "M0 -21V19M-20 6L0 -6L20 6M-7 21L0 15L7 21",
  "M-20 5L0 -15L20 5M-20 20L0 0L20 20",
  "M-21 -10Q-14 -18 -7 -10T7 -10T21 -10M-21 4Q-14 -4 -7 4T7 4T21 4M-21 18Q-14 10 -7 18T7 18T21 18",
  "M3 -22L-15 3H0L-3 22L15 -3H0Z",
  "M0 -22V22M-19 -11L19 11M-19 11L19 -11M-6 -18L0 -12L6 -18M-6 18L0 12L6 18",
  "M-19 -19V21M-16 -17H16V7H-16M-14 -5H14M-5 -15V5M5 -15V5",
];
const models = [
  ["deportivo", "#ff333c"],
  ["familiar", "#29cdd2"],
  ["taxi", "#ffbc17"],
  ["utilitario", "#a583fa"],
  ["todoterreno", "#e3edf6"],
  ["compacto", "#2f94ff"],
  ["familiar", "#ff853f"],
  ["utilitario", "#7bd764"],
  ["todoterreno", "#788aad"],
  ["taxi", "#ffcb27"],
];
const long = [
  ["camión", "#3393fa"],
  ["autobús", "#ffab27"],
  ["furgoneta", "#ebeff5"],
  ["autobús", "#24c89f"],
];
function Vehicle({
  i,
  len,
  active,
}: {
  i: number;
  len: number;
  active: boolean;
}) {
  const [type, color] =
    len === 300 ? long[i % 4] : models[i ? 1 + ((i - 1) % 9) : 0];
  const truck = type === "camión",
    bus = type === "autobús",
    suv = type === "todoterreno",
    small = type === "utilitario";
  const r = small ? 31 : truck || bus || suv ? 12 : 22;
  const front = len - (len === 300 ? 22 : 47);
  return (
    <g transform="translate(6 10)">
      {[27, len - 60].map((x) =>
        [-4, 74].map((y) => (
          <g key={x + y} transform={`translate(${x} ${y})`}>
            <rect width="25" height="10" rx="4" fill="#101620" />
            <path
              className={active ? "roll" : ""}
              d="M3 5H23"
              stroke="#525865"
              strokeWidth="4"
              strokeDasharray="3 4"
            />
          </g>
        )),
      )}
      <rect y="4" width={len - 12} height="80" rx={r} fill="#101622" />
      <rect width={len - 12} height="80" rx={r} fill={color} />
      <rect width={len - 12} height="80" rx={r} fill="url(#paint)" />
      <rect
        x="4"
        y="4"
        width={len - 20}
        height="71"
        rx={r - 3}
        stroke="#fff"
        strokeOpacity=".33"
        strokeWidth="2"
        fill="none"
      />
      {i === 0 && <path d="M5 33H187M5 47H187" stroke="#fff" strokeWidth="8" />}
      {[0, 1].map((n) => (
        <g key={n} transform={n ? "translate(0 80) scale(1 -1)" : ""}>
          <path
            d={`M${len - 30} 7q13 2 13 16l-9 -3Z`}
            fill="#fffde2"
            stroke="#fff"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect
            x="3"
            y="14"
            width="7"
            height="16"
            rx="3"
            fill={active ? "white" : "#e51b32"}
            stroke="#ff8b79"
            strokeWidth="2"
          />
          <rect
            x={front - 27}
            y="-5"
            width="8"
            height="12"
            rx="3"
            fill={color}
            stroke="#18283c"
            strokeWidth="2"
          />
          <path d={`M35 9H${front - 18}l-14 10H52Z`} fill="#182739" />
        </g>
      ))}
      <path
        d={`M${front - 31} 19l21 -9q14 30 0 60l-21 -9q6 -21 0 -42Z`}
        fill="url(#glass)"
        stroke="#192634"
        strokeWidth="3"
      />
      {len === 200 && (
        <path
          d="M29 12L49 20V60L29 68Q17 40 29 12"
          fill="url(#glass)"
          stroke="#1c2a39"
          strokeWidth="3"
        />
      )}
      <rect
        x={len === 300 ? 17 : 47}
        y="17"
        width={front - (len === 300 ? 48 : 78)}
        height="46"
        rx="10"
        fill={color}
        stroke="#0002"
        strokeWidth="3"
      />
      {type === "taxi" ? (
        <g>
          <rect x="59" y="29" width="45" height="22" rx="5" fill="#162435" />
          <text
            x="81"
            y="45"
            fontSize="14"
            textAnchor="middle"
            fill="#ffda40"
            fontWeight="1000"
          >
            TAXI
          </text>
        </g>
      ) : suv || type === "familiar" ? (
        <path d="M55 22H101M55 58H101" stroke="#25354b" strokeWidth="4" />
      ) : bus ? (
        [38, 106, 174].map((x) => (
          <rect
            key={x}
            x={x}
            y="22"
            width="45"
            height="36"
            rx="6"
            fill="url(#glass)"
          />
        ))
      ) : truck ? (
        <g>
          <rect
            x="-1"
            y="-2"
            width="212"
            height="84"
            rx="9"
            fill={color}
            stroke="#182737"
            strokeWidth="4"
          />
          {Array.from({ length: 14 }, (_, j) => (
            <path
              key={j}
              d={`M${13 + 14 * j} 8v64`}
              stroke="#fff5"
              strokeWidth="5"
            />
          ))}
        </g>
      ) : (
        <rect x="50" y="19" width="55" height="41" rx="9" fill="url(#paint)" />
      )}
      {i === 0 && (
        <path
          d="M9 10V70"
          stroke="#26293b"
          strokeWidth="7"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
type Props = {
  cars: Car[];
  pos: string;
  theme: number;
  selected?: number;
  hint?: Move;
  select?: (i: number) => void;
  move?: (m: Move) => void;
  won?: boolean;
  animate?: boolean;
};
export function Board({
  cars,
  pos,
  theme,
  selected,
  hint,
  select,
  move,
  won,
  animate = true,
}: Props) {
  const [, road, edge, mark] = themes[theme];
  const drag = useRef<{ i: number; start: number; unit: number; id: number }>(
    null,
  );
  const [offset, setOffset] = useState<Move>();
  const g = layout(cars, pos);
  const focus = hint?.[0] ?? selected;
  function pointer(e: React.PointerEvent, end = false) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const { i, start, unit } = d,
      c = cars[i],
      p = +pos[i],
      [a, b] = bounds(c, p, g);
    const x = Math.max(
      a,
      Math.min(
        !i && b === 4 ? 6 : b,
        p + ((c.v ? e.clientY : e.clientX) - start) / unit,
      ),
    );
    if (!end) {
      setOffset([i, x]);
      return;
    }
    drag.current = null;
    setOffset(undefined);
    const dest = x > 4.24 && !i ? 6 : Math.round(x);
    if (dest !== p) move?.([i, dest]);
  }
  return (
    <svg
      className="board"
      viewBox="-28 -28 674 656"
      onPointerMove={(e) => pointer(e)}
      onPointerUp={(e) => pointer(e, true)}
      onPointerCancel={() => {
        drag.current = null;
        setOffset(undefined);
      }}
      aria-label="Aparcamiento 6 por 6"
    >
      <defs>
        <linearGradient id="glass" x2="1" y2="1">
          <stop stopColor="#0d1b2b" />
          <stop offset=".45" stopColor="#476787" />
          <stop offset=".47" stopColor="#293c53" />
          <stop offset="1" stopColor="#0b1621" />
        </linearGradient>
        <linearGradient id="paint" x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".55" />
          <stop offset=".2" stopColor="white" stopOpacity=".07" />
          <stop offset=".67" stopOpacity="0" />
          <stop offset="1" stopOpacity=".4" />
        </linearGradient>
        <pattern
          id="grid"
          width="100"
          height="100"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 100V0H100"
            fill="none"
            stroke="#fff"
            strokeOpacity=".4"
            strokeWidth="4"
            strokeDasharray="12 8"
          />
          <path
            d="M8 16V8H16M84 8H92V16M8 84V92H16M84 92H92V84"
            stroke="#fff5"
            strokeWidth="2"
            fill="none"
          />
        </pattern>
        <pattern
          id="stripe"
          width="32"
          height="32"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <rect width="32" height="32" fill="#202833" />
          <rect width="16" height="32" fill={mark} />
        </pattern>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            baseFrequency=".7"
            numOctaves="2"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <rect x="-22" y="-16" width="644" height="644" rx="35" fill="#111925" />
      <rect
        x="-22"
        y="-22"
        width="644"
        height="644"
        rx="35"
        fill={edge}
        stroke="#ffffff55"
        strokeWidth="3"
      />
      <rect
        x="-6"
        y="-6"
        width="612"
        height="612"
        rx="17"
        fill={road}
        stroke="#131d29"
        strokeWidth="7"
      />
      <rect width="600" height="600" filter="url(#grain)" opacity=".14" />
      <rect width="600" height="600" fill="url(#grid)" />
      {[0, 5, 30, 35].map((j) => (
        <path
          key={j}
          d={stencil[theme]}
          transform={`translate(${50 + (j % 6) * 100} ${50 + Math.floor(j / 6) * 100})`}
          stroke={mark}
          opacity=".32"
          strokeWidth="5"
          fill="none"
          strokeLinejoin="round"
        />
      ))}
      <path
        d="M512 250H581M557 226L581 250L557 274"
        fill="none"
        stroke="#fff4"
        strokeWidth="9"
        strokeLinejoin="round"
      />

      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a} 300 300)`}>
          <rect
            x="45"
            y="-21"
            width="110"
            height="14"
            fill="url(#stripe)"
            rx="3"
          />
          <rect
            x="445"
            y="-21"
            width="110"
            height="14"
            fill="url(#stripe)"
            rx="3"
          />
          <path
            d="M187 -14H413"
            stroke="#0004"
            strokeWidth="12"
            strokeDasharray="3 38"
          />
          <circle r="5" fill="#273447" cx="-1" cy="-1" />
        </g>
      ))}
      <path d="M600 201H645V299H600" fill={road} />
      <path
        d="M600 200H637M600 300H637"
        stroke="#bcff43"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        className="exit"
        d="M601 228l16 22-16 22M624 228l16 22-16 22"
        fill="none"
        stroke="#c1ff46"
        strokeWidth="8"
        strokeLinejoin="round"
      />
      {cars.map((c, i) => {
        const p = +pos[i],
          active = offset?.[0] === i,
          q = won && !i ? 7 : active ? offset[1] : p;
        const [a, b] = bounds(c, p, g),
          len = c.l * 100;
        return (
          <g
            key={i}
            transform={
              c.v
                ? `translate(${100 * c.k + 100} 0) rotate(90)`
                : `translate(0 ${100 * c.k})`
            }
          >
            {focus === i && !won && (
              <rect
                x={a * 100}
                y="2"
                rx="15"
                width={(b - a + c.l) * 100}
                height="96"
                fill="#c2ff4233"
                stroke="#c2ff42"
                strokeWidth="4"
              />
            )}
            <motion.g
              initial={false}
              animate={{ x: q * 100 }}
              transition={{
                duration: active || !animate ? 0 : won && !i ? 0.55 : 0.16,
                ease: "easeOut",
              }}
              className="vehicle"
              data-car={i}
              onPointerDown={(e) => {
                if (!move || won || drag.current) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  i,
                  id: e.pointerId,
                  start: c.v ? e.clientY : e.clientX,
                  unit:
                    e.currentTarget.ownerSVGElement!.getBoundingClientRect()
                      .width / 6.74,
                };
                select?.(i);
                setOffset([i, p]);
              }}
            >
              <rect width={len} height="100" fill="transparent" />
              <Vehicle i={i} len={len} active={active} />
              {hint?.[0] === i && (
                <g
                  transform={`translate(${len / 2} 50) rotate(${hint[1] > p ? 0 : 180})`}
                >
                  <circle
                    r="34"
                    fill="#14202d"
                    stroke="#c1ff46"
                    strokeWidth="4"
                  />
                  <path
                    d="M-21 0H19M2 -17L19 0 2 17"
                    stroke="#c1ff46"
                    strokeWidth="9"
                    fill="none"
                  />
                </g>
              )}
            </motion.g>
          </g>
        );
      })}
    </svg>
  );
}
