/*
 * Live device stage under the hero: guest phone → kitchen display → bill → waiter phone.
 * A fixed 1180×560 composition (positions are the design's), scaled with CSS zoom
 * by .stage breakpoints in landing.css. It's an illustration, so it's exposed to
 * assistive tech as one image with a description.
 */

const CALLS = ["Water", "Waiter", "Cutlery", "Cleaning", "Bill", "Manager"];

const phone =
  "absolute flex w-[250px] h-[500px] flex-col overflow-hidden rounded-[40px] border-[9px] border-(--device) bg-(--surface) text-left shadow-[0_40px_80px_-40px_var(--shadow)]";
const ticket = "rounded-[12px] bg-(--bg) p-2.5";
const colHead = "text-[11px] font-bold tracking-[.08em] text-(--muted)";
const tag = "absolute rounded-full px-2.5 py-1 text-[12px] font-bold";

export function DeviceStage() {
  return (
    <div
      className="stage relative h-[560px] w-[1180px] flex-none"
      role="img"
      aria-label="A guest's order from table 7 travels to the tandoor kitchen display, the waiter's phone is told when food is ready, and the GST bill of ₹1,218 is paid by UPI and confirmed by staff."
    >
      <svg width="1180" height="560" viewBox="0 0 1180 560" fill="none" aria-hidden="true" className="absolute inset-0">
        <path className="dash" d="M262 190 C 300 190, 296 140, 336 140" stroke="#FF7A2F" strokeWidth="2" strokeDasharray="6 6" />
        <path className="dash" d="M844 140 C 884 140, 880 190, 918 190" stroke="#2F9E63" strokeWidth="2" strokeDasharray="6 6" />
        <path className="dash" d="M262 440 C 300 440, 300 470, 336 470" stroke="#8B7CF6" strokeWidth="2" strokeDasharray="6 6" />
        <circle className="motion-dot" r="6" fill="#FF7A2F">
          <animateMotion dur="2.4s" repeatCount="indefinite" path="M262 190 C 300 190, 296 140, 336 140" />
        </circle>
        <circle className="motion-dot" r="6" fill="#2F9E63">
          <animateMotion dur="2.4s" begin="1.2s" repeatCount="indefinite" path="M844 140 C 884 140, 880 190, 918 190" />
        </circle>
        <circle className="motion-dot" r="6" fill="#8B7CF6">
          <animateMotion dur="2.4s" begin=".6s" repeatCount="indefinite" path="M262 440 C 300 440, 300 470, 336 470" />
        </circle>
      </svg>

      {/* Guest phone */}
      <div className={`${phone} top-[30px] left-[12px]`}>
        <div className="flex items-center justify-between px-4 pt-5 pb-2.5">
          <div>
            <div className="text-[10px] tracking-[.08em] text-(--muted) uppercase">Guest · Table 7</div>
            <div className="brico text-[17px] font-bold">Saffron House</div>
          </div>
          <span className="deva rounded-[8px] border border-(--line) px-2 py-[3px] text-[12px]">हिं</span>
        </div>
        <div className="mx-3.5 my-1 flex items-center gap-2.5 rounded-[16px] bg-(--okBg) p-3.5">
          <span className="grid size-8 flex-none place-items-center rounded-full bg-[#2F9E63] text-white">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <div>
            <div className="text-[13px] font-bold">Order sent</div>
            <div className="text-[11px] text-(--muted)">To kitchen and tandoor</div>
          </div>
        </div>
        <div className="flex flex-col gap-2 px-4 py-2 text-[12px]">
          <div className="flex justify-between"><span>2× Paneer Tikka</span><b>₹640</b></div>
          <div className="flex justify-between"><span>3× Butter naan</span><b>₹180</b></div>
          <div className="flex justify-between"><span>1× Dal makhani · less spicy</span><b>₹340</b></div>
        </div>
        <div className="mt-auto px-3.5 pt-3 pb-1 text-[11px] font-bold tracking-[.08em] text-(--muted) uppercase">Call for</div>
        <div className="grid grid-cols-3 gap-1.5 px-3.5 text-center text-[11px] font-semibold">
          {CALLS.map((call, i) => (
            <span key={call} className={`rounded-[10px] py-2 ${i === 0 ? "bg-(--accent) text-[#14121C]" : "bg-(--surface2)"}`}>
              {call}
            </span>
          ))}
        </div>
        <div className="mx-3.5 mt-3 mb-4 rounded-[14px] bg-(--fg) p-3 text-center text-[13px] font-bold text-(--bg)">Pay ₹1,218 by UPI</div>
      </div>

      {/* Kitchen display */}
      <div className="absolute top-[10px] left-[336px] h-[330px] w-[508px] overflow-hidden rounded-[22px] border-[9px] border-(--device) bg-(--surface) text-left shadow-[0_40px_80px_-40px_var(--shadow)]">
        <div className="flex items-center justify-between border-b border-(--line) px-4 py-3">
          <b className="brico text-[15px]">Kitchen display · Tandoor</b>
          <span className="flex items-center gap-1.5 text-[12px] text-(--muted)">
            <span className="size-[7px] rounded-full bg-[#2F9E63]" />
            Live
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2.5 p-3 text-[12px]">
          <div className="flex flex-col gap-2">
            <div className={colHead}>NEW · 2</div>
            <div className={`${ticket} slidein border border-[#FF7A2F]`}>
              <b>T7 · KOT 219</b>
              <div className="text-(--muted)">3× Butter naan</div>
              <div className="mt-1 font-bold text-(--accentText)">just now</div>
            </div>
            <div className={`${ticket} border border-(--line)`}>
              <b>T15 · KOT 218</b>
              <div className="text-(--muted)">2× Tandoori roti</div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className={colHead}>PREPARING · 2</div>
            <div className={`${ticket} border border-(--line)`}>
              <b>T7 · KOT 217</b>
              <div className="text-(--muted)">2× Paneer Tikka</div>
              <div className="mt-2 h-1 overflow-hidden rounded-[4px] bg-(--surface2)">
                <div className="fillx-loop h-full bg-[#FF7A2F]" />
              </div>
            </div>
            <div className={`${ticket} border border-(--line)`}>
              <b>T2 · KOT 216</b>
              <div className="text-(--muted)">Chicken tikka</div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className={colHead}>READY · 1</div>
            <div className="rounded-[12px] border border-[#2F9E63] bg-(--okBg) p-2.5">
              <b>T4 · KOT 214</b>
              <div className="text-(--muted)">2× Butter naan</div>
              <div className="mt-1 font-bold text-(--okText)">Waiter told</div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute top-[340px] left-[560px] h-6 w-[60px] bg-(--device)" />

      {/* Bill */}
      <div className="absolute top-[380px] left-[336px] flex h-[160px] w-[508px] gap-5 rounded-[22px] border border-(--line) bg-(--surface) px-5 py-[18px] text-left shadow-[0_30px_60px_-36px_var(--shadow)]">
        <div className="flex flex-1 flex-col gap-[5px] font-mono text-[12px]">
          <div className="flex justify-between font-bold"><span>SM/26-27/0417</span><span>T7</span></div>
          <div className="flex justify-between text-(--muted)"><span>Taxable</span><span>₹1,160.00</span></div>
          <div className="flex justify-between text-(--muted)"><span>CGST 2.5% · SGST 2.5%</span><span>₹58.00</span></div>
          <div className="flex justify-between border-t border-dashed border-(--line) pt-[5px] font-bold"><span>Total</span><span>₹1,218.00</span></div>
        </div>
        <div className="flex w-[150px] flex-col items-center justify-center gap-1 rounded-[16px] bg-(--okBg)">
          <div className="text-[11px] text-(--muted)">UPI to your ID</div>
          <div className="brico text-[22px] font-extrabold">₹1,218</div>
          <div className="text-[12px] font-bold text-(--okText)">Staff confirmed ✓</div>
        </div>
      </div>

      {/* Waiter phone */}
      <div className={`${phone} top-[30px] left-[918px]`}>
        <div className="px-4 pt-5 pb-2.5">
          <div className="text-[10px] tracking-[.08em] text-(--muted) uppercase">Waiter · Ground floor</div>
          <div className="brico text-[17px] font-bold">Ravi&apos;s tables</div>
        </div>
        <div className="flex flex-col gap-2 px-3 text-[12px]">
          <div className="slidein rounded-[14px] border border-[#2F9E63] bg-(--okBg) p-3 [animation-delay:1.4s]">
            <div className="flex justify-between"><b>T4 · Food ready</b><span className="font-bold text-(--okText)">now</span></div>
            <div className="text-(--muted)">2× Butter naan · Tandoor</div>
            <div className="mt-2 rounded-[9px] bg-[#2F9E63] p-[7px] text-center font-bold text-white">Mark served</div>
          </div>
          <div className="rounded-[14px] border border-[#FF7A2F] bg-(--bg) p-3">
            <div className="flex justify-between"><b>T7 · Water</b><span className="font-bold text-(--accentText)">0:12</span></div>
            <div className="text-(--muted)">Accept, or it moves to the manager</div>
            <div className="mt-2 rounded-[9px] bg-(--accent) p-[7px] text-center font-bold text-[#14121C]">Accept</div>
          </div>
          <div className="rounded-[14px] border border-(--line) bg-(--bg) p-3">
            <b>T9 · Bill</b>
            <div className="text-(--muted)">Split in 2 · UPI</div>
          </div>
        </div>
        <div className="mt-auto flex justify-around border-t border-(--line) px-4 pt-3 pb-4 text-[10px] text-(--muted)">
          <span className="font-bold text-(--fg)">Calls</span>
          <span>Tables</span>
          <span>Orders</span>
        </div>
      </div>

      <span className={`${tag} top-[120px] left-[262px] bg-[#FF7A2F] text-[#14121C]`}>Order</span>
      <span className={`${tag} top-[120px] left-[852px] bg-[#2F9E63] text-white`}>Ready</span>
      <span className={`${tag} top-[480px] left-[268px] bg-[#8B7CF6] text-[#14121C]`}>UPI</span>
    </div>
  );
}
