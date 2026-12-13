import Link from "next/link";

/** 21×21 QR-style pattern, generated exactly as in the design's renderVals(). Not a scannable code. */
function qrCells() {
  const N = 21;
  const finder = (r: number, c: number) => {
    const f = (r0: number, c0: number) => {
      const y = r - r0;
      const x = c - c0;
      if (y < 0 || x < 0 || y > 6 || x > 6) return null;
      return y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4);
    };
    return f(0, 0) ?? f(0, 14) ?? f(14, 0);
  };
  const on: [number, number][] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      let cell = finder(r, c);
      if (cell === null) {
        const sep = (r === 7 && (c < 8 || c > 12)) || (c === 7 && (r < 8 || r > 12)) || (r === 13 && c < 8) || (c === 13 && r < 8);
        cell = sep ? false : (r * 7 + c * 13 + r * c * 3) % 5 < 2;
      }
      if (cell) on.push([r, c]);
    }
  }
  return on;
}

const CELLS = qrCells();

export function FinalCta() {
  return (
    <section id="cta" className="mx-auto max-w-[1280px] px-8 pb-[110px] max-[440px]:px-5">
      <div className="reveal relative flex flex-wrap items-center gap-14 overflow-hidden rounded-[40px] bg-(--ink) px-16 py-[72px] text-[#F4F1EC] max-[700px]:px-6 max-[700px]:py-12">
        <div aria-hidden="true" className="spin-slow absolute -right-[140px] -bottom-[140px] size-[420px] rounded-full border border-dashed border-[#3A3650]" />
        <div className="relative flex-[1_1_440px] max-[700px]:basis-full">
          <h2 className="brico m-0 text-[clamp(42px,6vw,84px)] leading-[.96] font-extrabold tracking-[-0.045em]">
            Your tables are <span className="it text-[#FF9A5C]">one scan</span> away.
          </h2>
          <p className="mt-[22px] max-w-[480px] text-[18px] text-[#C9C6D3]">
            Create your outlet, add your menu and tables, print the QR codes and invite your team. The kitchen uses any screen
            with a browser.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#top" className="btn rounded-full bg-[#FF7A2F] px-7 py-[18px] text-[17px] font-bold text-[#14121C]">
              Book a demo
            </a>
            <Link href="/demo/dashboard" className="btn rounded-full border border-[#4A4660] px-7 py-[18px] text-[17px] font-semibold">
              See the staff dashboard
            </Link>
          </div>
          <p className="mt-6 text-[15px] text-[#C9C6D3]">[YOUR PHONE] · [YOUR EMAIL]</p>
        </div>

        <div className="relative flex-none rounded-[28px] bg-[#FFFDF8] p-[22px] max-[700px]:mx-auto">
          <div className="relative">
            <svg viewBox="0 0 21 21" shapeRendering="crispEdges" className="qr block" role="img" aria-label="Example table QR code">
              {CELLS.map(([r, c]) => (
                <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#14121C" />
              ))}
            </svg>
            <span
              aria-hidden="true"
              className="scan-slow absolute -right-2.5 -left-2.5 h-[3px] rounded-[3px] bg-[#FF7A2F] shadow-[0_0_18px_4px_rgba(255,122,47,.7)]"
            />
          </div>
          <div className="mt-3.5 text-center text-[14px] font-bold text-[#14121C]">Table 7 · Scan to order</div>
        </div>
      </div>
    </section>
  );
}
