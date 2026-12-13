/* Static landing sections (server-rendered). Copy is verbatim from landing-v2.dc.html. */

const sectionPad = "mx-auto max-w-[1280px] px-8 max-[440px]:px-5";
const h2Big = "brico mt-3.5 text-[clamp(40px,5.4vw,72px)] leading-none font-extrabold tracking-[-0.04em]";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="text-[13px] font-bold tracking-[.14em] text-(--accentText) uppercase">{children}</div>;
}

/* Numbers band: product facts, not marketing stats. */
const FACTS = [
  { n: "0", t: "apps for guests to install" },
  { n: "2", t: "menu languages: English and Hindi" },
  { n: "3", t: "steps up for every unanswered call" },
  { n: "4", t: "roles, each seeing only their part" },
  { n: "5", t: "kitchen stations from one order" },
  { n: "0", t: "payment gateways between guest and your UPI" },
];

export function NumbersBand() {
  return (
    <section className={`${sectionPad} pt-[60px] pb-[120px]`} aria-labelledby="numbers-title">
      <div className="reveal rounded-[36px] bg-(--ink) px-14 py-16 text-[#F4F1EC] max-[700px]:px-6 max-[700px]:py-12">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <h2 id="numbers-title" className="brico m-0 max-w-[640px] text-[clamp(36px,4.6vw,60px)] leading-none font-extrabold tracking-[-0.04em]">
            Small numbers. <span className="it text-[#FF9A5C]">Big difference</span> on the floor.
          </h2>
          <p className="m-0 max-w-[340px] text-[#B9B6C4]">How Smart Menu is built, not marketing maths.</p>
        </div>
        <dl className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-px overflow-hidden rounded-[22px] bg-[#2B2838]">
          {FACTS.map((f) => (
            <div key={f.t} className="flex flex-col-reverse justify-end bg-(--ink) px-[22px] py-7">
              <dt className="mt-3 text-[15px] text-[#D9D6E2]">{f.t}</dt>
              <dd className="brico m-0 text-[64px] leading-none font-extrabold tracking-[-0.04em] text-[#FF9A5C]">{f.n}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* How a table works */
const STEPS = [
  { n: "1", title: "Scan", text: "Guest scans the table QR. The menu opens with the table already known." },
  { n: "2", title: "Order", text: "Guest or waiter orders, with portions, add-ons and notes." },
  { n: "3", title: "Cook", text: "Each station gets its ticket: new, preparing, ready." },
  { n: "4", title: "Serve", text: "The section’s waiter is told the food is ready and marks it served." },
  { n: "5", title: "Pay", text: "GST invoice, split if needed, paid by cash, UPI or card. PDF for the guest." },
];

export function HowItWorks() {
  return (
    <section id="how" className={`${sectionPad} pb-[130px]`}>
      <div className="reveal text-center">
        <Eyebrow>How a table works</Eyebrow>
        <h2 className={h2Big}>
          Scan. Order. Cook. Serve. <span className="it text-(--accentText)">Pay.</span>
        </h2>
      </div>
      <ol className="mt-[60px] grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
        {STEPS.map((s) => (
          <li
            key={s.n}
            className="lift reveal relative flex min-h-[280px] flex-col rounded-[26px] border border-(--line) bg-(--surface) px-6 pt-7 pb-[30px]"
          >
            <div aria-hidden="true" className="it text-[88px] leading-[.8] text-(--accentText)">
              {s.n}
            </div>
            <h3 className="brico mt-auto pt-6 text-[28px] leading-tight font-bold tracking-[-0.02em]">{s.title}</h3>
            <p className="mt-2 text-[15px] text-(--muted)">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* Service style per section */
export function ServiceStyle() {
  const h3 = "brico mt-2.5 text-[30px] leading-tight font-bold tracking-[-0.02em]";
  return (
    <section className={`${sectionPad} pb-[130px]`}>
      <div className="reveal max-w-[760px]">
        <Eyebrow>Your service style</Eyebrow>
        <h2 className={h2Big}>
          Set it <span className="it text-(--accentText)">per section,</span> not per restaurant.
        </h2>
      </div>
      <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-5">
        <div className="lift reveal rounded-[28px] border border-(--line) bg-(--surface) p-8">
          <div className="text-[13px] font-bold text-(--accentText)">Terrace</div>
          <h3 className={h3}>Guests order</h3>
          <p className="mt-2.5 text-(--muted)">From their own phone, straight to the kitchen screens.</p>
        </div>
        <div className="lift reveal rounded-[28px] bg-(--accent) p-8 text-[#14121C]">
          <div className="text-[13px] font-bold">Ground floor</div>
          <h3 className={h3}>A mix of both</h3>
          <p className="mt-2.5">Guests order themselves, and waiters can add to the same table.</p>
        </div>
        <div className="lift reveal rounded-[28px] border border-(--line) bg-(--surface) p-8">
          <div className="text-[13px] font-bold text-(--accentText)">Private dining</div>
          <h3 className={h3}>Waiters order</h3>
          <p className="mt-2.5 text-(--muted)">Taken at the table on the waiter&apos;s phone. Guests still call and pay.</p>
        </div>
      </div>
    </section>
  );
}

/* Billing and GST */
const BILLING = [
  ["Per dish", "CGST and SGST worked out on every dish."],
  ["Per year", "Invoice numbers per financial year, with your prefix."],
  ["On the bill", "GSTIN and FSSAI printed on every invoice."],
  ["Paid your way", "Split if needed, cash, UPI or card, and a PDF for the guest."],
];

function Line({ l, r, className = "" }: { l: string; r: string; className?: string }) {
  return (
    <div className={`flex justify-between ${className}`}>
      <span>{l}</span>
      <span>{r}</span>
    </div>
  );
}

export function Billing() {
  return (
    <section id="billing" className="border-y border-(--line) bg-(--surface)">
      <div className={`${sectionPad} two grid grid-cols-2 items-center gap-16 py-[120px]`}>
        <div className="reveal">
          <Eyebrow>Billing and GST</Eyebrow>
          <h2 className="brico mt-3.5 text-[clamp(40px,5vw,66px)] leading-none font-extrabold tracking-[-0.04em]">
            Indian billing, <span className="it text-(--accentText)">done properly.</span>
          </h2>
          <dl className="mt-8 flex flex-col">
            {BILLING.map(([k, v], i) => (
              <div key={k} className={`flex gap-4 py-4 ${i < BILLING.length - 1 ? "border-b border-(--line)" : ""}`}>
                <dt className="w-[140px] flex-none font-bold max-[440px]:w-[110px]">{k}</dt>
                <dd className="m-0 text-(--muted)">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="reveal relative h-[500px]" role="img" aria-label="Sample tax invoice SM/26-27/0415 for ₹966 with CGST and SGST at 2.5%, next to a UPI payment of ₹966 waiting for staff to confirm.">
          <div className="lift absolute top-5 left-[8%] w-[62%] -rotate-4 rounded-[6px] bg-[#FFFDF8] p-[26px] font-mono text-[13px] text-[#14121C] shadow-[0_40px_70px_-30px_var(--shadow)] max-[700px]:left-0 max-[700px]:w-[86%]">
            <div className="text-center text-[15px] font-bold">TAX INVOICE</div>
            <div className="text-center text-[11px]">SM/26-27/0415</div>
            <div className="my-3 border-t border-dashed border-[#14121C]" />
            <Line l="Taxable" r="920.00" />
            <Line l="CGST 2.5%" r="23.00" />
            <Line l="SGST 2.5%" r="23.00" />
            <Line l="TOTAL" r="₹966.00" className="mt-2.5 text-[17px] font-bold" />
            <div className="mt-3.5 text-[11px]">
              GSTIN [YOUR GSTIN]
              <br />
              FSSAI [YOUR FSSAI]
            </div>
          </div>
          <div className="lift absolute top-[190px] right-[4%] w-[52%] rotate-3 rounded-[24px] border border-(--line) bg-(--bg) p-[22px] shadow-[0_40px_70px_-30px_var(--shadow)] max-[700px]:top-[260px] max-[700px]:right-0 max-[700px]:w-[70%]">
            <div className="text-[13px] text-(--muted)">UPI · straight to your ID</div>
            <div className="brico mt-1.5 text-[40px] leading-tight font-extrabold tracking-[-0.03em]">₹966</div>
            <div className="mt-1 text-[14px] text-(--muted)">[yourname]@upi</div>
            <div className="mt-4 rounded-[12px] bg-[#1E8A52] p-3 text-center font-bold text-white">Confirm received</div>
            <div className="mt-2.5 text-center text-[12px] text-(--muted)">No payment gateway in between</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Built for the people behind the pass */
const ROLES = [
  { name: "Owner", tag: "Sees everything", bg: "#FF7A2F", text: "Business settings, staff, billing, reports and loyalty rules." },
  { name: "Manager", tag: "Runs the shift", bg: "#F2C14E", text: "Menu, tables, shifts, orders, billing, offers and reports." },
  { name: "Waiter", tag: "Their sections", bg: "#7FD1A6", text: "Their assigned sections: take orders, answer calls, mark food served." },
  { name: "Chef", tag: "Kitchen only", bg: "#B3A8FA", text: "The kitchen board and sold-out switch. No prices, bills or guest details." },
];

export function Team() {
  return (
    <section id="team" className={`${sectionPad} py-[130px]`}>
      <div className="reveal flex flex-wrap items-end justify-between gap-6">
        <h2 className="brico m-0 max-w-[760px] text-[clamp(40px,5.4vw,72px)] leading-none font-extrabold tracking-[-0.04em]">
          Built for the people <span className="it text-(--accentText)">behind the pass.</span>
        </h2>
        <p className="m-0 max-w-[360px] text-(--muted)">Each person sees only their part, checked on the server at every sign-in.</p>
      </div>
      <ul className="mt-[52px] grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-[18px]">
        {ROLES.map((r) => (
          <li key={r.name} className="lift reveal flex flex-col overflow-hidden rounded-[28px] border border-(--line) bg-(--surface)">
            <div className="flex h-[150px] flex-col justify-between p-[22px]" style={{ background: r.bg }}>
              <span className="self-start rounded-full bg-[rgba(20,18,28,.86)] px-3 py-[5px] text-[12px] font-bold text-[#F4F1EC]">{r.tag}</span>
              <h3 className="brico text-[40px] leading-tight font-extrabold tracking-[-0.03em] text-[#14121C]">{r.name}</h3>
            </div>
            <p className="m-0 p-[22px] text-(--muted)">{r.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
