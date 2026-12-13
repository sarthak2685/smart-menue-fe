import { DeviceStage } from "./device-stage";
import { HeroFans } from "./hero-fans";
import { HeroHeadline } from "./hero-headline";
import { Marquee } from "./marquee";

const POINTS = ["No app for guests", "Works on phones and screens you have", "GST and UPI built in"];

/**
 * Hero: colour wash + dot grid, line fans that draw in, eyebrow, rotating
 * headline with the QR pill, lead, two CTAs, then the "made for" strip.
 * The content enters as one block.
 */
export function Hero() {
  return (
    <section id="top" className="dots hero relative -mt-[86px] overflow-hidden px-8 pt-[170px] pb-6">
      <div aria-hidden="true" className="hero-wash pointer-events-none absolute inset-0" />
      <HeroFans />
      <div className="hero-in relative mx-auto max-w-[1080px] text-center">
        <div className="text-[13px] font-bold tracking-[.14em] text-(--accentText) uppercase">
          QR menu · Floor · Kitchen · GST billing
        </div>

        <HeroHeadline />

        <p className="mx-auto mt-7 max-w-[600px] text-[19px] text-(--muted)">
          Guests scan the QR on their table to see the menu, order and call a waiter. Your staff run the floor, kitchen,
          billing, loyalty and reports from one web app, with every screen updating live.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-3.5">
          <a
            href="#cta"
            className="btn inline-flex items-center gap-2.5 rounded-full bg-(--accent) px-8 py-[17px] text-[17px] font-bold text-[#14121C] shadow-[0_18px_40px_-14px_rgba(255,122,47,.75)]"
          >
            Book a demo
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>
          <a
            href="#platform"
            className="btn rounded-full border-2 border-(--fg) bg-(--surface) px-8 py-[15px] text-[17px] font-semibold"
          >
            Explore the platform
          </a>
        </div>
      </div>

      <div className="hero-in relative mt-[72px] [animation-delay:.15s]">
        <Marquee />
      </div>
    </section>
  );
}

/** The live device stage, right after the hero, with the three product points as its caption. */
export function LiveStage() {
  return (
    <section aria-label="How one order moves through Smart Menu" className="px-8 pt-16 pb-6 max-[440px]:px-5">
      <ul className="reveal flex flex-wrap justify-center gap-x-[26px] gap-y-2 text-[15px] text-(--muted)">
        {POINTS.map((point) => (
          <li key={point}>✓ {point}</li>
        ))}
      </ul>
      <div className="reveal mx-auto mt-10 flex max-w-[1180px] justify-center">
        <DeviceStage />
      </div>
    </section>
  );
}
