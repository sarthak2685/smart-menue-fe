"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandMark } from "@/components/brand";
import { ThemeIcon, useTheme } from "@/components/theme/theme";

/*
 * Demo staff dashboard built from dashboard.dc.html.
 * Everything here is SAMPLE DATA (outlet, staff, tables, invoices): nothing
 * is fetched or saved. The real staff app lives at /app.
 */

type NavItem = { name: string; d: string; badge?: string };

const NAV_LIVE: NavItem[] = [
  { name: "Overview", d: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z" },
  { name: "Floor", d: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6" },
  { name: "Orders", d: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1ZM8 8h8M8 12h8M8 16h5", badge: "9" },
  {
    name: "Kitchen",
    d: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z",
  },
  { name: "Calls", d: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0", badge: "3" },
];

const NAV_BIZ: NavItem[] = [
  { name: "Billing and GST", d: "M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10" },
  { name: "Menu", d: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM20 17v5H6.5A2.5 2.5 0 0 1 4 19.5" },
  {
    name: "Offers and loyalty",
    d: "M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z",
  },
  { name: "Reports", d: "M3 3v18h18M7 16l4-4 4 4 5-6" },
  {
    name: "Staff",
    d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  },
  {
    name: "Settings",
    d: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4",
  },
];

type Status = "free" | "seated" | "ordered" | "ready" | "bill" | "call";
const STATUS: Record<Status, { label: string; c: string; tc: string; live?: boolean }> = {
  free: { label: "Free", c: "var(--free)", tc: "var(--muted)" },
  seated: { label: "Seated", c: "#3B82F6", tc: "var(--blueText)" },
  ordered: { label: "Ordered", c: "#FF7A2F", tc: "var(--accentText)" },
  ready: { label: "Food ready", c: "#2F9E63", tc: "var(--okText)", live: true },
  bill: { label: "Bill asked", c: "#E0A100", tc: "var(--warnText)", live: true },
  call: { label: "Calling", c: "#FF7A2F", tc: "var(--accentText)", live: true },
};

const TABLES: [string, Status, string][] = [
  ["T1", "ordered", "4 guests · 18m"],
  ["T2", "seated", "2 guests · 3m"],
  ["T3", "call", "Cleaning"],
  ["T4", "ready", "Paneer Tikka"],
  ["T5", "free", "4 seats"],
  ["T6", "ordered", "6 guests · 25m"],
  ["T7", "call", "Water · 0:42"],
  ["T8", "free", "2 seats"],
  ["T9", "bill", "₹2,604"],
  ["T10", "seated", "3 guests · 6m"],
  ["T11", "free", "4 seats"],
  ["T12", "ready", "Butter naan"],
];

const CALLS = [
  { id: "c1", table: "T7", kind: "Water", who: "Waiter didn’t respond · now with Manager", time: "0:42", lvl: 2, hot: true },
  { id: "c2", table: "T21", kind: "The bill", who: "Escalated to you, the Owner", time: "1:55", lvl: 3, hot: true },
  { id: "c3", table: "T3", kind: "Cleaning", who: "Ravi · Ground floor", time: "0:08", lvl: 1 },
  { id: "c4", table: "T18", kind: "Cutlery", who: "Anita · Terrace", time: "0:15", lvl: 1 },
];
const LEVELS = ["Waiter", "Manager", "Owner"];

const UPI = [
  { id: "u1", amt: "₹1,848", sub: "T12 · SM/26-27/0416 · 2 min ago" },
  { id: "u2", amt: "₹1,240", sub: "T7 · SM/26-27/0417 · just now" },
  { id: "u3", amt: "₹584", sub: "T21 · SM/26-27/0418 · just now" },
];

const STATIONS: [string, number, number, number][] = [
  ["Kitchen", 4, 6, 3],
  ["Tandoor", 5, 7, 2],
  ["Grill", 2, 3, 2],
  ["Bar", 3, 2, 4],
  ["Dessert", 1, 2, 1],
];
const MAX = 8;

// GST maths checks out: CGST = SGST = 2.5% of taxable.
// Row 1 is the ₹1,848 UPI payment (u1); confirming it marks the invoice paid.
const INVOICES = [
  ["SM/26-27/0416", "T12", "7", "₹1,760.00", "₹44.00", "₹44.00", "₹1,848.00", "UPI", "confirm"],
  ["SM/26-27/0415", "T4", "4", "₹920.00", "₹23.00", "₹23.00", "₹966.00", "Cash", "paid"],
  ["SM/26-27/0414", "T9", "9", "₹2,480.00", "₹62.00", "₹62.00", "₹2,604.00", "Card", "paid"],
  ["SM/26-27/0413", "T15", "11", "₹3,120.00", "₹78.00", "₹78.00", "₹3,276.00", "UPI, split 3", "paid"],
  ["SM/26-27/0412", "T2", "3", "₹640.00", "₹16.00", "₹16.00", "₹672.00", "UPI", "paid"],
];

const card = "card rounded-[22px] border border-(--line) bg-(--surface) p-6";
const inner = "rounded-[16px] border border-(--line) bg-(--bg)";
const h2 = "brico m-0 text-[21px] font-bold";

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Pulse({ color, fast }: { color: string; fast?: boolean }) {
  return (
    <span aria-hidden="true" className="relative inline-block size-2 flex-none">
      <span className={`${fast ? "ping-fast" : "ping"} absolute inset-0 rounded-full`} style={{ background: color }} />
      <span className="absolute inset-0 rounded-full" style={{ background: color }} />
    </span>
  );
}

export function DemoDashboard() {
  const { theme, toggle } = useTheme("dark");
  const [nav, setNav] = useState("Overview");
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  const [confirmed, setConfirmed] = useState<Record<string, boolean>>({});

  const navButton = (n: NavItem) => {
    const on = nav === n.name;
    return (
      <li key={n.name}>
        <button
          type="button"
          onClick={() => setNav(n.name)}
          aria-current={on ? "page" : undefined}
          className={`navi flex min-h-[42px] w-full cursor-pointer items-center gap-3 rounded-[11px] px-3 text-left text-[15px] font-medium ${
            on ? "bg-(--surface2) text-(--fg)" : "bg-transparent text-(--muted)"
          }`}
        >
          <Icon d={n.d} />
          <span className="flex-1">{n.name}</span>
          {n.badge && (
            <span className="min-w-[22px] rounded-full bg-(--accent) px-[7px] py-px text-center text-[12px] font-bold text-(--onAccent)">
              <span className="sr-only">, </span>
              {n.badge}
              <span className="sr-only"> new</span>
            </span>
          )}
        </button>
      </li>
    );
  };

  const groupLabel = "px-3 pb-1.5 text-[11px] font-bold tracking-[.12em] text-(--muted) uppercase";

  return (
    <div className="flex flex-wrap">
      <aside className="flex max-w-full flex-[1_1_252px] flex-col gap-[22px] border-r border-(--line) bg-(--surface) px-4 py-[22px]">
        <Link href="/" className="brico flex items-center gap-2.5 px-2 text-[19px] font-extrabold">
          <BrandMark size={30} ink="#17181C" />
          Smart Menu
        </Link>
        <button
          type="button"
          className="flex cursor-pointer items-center gap-3 rounded-[14px] border border-(--line) bg-(--bg) p-3 text-left text-(--fg)"
          aria-label="Outlet: Saffron House, Indiranagar outlet. Switch outlet"
        >
          <span className="brico grid size-9 place-items-center rounded-[10px] bg-(--surface2) font-extrabold text-(--accentText)">SH</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-bold">Saffron House</span>
            <span className="block text-[12px] text-(--muted)">Indiranagar outlet</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m7 15 5 5 5-5M7 9l5-5 5 5" />
          </svg>
        </button>
        <nav aria-label="Main" className="flex flex-col gap-0.5">
          <h2 className={groupLabel}>Live</h2>
          <ul className="flex flex-col gap-0.5">{NAV_LIVE.map(navButton)}</ul>
          <h2 className={`${groupLabel} pt-4`}>Business</h2>
          <ul className="flex flex-col gap-0.5">{NAV_BIZ.map(navButton)}</ul>
        </nav>
        <div className="mt-auto rounded-[16px] bg-(--ink) p-4 text-[#F3F0EA]">
          <div className="flex items-center gap-2 text-[13px] text-[#B4B3BA]">
            <Pulse color="#2F9E63" />
            Dinner shift · live
          </div>
          <div className="brico mt-1.5 text-[18px] font-bold">7 staff signed in</div>
          <div className="mt-1 text-[13px] text-[#B4B3BA]">4 waiters · 2 chefs · 1 manager</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-[999_1_560px] flex-col">
        <header className="pad flex flex-wrap items-center gap-4 border-b border-(--line) bg-(--navBg) px-8 py-[18px]">
          <div className="mr-auto">
            <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.02em]">{nav}</h1>
            <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-(--muted)">
              Thursday, 10 December · Ground floor and terrace
              <span className="rounded-full border border-(--line) px-2 py-px text-[11px] font-bold tracking-[.04em] uppercase">
                Demo · sample data
              </span>
            </div>
          </div>
          <label className="hide-sm flex h-11 w-[280px] items-center gap-2.5 rounded-[12px] border border-(--line) bg-(--surface) px-3.5 text-(--muted)">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="sr-only">Search</span>
            <input
              type="search"
              placeholder="Search tables, dishes, invoices"
              className="min-w-0 flex-1 border-0 bg-transparent text-[14px] text-(--fg) outline-none placeholder:text-(--muted)"
            />
          </label>
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="grid size-11 cursor-pointer place-items-center rounded-[12px] border border-(--line) bg-(--surface) text-(--fg)"
          >
            <ThemeIcon theme={theme} />
          </button>
          <button
            type="button"
            aria-label="Notifications, 3 new"
            className="relative grid size-11 cursor-pointer place-items-center rounded-[12px] border border-(--line) bg-(--surface) text-(--fg)"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
            <span className="absolute top-[9px] right-2.5 size-[9px] rounded-full border-2 border-(--surface) bg-(--accent)" />
          </button>
          <div className="flex items-center gap-2.5 pl-1.5">
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-(--accent) text-[14px] font-bold text-(--onAccent)">
              AK
            </span>
            <span className="hide-sm leading-tight">
              <span className="block text-[14px] font-bold">Arjun Kapoor</span>
              <span className="block text-[12px] text-(--muted)">Owner</span>
            </span>
            <span className="sr-only">Signed in as Arjun Kapoor, Owner</span>
          </div>
        </header>

        <main id="main" className="pad flex flex-col gap-[22px] px-8 pt-7 pb-10">
          {/* KPIs */}
          <div className="kpis grid grid-cols-4 gap-[18px]">
            <div className="lift up rounded-[20px] border border-(--line) bg-(--surface) p-5">
              <div className="text-[13px] text-(--muted)">Sales today</div>
              <div className="flex items-end justify-between gap-2.5">
                <div>
                  <div className="brico mt-1 text-[30px] font-extrabold">₹48,260</div>
                  <div className="text-[13px] font-semibold text-(--okText)">+12% vs last Thursday</div>
                </div>
                <svg width="64" height="34" viewBox="0 0 96 44" fill="none" aria-hidden="true" className="flex-none">
                  <polyline className="draw" points="2,38 14,32 26,34 38,24 50,26 62,16 74,18 86,8 94,6" stroke="#FF7A2F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            <div className="lift up rounded-[20px] border border-(--line) bg-(--surface) p-5 [animation-delay:.06s]">
              <div className="text-[13px] text-(--muted)">Tables occupied</div>
              <div className="brico mt-1 text-[30px] font-extrabold">
                14 <span className="text-[18px] text-(--muted)">/ 22</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-[8px] bg-(--surface2)">
                <div className="h-full w-[64%] rounded-[8px] bg-(--accent)" />
              </div>
            </div>
            <div className="lift up rounded-[20px] border border-(--line) bg-(--surface) p-5 [animation-delay:.12s]">
              <div className="text-[13px] text-(--muted)">Avg. ticket to ready</div>
              <div className="brico mt-1 text-[30px] font-extrabold">11 min</div>
              <div className="text-[13px] text-(--muted)">Slowest: Tandoor, 16 min</div>
            </div>
            <div className="lift up rounded-[20px] border border-(--line) bg-(--surface) p-5 [animation-delay:.18s]">
              <div className="text-[13px] text-(--muted)">Guest rating today</div>
              <div className="brico mt-1 flex items-center gap-2 text-[30px] font-extrabold">
                4.7
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#FF7A2F" aria-label="out of 5 stars" role="img">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </div>
              <div className="text-[13px] text-(--muted)">38 ratings · 21 sent to Google</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-[22px]">
            {/* Live floor */}
            <section className={`${card} up min-w-0 flex-[2_1_560px] [animation-delay:.1s]`} aria-labelledby="floor-h">
              <div className="flex flex-wrap items-center gap-3">
                <h2 id="floor-h" className={`${h2} mr-auto`}>
                  Live floor
                </h2>
                <div className="flex gap-1 rounded-[12px] bg-(--surface2) p-1 text-[13px] font-semibold">
                  <span className="rounded-[9px] bg-(--surface) px-3 py-1.5 shadow-[0_1px_2px_var(--shadow)]">Ground floor</span>
                  <span className="px-3 py-1.5 text-(--muted)">Terrace</span>
                  <span className="px-3 py-1.5 text-(--muted)">Private dining</span>
                </div>
              </div>
              <ul className="tiles mt-[18px] grid grid-cols-6 gap-2.5">
                {TABLES.map(([n, s, sub]) => {
                  const st = STATUS[s];
                  return (
                    <li
                      key={n}
                      className="lift flex min-h-[92px] flex-col rounded-[16px] border bg-(--bg) p-3"
                      style={{ borderColor: st.live ? st.c : "var(--line)" }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="brico text-[20px] font-extrabold">{n}</span>
                        {st.live ? (
                          <Pulse color={st.c} fast />
                        ) : (
                          <span aria-hidden="true" className="size-[9px] rounded-full" style={{ background: st.c }} />
                        )}
                      </div>
                      <div className="mt-auto text-[12px] font-bold" style={{ color: st.tc }}>
                        {st.label}
                      </div>
                      <div className="text-[12px] text-(--muted)">{sub}</div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 flex flex-wrap gap-x-[18px] gap-y-2 text-[12px] text-(--muted)" aria-hidden="true">
                {(Object.keys(STATUS) as Status[]).map((k) => (
                  <span key={k} className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: STATUS[k].c }} />
                    {STATUS[k].label}
                  </span>
                ))}
              </div>
            </section>

            {/* Live calls */}
            <section className={`${card} up min-w-0 flex-[1_1_320px] [animation-delay:.16s]`} aria-labelledby="calls-h">
              <div className="flex items-center justify-between gap-3">
                <h2 id="calls-h" className={h2}>
                  Live calls
                </h2>
                <span className="text-[13px] text-(--muted)">Waiter → Manager → Owner</span>
              </div>
              <ul className="mt-3.5 flex flex-col gap-2.5">
                {CALLS.map((c) => {
                  const done = accepted[c.id];
                  return (
                    <li key={c.id} className={`${inner} flex items-center gap-3 p-3.5`}>
                      <span className="brico grid size-[42px] flex-none place-items-center rounded-[12px] bg-(--surface2) font-extrabold">{c.table}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between gap-2">
                          <b className="text-[14px]">{c.kind}</b>
                          <span className="text-[12px] font-bold" style={{ color: c.hot ? "var(--accentText)" : "var(--muted)" }}>
                            {c.time}
                          </span>
                        </div>
                        <div className="text-[12px] text-(--muted)">{c.who}</div>
                        <div className="mt-1.5 flex gap-1" role="img" aria-label={`Escalation: at ${LEVELS[c.lvl - 1]}`}>
                          {[0, 1, 2].map((i) => (
                            <span
                              key={i}
                              className="h-1 flex-1 rounded-[4px]"
                              style={{ background: i < c.lvl - 1 ? "var(--muted)" : i === c.lvl - 1 ? "#FF7A2F" : "var(--surface2)" }}
                            />
                          ))}
                        </div>
                      </div>
                      {done ? (
                        <span role="status" className="flex-none rounded-[10px] bg-(--okBg) px-2.5 py-[7px] text-[13px] font-bold text-(--okText)">
                          Accepted
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAccepted((a) => ({ ...a, [c.id]: true }))}
                          aria-label={`Accept ${c.kind.toLowerCase()} call from ${c.table}`}
                          className="min-h-9 flex-none cursor-pointer rounded-[10px] bg-(--accent) px-3 text-[13px] font-bold text-(--onAccent)"
                        >
                          Accept
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <div className="flex flex-wrap gap-[22px]">
            {/* Kitchen stations */}
            <section className={`${card} up min-w-0 flex-[2_1_560px] [animation-delay:.2s]`} aria-labelledby="kitchen-h">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="kitchen-h" className={h2}>
                  Kitchen stations
                </h2>
                <span className="flex gap-3.5 text-[12px] text-(--muted)" aria-hidden="true">
                  <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[2px] bg-(--muted)" />New</span>
                  <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[2px] bg-[#FF7A2F]" />Preparing</span>
                  <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[2px] bg-[#2F9E63]" />Ready</span>
                </span>
              </div>
              <ul className="stations mt-[18px] grid grid-cols-5 gap-3">
                {STATIONS.map(([name, n, p, r]) => (
                  <li key={name} className={`${inner} p-4`}>
                    <div className="font-bold">{name}</div>
                    <div className="text-[12px] text-(--muted)">{n + p + r} tickets</div>
                    <div className="mt-3.5 flex h-[110px] items-end gap-1.5" role="img" aria-label={`${n} new, ${p} preparing, ${r} ready`}>
                      <div className="grow-y flex-1 rounded-[6px_6px_2px_2px] bg-(--muted) opacity-55" style={{ height: `${Math.round((n / MAX) * 100)}%` }} />
                      <div className="grow-y flex-1 rounded-[6px_6px_2px_2px] bg-[#FF7A2F] [animation-delay:.1s]" style={{ height: `${Math.round((p / MAX) * 100)}%` }} />
                      <div className="grow-y flex-1 rounded-[6px_6px_2px_2px] bg-[#2F9E63] [animation-delay:.2s]" style={{ height: `${Math.round((r / MAX) * 100)}%` }} />
                    </div>
                    <div aria-hidden="true" className="mt-2 flex justify-between text-[12px] font-bold">
                      <span>{n}</span>
                      <span>{p}</span>
                      <span>{r}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* UPI to confirm */}
            <section className={`${card} up min-w-0 flex-[1_1_320px] [animation-delay:.24s]`} aria-labelledby="upi-h">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="upi-h" className={h2}>
                  UPI to confirm
                </h2>
                <span className="text-[13px] text-(--muted)">Paid to [yourname]@upi</span>
              </div>
              <ul className="mt-3.5 flex flex-col gap-2.5">
                {UPI.map((u) => (
                  <li key={u.id} className={`${inner} flex items-center gap-3 p-3.5`}>
                    <div className="min-w-0 flex-1">
                      <div className="brico text-[19px] font-extrabold">{u.amt}</div>
                      <div className="text-[12px] text-(--muted)">{u.sub}</div>
                    </div>
                    {confirmed[u.id] ? (
                      <span role="status" className="inline-flex items-center gap-1.5 rounded-[10px] bg-(--okBg) px-3 py-2 text-[13px] font-bold text-(--okText)">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                        Received
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmed((c) => ({ ...c, [u.id]: true }))}
                        aria-label={`Confirm UPI payment of ${u.amt}`}
                        className="min-h-[38px] cursor-pointer rounded-[10px] bg-(--ok) px-3.5 text-[13px] font-bold text-white"
                      >
                        Confirm
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-3.5 text-[12px] text-(--muted)">No payment gateway: staff confirm each UPI payment.</p>
            </section>
          </div>

          {/* Recent GST invoices */}
          <section className={`${card} up [animation-delay:.28s]`} aria-labelledby="inv-h">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="inv-h" className={`${h2} mr-auto`}>
                Recent GST invoices
              </h2>
              <span className="text-[13px] text-(--muted)">GSTIN [YOUR GSTIN] · FSSAI [YOUR FSSAI]</span>
              <button type="button" className="min-h-[38px] cursor-pointer rounded-[10px] border border-(--line) bg-(--bg) px-3.5 text-[13px] font-semibold text-(--fg)">
                Export
              </button>
            </div>
            <div className="mt-4 overflow-x-auto rounded-[16px] border border-(--line)" tabIndex={0} role="region" aria-labelledby="inv-h">
              <table className="t">
                <thead>
                  <tr>
                    <th scope="col" className="w-[17%]">Invoice</th>
                    <th scope="col" className="w-[8%]">Table</th>
                    <th scope="col" className="w-[7%]">Items</th>
                    <th scope="col" className="num w-[12%]">Taxable</th>
                    <th scope="col" className="num w-[10%]">CGST 2.5%</th>
                    <th scope="col" className="num w-[10%]">SGST 2.5%</th>
                    <th scope="col" className="num w-[12%]">Total</th>
                    <th scope="col" className="w-[10%]">Paid by</th>
                    <th scope="col" className="w-[14%]">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {INVOICES.map(([no, table, items, taxable, cgst, sgst, total, paid, status]) => (
                    <tr key={no}>
                      <th scope="row" className="font-semibold">{no}</th>
                      <td>{table}</td>
                      <td>{items}</td>
                      <td className="num">{taxable}</td>
                      <td className="num">{cgst}</td>
                      <td className="num">{sgst}</td>
                      <td className="num font-bold">{total}</td>
                      <td>{paid}</td>
                      <td>
                        {status === "confirm" && !confirmed.u1 ? (
                          <span className="rounded-full bg-(--warnBg) px-2.5 py-1 text-[12px] font-bold text-(--warnText)">To confirm</span>
                        ) : (
                          <span className="rounded-full bg-(--okBg) px-2.5 py-1 text-[12px] font-bold text-(--okText)">Paid</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
