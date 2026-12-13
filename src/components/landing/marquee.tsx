const FORMATS = [
  "Fine dining",
  "Family restaurants",
  "Cafés",
  "Dhabas",
  "Bars and lounges",
  "Rooftops",
  "Hotel restaurants",
  "Casual dining",
];

function Item({ label }: { label: string }) {
  return (
    <li className="brico inline-flex items-center gap-[18px] px-[22px] text-[30px] font-bold tracking-[-0.02em] whitespace-nowrap text-(--fg)/80">
      {label}
      <span aria-hidden="true" className="size-2.5 rotate-45 rounded-[3px] bg-(--accent)" />
    </li>
  );
}

/**
 * "Made for" strip at the foot of the hero: label between hairlines, then the
 * restaurant types scrolling with faded edges. The list is duplicated for a
 * seamless -50% loop; the copy is hidden from AT. Pauses on hover.
 */
export function Marquee() {
  return (
    <div className="marquee-wrap">
      <div className="flex items-center justify-center gap-6">
        <span aria-hidden="true" className="strip-line max-[700px]:hidden" />
        <h2 className="text-center font-[family-name:var(--font-dm)] text-[13px] font-bold tracking-[.14em] text-(--muted) uppercase">
          Made for every kind of Indian dining room
        </h2>
        <span aria-hidden="true" className="strip-line flip max-[700px]:hidden" />
      </div>
      <div className="marquee-mask -mx-8 mt-7 overflow-hidden max-[440px]:-mx-5">
        <div className="marquee flex w-max py-3">
          <ul className="flex">
            {FORMATS.map((f) => (
              <Item key={f} label={f} />
            ))}
          </ul>
          <ul className="flex" aria-hidden="true">
            {FORMATS.map((f) => (
              <Item key={f} label={f} />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
