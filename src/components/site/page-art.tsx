import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Small looping print motion graphics for page headers, drawn in SVG and CSS (no 3D, so
 * they cost almost nothing to load). Decorative only: hidden from screen readers, and
 * still when the visitor's device is set to reduce motion.
 */
export type ArtKind =
  "rosette" | "rollers" | "carton" | "dieline" | "pile" | "fan" | "register" | "flywheel";

const C = "#00a3e0";
const M = "#e6007e";
const Y = "#ffd400";
const K = "#1a1a1a";
const COPPER = "#b4532a";
const PAPER = "#fbfaf6";
const RULE = "#3b3733";

const v = (vars: Record<string, string | number>) => vars as CSSProperties;

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 400 320" className="h-full w-full overflow-visible" fill="none">
      {children}
    </svg>
  );
}

/** Process colours overprinting, turning around each other. */
function Rosette() {
  const dots = [];
  for (let x = 20; x < 400; x += 20)
    for (let y = 20; y < 320; y += 20)
      dots.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill={RULE} />);
  return (
    <Svg>
      {dots}
      <g style={{ mixBlendMode: "multiply" }}>
        {[
          [C, 0, 14],
          [M, 90, 18],
          [Y, 180, 22],
          [K, 270, 26],
        ].map(([color, angle, t]) => (
          <g key={String(color)} className="a-orbit" style={v({ "--t": `${t}s` })}>
            <g transform={`rotate(${angle} 200 160)`}>
              <circle
                cx={200}
                cy={110}
                r={70}
                fill={String(color)}
                opacity={color === K ? 0.85 : 0.9}
              />
            </g>
          </g>
        ))}
      </g>
    </Svg>
  );
}

/** A sheet running between two cylinders and coming out printed. */
function Rollers() {
  const roller = (cy: number, cls: string, fill: string) => (
    <g>
      <circle cx={200} cy={cy} r={56} fill={fill} stroke={K} strokeWidth={3} />
      <g className={cls} style={v({ "--t": "2.4s" })}>
        <circle cx={200} cy={cy} r={56} fill="transparent" />
        <rect x={196} y={cy - 56} width={8} height={18} fill={K} />
        <line
          x1={200}
          y1={cy - 40}
          x2={200}
          y2={cy + 40}
          stroke={K}
          strokeOpacity={0.15}
          strokeWidth={2}
        />
      </g>
      <circle cx={200} cy={cy} r={10} fill={K} />
    </g>
  );
  const sheet = (printed: boolean) => (
    <g className="a-feed">
      <rect
        x={110}
        y={155}
        width={180}
        height={10}
        rx={1}
        fill={PAPER}
        stroke={K}
        strokeWidth={1.5}
      />
      {printed && (
        <>
          <rect x={120} y={156} width={50} height={8} fill={C} />
          <rect x={175} y={156} width={40} height={8} fill={M} />
          <rect x={220} y={156} width={60} height={8} fill={Y} />
        </>
      )}
    </g>
  );
  return (
    <Svg>
      <defs>
        <clipPath id="art-before">
          <rect x={-200} y={0} width={400} height={320} />
        </clipPath>
        <clipPath id="art-after">
          <rect x={200} y={0} width={400} height={320} />
        </clipPath>
      </defs>
      <line x1={0} y1={160} x2={400} y2={160} stroke={RULE} strokeWidth={2} strokeDasharray="6 8" />
      <g clipPath="url(#art-before)">{sheet(false)}</g>
      <g clipPath="url(#art-after)">{sheet(true)}</g>
      {roller(98, "a-spin", "#3b4c7a")}
      {roller(222, "a-spin-back", "#b9b6ae")}
    </Svg>
  );
}

