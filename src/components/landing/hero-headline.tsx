"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { QrPill } from "./qr-pill";

/*
 * Hero headline with two rotating word slots that swap together:
 * "Every [table] [in sync,] / first scan [QR] to final bill."
 * Every pair describes something Smart Menu actually does.
 *
 * Swap: the old pair fades out sliding down; the new pair rises in from below
 * (the gradient word only fades). Each slot stacks all its words in one grid
 * cell, so it keeps the width of its longest word and the line never jumps.
 * Screen readers get one stable sentence; reduced motion shows the first pair.
 */
const PAIRS: [string, string][] = [
  ["table", "in sync,"],
  ["order", "tracked,"],
  ["call", "answered,"],
  ["bill", "GST-ready,"],
];

const CYCLE = 4100; // ms between swaps
const OUT = 550; // fade-out before the words change

type Phase = "shown" | "out" | "enter";

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeReduce(onChange: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function Slot({
  words,
  active,
  phase,
  className = "",
  slide,
  align,
}: {
  words: string[];
  active: number;
  phase: Phase;
  className?: string;
  slide: boolean;
  align: "end" | "start";
}) {
  return (
    <span className={`swap-slot to-${align}`}>
      {words.map((word, i) => (
        <span
          key={word}
          className={i === active ? `swap-word ${slide ? "swap-slide" : ""} is-${phase} ${className}` : `swap-ghost ${className}`}
        >
          {word}
        </span>
      ))}
    </span>
  );
}

export function HeroHeadline() {
  const reduce = useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE).matches, () => false);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("shown");

  useEffect(() => {
    if (reduce) return;
    const timers: number[] = [];
    const tick = window.setInterval(() => {
      setPhase("out");
      timers.push(
        window.setTimeout(() => {
          setIndex((i) => (i + 1) % PAIRS.length);
          setPhase("enter"); // jump below, invisible, without transition…
          timers.push(window.setTimeout(() => setPhase("shown"), 40)); // …then rise in
        }, OUT),
      );
    }, CYCLE);
    return () => {
      window.clearInterval(tick);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [reduce]);

  const active = reduce ? 0 : index;
  const shown: Phase = reduce ? "shown" : phase;

  return (
    <h1 className="brico mt-5 text-[clamp(42px,5.8vw,84px)] leading-[1.08] font-extrabold tracking-[-0.045em]">
      <span className="sr-only">Every table in sync, first scan to final bill.</span>
      <span aria-hidden="true">
        Every <Slot words={PAIRS.map((p) => p[0])} active={active} phase={shown} slide align="end" />{" "}
        <Slot words={PAIRS.map((p) => p[1])} active={active} phase={shown} slide={false} align="start" className="it grad pr-[.06em]" />
        <br />
        first scan <QrPill /> to <span className="it grad">final bill.</span>
      </span>
    </h1>
  );
}
