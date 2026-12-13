/*
 * Hero line fans: two dense bundles of curves that leave the page edges almost
 * vertically and bend flat into a focus point beside the headline, then run on
 * as a short tail. Outer ends and tails fade out (stroke gradient), the centre
 * curves are strongest, and coloured dots travel inward along the curves.
 *
 * On load the curves draw in (centre first) and the dots fade in once drawn.
 * All motion is off under reduced motion (curves then show fully drawn).
 * Geometry is in a 1440×860 viewBox scaled with `slice`.
 */

const W = 1440;
const FY = 430; // focus height, level with the lead paragraph
const FX = 244; // left focus x (right side is mirrored)
const X0 = 30; // where curves leave the page edge
const TAIL = 100; // straight run past the focus
const SPREAD = 290; // vertical reach of the bundle at the edge
const LINES = 91;
const DOT_COUNT = 28;
const COLORS = ["#8B7CF6", "#E85D9C", "#FF7A2F", "#2FB5A0", "#F2C14E"];

const r1 = (n: number) => Math.round(n * 10) / 10;

type Curve = { d: string; opacity: number; delay: number };

/** Left-side curves; the right side mirrors x. */
function buildCurves(mirror: boolean): Curve[] {
  const mx = (x: number) => r1(mirror ? W - x : x);
  return Array.from({ length: LINES }, (_, i) => {
    const t = (i / (LINES - 1)) * 2 - 1; // -1 (top) … 1 (bottom)
    const y0 = FY + t * SPREAD;
    // Leaves the edge steeply, arrives at the focus horizontally.
    const c1x = X0 + (FX - X0) * 0.3;
    const c1y = y0 + (FY - y0) * 0.55;
    const c2x = FX - (FX - X0) * 0.28;
    const d = `M${mx(X0)} ${r1(y0)} C ${mx(c1x)} ${r1(c1y)}, ${mx(c2x)} ${FY}, ${mx(FX)} ${FY} L ${mx(FX + TAIL)} ${FY}`;
    const centre = 1 - Math.abs(t);
    return { d, opacity: r1(0.16 + 0.72 * centre ** 1.4), delay: Math.round(Math.abs(t) * 650) };
  });
}

const LEFT = buildCurves(false);
const RIGHT = buildCurves(true);

// Deterministic "random" dot timing so server and client render the same markup.
const DOTS = Array.from({ length: DOT_COUNT }, (_, k) => ({
  line: Math.round((k * (LINES - 1)) / (DOT_COUNT - 1)),
  r: [1.4, 2.4, 1.9][k % 3],
  fill: COLORS[k % COLORS.length],
  dur: `${(2.8 + ((k * 37) % 26) / 10).toFixed(2)}s`,
  begin: `-${(((k * 53) % 50) / 10).toFixed(2)}s`,
}));

function Fan({ curves, gradient, className }: { curves: Curve[]; gradient: string; className: string }) {
  return (
    <g className={className}>
      {curves.map((c) => (
        <path
          key={c.d}
          className="fan-line"
          d={c.d}
          pathLength={1}
          stroke={`url(#${gradient})`}
          strokeWidth="0.6"
          opacity={c.opacity}
          style={{ animationDelay: `${c.delay}ms` }}
        />
      ))}
      {DOTS.map((dot) => (
        <circle key={dot.line} className="motion-dot fan-dot" r={dot.r} fill={dot.fill}>
          <animateMotion dur={dot.dur} begin={dot.begin} repeatCount="indefinite" path={curves[dot.line].d} />
        </circle>
      ))}
    </g>
  );
}

export function HeroFans() {
  // Stroke fades in from the edge, is solid through the bend, and fades out along the tail.
  const stops = (
    <>
      <stop offset="0" stopColor="currentColor" stopOpacity="0" />
      <stop offset="0.3" stopColor="currentColor" stopOpacity="1" />
      <stop offset="0.68" stopColor="currentColor" stopOpacity="1" />
      <stop offset="1" stopColor="currentColor" stopOpacity="0" />
    </>
  );
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${W} 860`}
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className="pointer-events-none absolute top-0 left-0 h-[860px] w-full text-(--fanLine)"
    >
      <defs>
        <linearGradient id="fan-l" gradientUnits="userSpaceOnUse" x1={X0} y1="0" x2={FX + TAIL} y2="0">
          {stops}
        </linearGradient>
        <linearGradient id="fan-r" gradientUnits="userSpaceOnUse" x1={W - X0} y1="0" x2={W - FX - TAIL} y2="0">
          {stops}
        </linearGradient>
      </defs>
      <Fan curves={LEFT} gradient="fan-l" className="breathe-l" />
      <Fan curves={RIGHT} gradient="fan-r" className="breathe-r" />
      <circle className="fan-dot" cx={FX} cy={FY} r="3" fill="#8B7CF6" />
      <circle className="fan-dot" cx={W - FX} cy={FY} r="3" fill="#FF7A2F" />
    </svg>
  );
}