/** A printed carton turning in 3D (CSS 3D, faces are plain elements). */
function Carton() {
  const W = 120;
  const H = 170;
  const D = 80;
  const face = (style: CSSProperties, children?: ReactNode, cls = "") => (
    <div
      className={cn(
        "absolute top-1/2 left-1/2 border border-ink/15 [backface-visibility:hidden]",
        cls,
      )}
      style={style}
    >
      {children}
    </div>
  );
  const front = (
    <div className="flex h-full flex-col items-center justify-center gap-2 bg-paper p-3">
      <div className="relative size-16">
        <span
          className="absolute inset-0 rounded-full mix-blend-multiply"
          style={{ background: M }}
        />
        <span
          className="absolute top-5 left-7 size-10 rounded-full mix-blend-multiply"
          style={{ background: C }}
        />
      </div>
      <span className="font-serif text-sm text-ink italic">Impression</span>
      <span className="h-2 w-full" style={{ background: Y }} />
    </div>
  );
  return (
    <div className="relative h-full w-full [perspective:900px]">
      <div
        className="a-carton absolute inset-0 [transform-style:preserve-3d]"
        style={{ transform: "rotateX(-14deg) rotateY(-30deg)" }}
      >
        {face(
          {
            width: W,
            height: H,
            margin: `${-H / 2}px 0 0 ${-W / 2}px`,
            transform: `translateZ(${D / 2}px)`,
          },
          front,
        )}
        {face(
          {
            width: W,
            height: H,
            margin: `${-H / 2}px 0 0 ${-W / 2}px`,
            transform: `rotateY(180deg) translateZ(${D / 2}px)`,
          },
          front,
        )}
        {face({
          width: D,
          height: H,
          margin: `${-H / 2}px 0 0 ${-D / 2}px`,
          transform: `rotateY(90deg) translateZ(${W / 2}px)`,
          background: C,
        })}
        {face({
          width: D,
          height: H,
          margin: `${-H / 2}px 0 0 ${-D / 2}px`,
          transform: `rotateY(-90deg) translateZ(${W / 2}px)`,
          background: C,
        })}
        {face(
          {
            width: W,
            height: D,
            margin: `${-D / 2}px 0 0 ${-W / 2}px`,
            transform: `rotateX(90deg) translateZ(${H / 2}px)`,
            background: "#f3efe6",
          },
          <div className="mt-3 h-2" style={{ background: M }} />,
        )}
        {face({
          width: W,
          height: D,
          margin: `${-D / 2}px 0 0 ${-W / 2}px`,
          transform: `rotateX(-90deg) translateZ(${H / 2}px)`,
          background: "#d8c3a0",
        })}
      </div>
      <div className="absolute bottom-[8%] left-1/2 h-4 w-40 -translate-x-1/2 rounded-[50%] bg-ink/15 blur-md" />
    </div>
  );
}

/** A carton outline being cut, then its creases appearing. */
function Dieline() {
  const k = 62;
  const ox = 101;
  const oy = 160;
  const P = (x: number, y: number) => `${ox + (x + 0.5) * k},${oy - y * k}`;
  const outline = [
    [-0.5, -1.3],
    [0.5, -1.3],
    [0.5, -0.7],
    [2.7, -0.7],
    [2.7, 0.7],
    [0.5, 0.7],
    [0.5, 1.3],
    [-0.5, 1.3],
  ]
    .map(([x, y]) => P(x, y))
    .join(" ");
  const creases = [
    [0.5, -0.7, 0.5, 0.7],
    [1.1, -0.7, 1.1, 0.7],
    [2.1, -0.7, 2.1, 0.7],
    [-0.5, 0.7, 0.5, 0.7],
    [-0.5, -0.7, 0.5, -0.7],
  ];
  return (
    <Svg>
      <rect x={70} y={55} width={260} height={210} fill={PAPER} stroke={RULE} strokeWidth={2} />
      <polygon
        points={outline}
        className="a-draw"
        pathLength={1}
        stroke={K}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <g className="a-crease" stroke={COPPER} strokeWidth={2.5} strokeDasharray="8 7">
        {creases.map(([x0, y0, x1, y1]) => {
          const [ax, ay] = P(x0, y0).split(",");
          const [bx, by] = P(x1, y1).split(",");
          return <line key={`${x0}${y0}${x1}`} x1={ax} y1={ay} x2={bx} y2={by} />;
        })}
      </g>
    </Svg>
  );
}

/** Sheets landing one after another on a growing pile. */
function Pile() {
  const colors = [C, M, Y, K, PAPER, C, M];
  return (
    <Svg>
      <ellipse cx={200} cy={286} rx={150} ry={16} fill={K} opacity={0.08} />
      {colors.map((c, i) => {
        const y = 262 - i * 14;
        return (
          <g key={i} className="a-drop" style={v({ "--i": i })}>
            <polygon
              points={`110,${y} 270,${y - 26} 320,${y} 160,${y + 26}`}
              fill={PAPER}
              stroke={K}
              strokeOpacity={0.4}
              strokeWidth={1.5}
            />
            <polygon
              points={`150,${y} 250,${y - 16} 280,${y} 180,${y + 16}`}
              fill={c}
              opacity={c === PAPER ? 0 : 0.85}
            />
          </g>
        );
      })}
    </Svg>
  );
}

