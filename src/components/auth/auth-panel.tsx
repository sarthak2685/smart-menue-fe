import { BrandMark } from "@/components/brand";

/*
 * Right-hand panel for /login and /signup, from login.dc.html: a 600×600
 * "live sync" stage where guest, waiter and UPI feed the hub and the hub
 * feeds kitchen, billing and owner. Always dark; decorative (aria-hidden).
 */

const LEFT_PATHS = [
  "M170 110 C 240 110, 230 300, 256 300",
  "M170 300 L 256 300",
  "M170 490 C 240 490, 230 300, 256 300",
];
const RIGHT_PATHS = [
  "M430 110 C 360 110, 370 300, 344 300",
  "M430 300 L 344 300",
  "M430 490 C 360 490, 370 300, 344 300",
];
const IN_BEAMS = [
  { color: "#FF7A2F", delay: "0s" },
  { color: "#E85D9C", delay: "1.1s" },
  { color: "#8B7CF6", delay: "2.2s" },
];
const OUT_BEAMS = [
  { color: "#2FB5A0", delay: ".6s" },
  { color: "#F2C14E", delay: "1.7s" },
  { color: "#2F9E63", delay: "2.8s" },
];

type Node = { title: string; sub: string; color: string; left: number; top: number; icon: React.ReactNode };

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const NODES: Node[] = [
  {
    title: "Guest",
    sub: "Scans · orders",
    color: "#FF7A2F",
    left: 10,
    top: 78,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h3v3M21 14v.01M14 21h7v-4" />
      </svg>
    ),
  },
  {
    title: "Waiter",
    sub: "Calls · serves",
    color: "#E85D9C",
    left: 10,
    top: 268,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
    ),
  },
  {
    title: "UPI",
    sub: "To your own ID",
    color: "#8B7CF6",
    left: 10,
    top: 458,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
      </svg>
    ),
  },
  {
    title: "Kitchen",
    sub: "Station tickets",
    color: "#2FB5A0",
    left: 430,
    top: 78,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
        <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
        <path d="M6 17h12" />
      </svg>
    ),
  },
  {
    title: "Billing",
    sub: "CGST · SGST",
    color: "#F2C14E",
    left: 430,
    top: 268,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
    ),
  },
  {
    title: "Owner",
    sub: "Reports · loyalty",
    color: "#2F9E63",
    left: 430,
    top: 458,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
        <path d="M3 3v18h18" />
        <path d="m7 15 4-4 3 3 5-6" />
      </svg>
    ),
  },
];

const TICKER = [
  "T7 · order → kitchen",
  "KOT 214 ready → waiter",
  "₹1,218 by UPI → counter",
  "Water call → manager",
  "T7 · order → kitchen",
];

function Beams({ paths, beams, dir }: { paths: string[]; beams: typeof IN_BEAMS; dir: "in" | "out" }) {
  return paths.map((d, i) => (
    <g key={d}>
      <path
        d={d}
        pathLength={100}
        className={`beam beam-${dir}`}
        style={{ animationDelay: beams[i].delay }}
        stroke={beams[i].color}
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.35}
        filter="url(#beam-blur)"
        fill="none"
      />
      <path
        d={d}
        pathLength={100}
        className={`beam beam-${dir}`}
        style={{ animationDelay: beams[i].delay }}
        stroke={beams[i].color}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  ));
}

export function AuthPanel() {
  return (
    <aside
      aria-hidden="true"
      className="relative m-3 flex min-h-[calc(100dvh-24px)] flex-[1.2_1_560px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[28px] bg-[#0E0D15] px-6 py-10 text-[#F4F1EC]"
    >
      <div className="sync-grid pointer-events-none absolute inset-0" />

      <div className="relative inline-flex items-center gap-2.5 rounded-full border border-[#2C2939] bg-[rgba(23,21,32,.8)] py-[7px] pr-4 pl-3 text-[13px] text-[#C9C6D3]">
        <span className="size-2 rounded-full bg-[#2F9E63] shadow-[0_0_10px_#2F9E63]" />
        Every screen updating live
      </div>

      <div className="sync-stage relative h-[600px] w-[600px] flex-none">
        <svg width="600" height="600" viewBox="0 0 600 600" className="absolute inset-0">
          <defs>
            <filter id="beam-blur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>
          {[...LEFT_PATHS, ...RIGHT_PATHS].map((d) => (
            <path key={d} d={d} fill="none" stroke="#2C2939" strokeWidth={1.5} />
          ))}
          <Beams paths={LEFT_PATHS} beams={IN_BEAMS} dir="in" />
          <Beams paths={RIGHT_PATHS} beams={OUT_BEAMS} dir="out" />
          <circle cx="300" cy="300" r="44" fill="none" stroke="#FF7A2F" strokeWidth={1.5} className="hub-ring" />
          <circle
            cx="300"
            cy="300"
            r="44"
            fill="none"
            stroke="#8B7CF6"
            strokeWidth={1.5}
            className="hub-ring"
            style={{ animationDelay: "1.7s" }}
          />
        </svg>

        {NODES.map((n) => (
          <div
            key={n.title}
            className="absolute flex h-16 w-40 items-center gap-2.5 rounded-[16px] border border-[#2C2939] bg-[rgba(23,21,32,.86)] px-3 backdrop-blur-sm"
            style={{ left: n.left, top: n.top }}
          >
            <span
              className="grid size-[34px] flex-none place-items-center rounded-[10px] border"
              style={{ color: n.color, background: `${n.color}26`, borderColor: `${n.color}66` }}
            >
              {n.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] leading-tight font-bold">{n.title}</span>
              <span className="block truncate text-[12px] leading-tight text-[#9C98AB]">{n.sub}</span>
            </span>
          </div>
        ))}

        <div className="absolute top-[256px] left-[256px] grid size-[88px] place-items-center rounded-[26px] border border-[#3A3650] bg-[#14121C] shadow-[0_0_0_8px_rgba(255,122,47,.06),0_0_60px_-6px_rgba(255,122,47,.55)]">
          <BrandMark size={46} />
        </div>

        <div className="absolute top-[376px] left-[150px] h-[34px] w-[300px] overflow-hidden rounded-full border border-[#2C2939] bg-[rgba(23,21,32,.86)]">
          <div className="ticker-roll">
            {TICKER.map((t, i) => (
              <div key={i} className="flex h-[34px] items-center justify-center text-[13px] font-semibold text-[#C9C6D3]">
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>

      <h2 className="brico relative text-center text-[clamp(32px,3.2vw,46px)] leading-[1.04] font-extrabold tracking-[-0.04em]">
        Every table <span className="it grad pr-[.06em]">in sync,</span>
        <br />
        first scan to final bill.
      </h2>
      <ul className="relative mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[14px] text-[#B9B6C4]">
        {["No app for guests", "GST and UPI built in", "Works on screens you have"].map((p) => (
          <li key={p} className="flex items-center gap-1.5">
            <span className="font-bold text-[#2F9E63]">✓</span>
            {p}
          </li>
        ))}
      </ul>
    </aside>
  );
}
