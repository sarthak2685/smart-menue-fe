"use client";

import { useState } from "react";
import { Eyebrow } from "./sections";

const FAQS = [
  {
    q: "Do guests need to install an app?",
    a: "No. Guests scan the QR code on their table and the menu opens in their phone browser, with the table already known.",
  },
  {
    q: "Does UPI money go through a payment gateway?",
    a: "No. UPI payments go straight to your UPI ID and are confirmed by your staff. There is no payment gateway in between.",
  },
  {
    q: "What do SMS and WhatsApp messages need?",
    a: "Loyalty OTPs, food-ready alerts and win-back offers need an SMS provider connected during setup.",
  },
  {
    q: "What devices do we need?",
    a: "Managers, waiters and chefs sign in on their own phones. The kitchen uses any screen with a browser.",
  },
  { q: "How are dish photos added?", a: "Dish photos are added as image links." },
];

/** "Good to know": security card + accordion with one answer open at a time. */
export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="mx-auto max-w-[1280px] px-8 pb-[130px] max-[440px]:px-5">
      <div className="two grid grid-cols-2 gap-14">
        <div className="reveal">
          <Eyebrow>Good to know</Eyebrow>
          <h2 className="brico mt-3.5 text-[clamp(40px,5vw,64px)] leading-none font-extrabold tracking-[-0.04em]">
            Straight <span className="it text-(--accentText)">answers.</span>
          </h2>
          <div className="mt-8 flex gap-[18px] rounded-[24px] border border-(--line) bg-(--surface) p-7 max-[440px]:p-5">
            <span className="grid size-12 flex-none place-items-center rounded-[14px] bg-(--surface2) text-(--accentText)">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
            <div>
              <h3 className="font-[family-name:var(--font-dm)] text-[18px] font-bold">Security</h3>
              <p className="mt-1.5 text-[15px] text-(--muted)">
                Secure, role-based sign-in checked on the server. Each restaurant&apos;s data is kept separate, and sensitive
                actions such as price changes, voids and refunds are recorded in an activity log.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {FAQS.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="overflow-hidden rounded-[20px] border border-(--line) bg-(--surface)">
                <h3 className="font-[family-name:var(--font-dm)]">
                  <button
                    type="button"
                    id={`faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a-${i}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 bg-transparent px-[22px] py-[18px] text-left text-[17px] font-bold text-(--fg)"
                  >
                    {item.q}
                    <span
                      aria-hidden="true"
                      className={`grid size-8 flex-none place-items-center rounded-full bg-(--surface2) ${isOpen ? "rotate-45" : ""}`}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </button>
                </h3>
                <div id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`} hidden={!isOpen}>
                  {isOpen && <p className="up px-[22px] pb-5 text-(--muted)">{item.a}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
