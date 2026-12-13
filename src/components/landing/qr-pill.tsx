/** Mini QR pill inline in the headline: "Table 7 / Ordering…" with a scan line. Decorative. */
export function QrPill() {
  return (
    <span
      aria-hidden="true"
      className="qr-pill relative mx-[.06em] -mt-[.1em] inline-flex h-[.9em] items-center gap-[.14em] overflow-hidden rounded-full bg-[#14121C] pr-[.22em] pl-[.12em] align-middle shadow-[0_18px_40px_-18px_rgba(139,124,246,.8)]"
    >
      <span className="relative grid size-[.6em] place-items-center overflow-hidden rounded-[.1em] bg-[#FFFDF8]">
        <svg viewBox="0 0 21 21" className="h-[82%] w-[82%]">
          <path d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z" fill="#14121C" />
          <path d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2z" fill="#FFFDF8" />
          <path
            d="M9 1h2v2H9zM9 5h3v2H9zM9 9h2v3H9zM13 9h3v2h-3zM17 11h3v2h-3zM9 14h2v2H9zM12 13h2v3h-2zM15 15h3v2h-3zM10 18h3v2h-3zM16 19h4v2h-4zM1 9h3v2H1zM5 10h2v2H5z"
            fill="#14121C"
          />
        </svg>
        <span className="scan absolute right-0 left-0 h-0.5 bg-[#FF7A2F] shadow-[0_0_8px_2px_rgba(255,122,47,.8)]" />
      </span>
      <span className="text-left font-[family-name:var(--font-dm)] text-[.2em] leading-[1.1] font-bold tracking-normal text-[#F4F1EC]">
        Table 7
        <br />
        <span className="text-[#5ED196]">Ordering…</span>
      </span>
    </span>
  );
}