/** Colour swatches fanning out, like a printer's swatch book. */
function Fan() {
  const cards = [
    [K, 0],
    [Y, 14],
    [M, 28],
    [C, 42],
    [COPPER, 56],
  ] as const;
  return (
    <Svg>
      {cards.map(([c, deg], i) => (
        <g
          key={c}
          className="a-fan"
          style={v({ "--fan": `${deg - 28}deg`, animationDelay: `${i * 0.05}s` })}
        >
          <rect
            x={170}
            y={40}
            width={60}
            height={240}
            rx={8}
            fill={PAPER}
            stroke={K}
            strokeOpacity={0.3}
            strokeWidth={1.5}
          />
          <rect x={176} y={46} width={48} height={150} rx={4} fill={c} />
          <rect x={180} y={212} width={30} height={5} fill={K} opacity={0.5} />
          <rect x={180} y={224} width={22} height={5} fill={K} opacity={0.3} />
          <circle
            cx={200}
            cy={262}
            r={6}
            fill="none"
            stroke={K}
            strokeOpacity={0.4}
            strokeWidth={2}
          />
        </g>
      ))}
    </Svg>
  );
}

/** Four colour registration marks sliding into perfect alignment. */
function Register() {
  const mark = (color: string, dx: number, dy: number) => (
    <g key={color} className="a-register" style={v({ "--dx": `${dx}px`, "--dy": `${dy}px` })}>
      <circle cx={200} cy={160} r={70} stroke={color} strokeWidth={4} fill="none" />
      <circle cx={200} cy={160} r={30} stroke={color} strokeWidth={4} fill="none" />
      <line x1={200} y1={50} x2={200} y2={270} stroke={color} strokeWidth={4} />
      <line x1={90} y1={160} x2={310} y2={160} stroke={color} strokeWidth={4} />
    </g>
  );
  return (
    <Svg>
      <g style={{ mixBlendMode: "multiply" }}>
        {mark(C, -22, -14)}
        {mark(M, 18, -20)}
        {mark(Y, 20, 16)}
        {mark(K, -14, 20)}
      </g>
    </Svg>
  );
}

/** The flywheel and gear of our die-cutter, turning. */
function Flywheel() {
  const GREEN = "#1f8f45";
  const spokes = Array.from({ length: 6 }, (_, i) => (
    <rect
      key={i}
      x={157}
      y={66}
      width={10}
      height={188}
      rx={5}
      fill={GREEN}
      transform={`rotate(${i * 30} 162 160)`}
    />
  ));
  const teeth = Array.from({ length: 16 }, (_, i) => (
    <rect
      key={i}
      x={306}
      y={176}
      width={12}
      height={14}
      fill="#8d9296"
      transform={`rotate(${i * 22.5} 312 230)`}
    />
  ));
  return (
    <Svg>
      <g className="a-spin" style={v({ "--t": "5s" })}>
        <circle cx={162} cy={160} r={100} stroke={GREEN} strokeWidth={18} fill="none" />
        {spokes}
        <circle cx={162} cy={160} r={22} fill="#e0a040" />
      </g>
      <g className="a-spin-back" style={v({ "--t": "2.5s" })}>
        {teeth}
        <circle cx={312} cy={230} r={46} fill="#9aa0a4" />
        <circle cx={312} cy={230} r={12} fill={K} />
      </g>
    </Svg>
  );
}

const ART: Record<ArtKind, () => ReactNode> = {
  rosette: Rosette,
  rollers: Rollers,
  carton: Carton,
  dieline: Dieline,
  pile: Pile,
  fan: Fan,
  register: Register,
  flywheel: Flywheel,
};

export function PageArt({ kind, className }: { kind: ArtKind; className?: string }) {
  const Art = ART[kind];
  return (
    <div aria-hidden className={cn("pointer-events-none art select-none", className)}>
      <Art />
    </div>
  );
}
