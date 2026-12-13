"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import {
  BellRing,
  ChevronRight,
  Download,
  Droplets,
  HandPlatter,
  ReceiptText,
  Sparkles,
  Star,
  UserRoundCog,
  Utensils,
  WandSparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { DietMark, Logo } from "@/components/brand";
import { addToCart, cartCount, cartTotal, needsOptions, optionSummary, setQty, toOrderLines, type CartLine } from "@/components/menu/cart";
import { ItemOptionsDialog, QtyStepper } from "@/components/menu/item-options";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Dialog } from "@/components/ui/overlay";
import { Spinner } from "@/components/ui/spinner";
import { ApiError, errorMessage, idempotencyKey } from "@/lib/api-client";
import { guestApi, qk } from "@/lib/endpoints";
import { money, moneyExact, REQUEST_LABEL, REQUEST_STATUS_LABEL, WEEKDAYS } from "@/lib/format";
import type { GuestBootstrap, Invoice, Item, Offer, RequestType } from "@/lib/types";
import { useOnChange } from "@/lib/hooks";

type Tab = "menu" | "order" | "bill";

export function GuestTable({ token }: { token: string }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: qk.guest(token),
    queryFn: () => guestApi.bootstrap(token),
    refetchInterval: 20_000,
    retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
  });

  // Live updates for this table only: the API joins the socket to the table's
  // room after checking the QR token.
  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, {
      auth: { kind: "guest", token },
      transports: ["websocket", "polling"],
    });
    const refresh = () => void queryClient.invalidateQueries({ queryKey: qk.guest(token) });
    socket.on("session.updated", refresh);
    socket.on("request.updated", refresh);
    socket.on("invoice.updated", refresh);
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [token, queryClient]);

  if (query.isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper">
        <Spinner className="size-6 text-leaf-700" label="Loading the menu" />
      </div>
    );
  }
  if (query.isError) {
    const inactive = query.error instanceof ApiError && (query.error.status === 401 || query.error.status === 403);
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-paper px-8 text-center">
        <Logo className="h-7" />
        <h1 className="display text-2xl font-semibold">{inactive ? "This QR code isn’t active" : "Couldn’t load the menu"}</h1>
        <p className="max-w-xs text-sm text-ink-muted">
          {inactive
            ? "It may have been replaced with a new one. Ask a staff member for help."
            : errorMessage(query.error)}
        </p>
        {!inactive && (
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Try again
          </Button>
        )}
      </div>
    );
  }
  return <GuestExperience token={token} data={query.data} />;
}

function GuestExperience({ token, data }: { token: string; data: GuestBootstrap }) {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: qk.guest(token) });
  const [tab, setTab] = useState<Tab>("menu");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [picking, setPicking] = useState<Item | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [calling, setCalling] = useState(false);
  const traditional = data.outlet.menuSkin === "traditional";
  const canOrder = data.serviceStyle === "modern";
  const lines = data.session?.lines.filter((line) => line.status !== "void") ?? [];
  const openRequests = data.requests.filter((row) => row.status !== "done");
  const unpaid = data.invoices.filter((invoice) => invoice.status === "issued");

  function add(item: Item) {
    if (needsOptions(item)) setPicking(item);
    else {
      setCart((current) => addToCart(current, { item, modifierIds: [], qty: 1, notes: "" }));
      toast.success(`${item.nameEn} added`, { id: `add-${item.id}`, duration: 1200 });
    }
  }

  return (
    <div className="min-h-dvh bg-paper pb-32">
      <header className="bg-[#14121C] px-5 pb-6 pt-5 text-white">
        <div className="mx-auto max-w-2xl">
          <p className="text-sm text-leaf-100/80">
            {data.table.sectionName} · Table {data.table.name}
          </p>
          <h1 className="display mt-1 text-3xl font-semibold">{data.outlet.name}</h1>
          {!canOrder && (
            <p className="mt-3 rounded-md bg-white/10 px-3 py-2 text-sm text-leaf-50">
              Your waiter takes the order here. Browse the menu, then tap Call waiter.
            </p>
          )}
          {openRequests.length > 0 && (
            <ul className="mt-3 space-y-1.5" aria-live="polite">
              {openRequests.map((row) => (
                <li key={row.id} className="flex items-center justify-between rounded-md bg-leaf-900 px-3 py-2 text-sm font-semibold text-on-brand">
                  <span className="font-medium">{REQUEST_LABEL[row.type]}</span>
                  <span>
                    {row.status === "accepted" && row.acceptedByName ? `${row.acceptedByName} is coming` : REQUEST_STATUS_LABEL[row.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <nav className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur" aria-label="Table">
        <div className="mx-auto flex max-w-2xl" role="tablist">
          {(
            [
              ["menu", "Menu", null],
              ["order", "Your order", lines.length || null],
              ["bill", "Bill", unpaid.length || null],
            ] as const
          ).map(([value, label, count]) => (
            <button
              key={value}
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={clsx(
                "relative flex-1 py-3 text-sm font-medium",
                tab === value ? "text-ink" : "text-ink-subtle",
              )}
            >
              {label}
              {count ? <span className="tabular ml-1.5 rounded-full bg-leaf-900 px-1.5 py-0.5 text-2xs font-semibold text-on-brand">{count}</span> : null}
              {tab === value && <motion.span layoutId="guest-tab" className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-leaf-900" />}
            </button>
          ))}
        </div>
      </nav>

      <main id="main" className="mx-auto max-w-2xl px-4 pt-4">
        {tab === "menu" && <MenuTab data={data} traditional={traditional} canOrder={canOrder} cart={cart} onAdd={add} />}
        {tab === "order" && <OrderTab data={data} />}
        {tab === "bill" && <BillTab token={token} data={data} onChange={refresh} />}
      </main>

      {/* Bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl gap-3">
          <Button variant="secondary" size="lg" icon={<BellRing className="size-4" />} onClick={() => setCalling(true)} className={cart.length ? "" : "flex-1"}>
            Call staff
          </Button>
          {canOrder && cart.length > 0 && (
            <Button size="lg" className="flex-1" onClick={() => setCheckout(true)}>
              Review order · <span className="tabular">{cartCount(cart)}</span> · <span className="tabular">{money(cartTotal(cart))}</span>
            </Button>
          )}
        </div>
      </div>

      <ItemOptionsDialog item={picking} onClose={() => setPicking(null)} showHindi={traditional} onAdd={(line) => setCart((current) => addToCart(current, line))} />
      <CallSheet token={token} open={calling} onClose={() => setCalling(false)} onSent={refresh} />
      <CheckoutDialog
        token={token}
        data={data}
        open={checkout}
        cart={cart}
        setCart={setCart}
        onClose={() => setCheckout(false)}
        onPlaced={() => {
          setCart([]);
          setCheckout(false);
          setTab("order");
          refresh();
        }}
      />
    </div>
  );
}

function offerText(offer: Offer) {
  const value = offer.type === "flat" ? `${money(offer.value)} off` : `${offer.value}% off`;
  const when = offer.happyHour?.start
    ? ` · ${offer.happyHour.days.length ? offer.happyHour.days.map((d) => WEEKDAYS[d]).join(", ") : "Daily"} ${offer.happyHour.start}–${offer.happyHour.end}`
    : "";
  const min = offer.minBill ? ` · on bills over ${money(offer.minBill)}` : "";
  return `${value}${min}${when}`;
}

function MenuTab({
  data,
  traditional,
  canOrder,
  cart,
  onAdd,
}: {
  data: GuestBootstrap;
  traditional: boolean;
  canOrder: boolean;
  cart: CartLine[];
  onAdd: (item: Item) => void;
}) {
  const [diet, setDiet] = useState<"all" | "veg">("all");
  const categories = data.menu.categories.filter((category) =>
    data.menu.items.some((item) => item.categoryId === category.id && (diet === "all" || item.veg === "veg")),
  );
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const inCart = (id: string) => cart.filter((line) => line.item.id === id).reduce((sum, line) => sum + line.qty, 0);

  if (!data.menu.items.length) {
    return <p className="py-16 text-center text-sm text-ink-muted">The menu isn’t ready yet. Ask a staff member.</p>;
  }

  return (
    <>
      {data.offers.length > 0 && (
        <ul className="mb-4 space-y-2">
          {data.offers.map((offer) => (
            <li key={offer.id} className="flex items-start gap-3 rounded-md bg-leaf-50 px-4 py-3 text-sm ring-1 ring-leaf-100">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-leaf-700" />
              <span>
                <span className="font-semibold">{offer.name}</span>
                <span className="block text-xs text-ink-muted">{offerText(offer)}. Ask staff to apply it to your bill.</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="sticky top-[45px] z-10 -mx-4 mb-2 flex gap-2 overflow-x-auto bg-paper px-4 py-2 scrollbar-none">
        <button
          type="button"
          aria-pressed={diet === "veg"}
          onClick={() => setDiet(diet === "veg" ? "all" : "veg")}
          className={clsx(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm",
            diet === "veg" ? "border-leaf-700 bg-leaf-50 text-leaf-800" : "border-line-strong text-ink-muted",
          )}
        >
          <DietMark veg="veg" /> Veg only
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => sectionRefs.current[category.id]?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="shrink-0 rounded-full border border-line-strong px-3 py-1 text-sm text-ink-muted hover:text-ink"
          >
            {traditional && category.nameHi ? <span lang="hi">{category.nameHi}</span> : category.nameEn}
          </button>
        ))}
      </div>
      {categories.map((category) => {
        const items = data.menu.items.filter((item) => item.categoryId === category.id && (diet === "all" || item.veg === "veg"));
        return (
          <section key={category.id} ref={(node) => void (sectionRefs.current[category.id] = node)} className="scroll-mt-28 pt-4">
            <h2 className="display mb-2 text-xl font-semibold">
              {traditional && category.nameHi ? (
                <>
                  <span lang="hi">{category.nameHi}</span> <span className="text-base font-normal text-ink-subtle">{category.nameEn}</span>
                </>
              ) : (
                category.nameEn
              )}
            </h2>
            <ul className="divide-y divide-line">
              {items.map((item) => {
                const count = inCart(item.id);
                return (
                  <li key={item.id} className="flex gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2">
                        <DietMark veg={item.veg} />
                        {item.spice > 0 && <span className="text-xs text-chili-600" aria-label={`Spice level ${item.spice} of 3`}>{"🌶".repeat(item.spice)}</span>}
                      </p>
                      <h3 className={clsx("mt-1 font-semibold", item.soldOut && "text-ink-subtle")}>
                        {traditional && item.nameHi ? (
                          <>
                            <span lang="hi" className="block">{item.nameHi}</span>
                            <span className="text-sm font-normal text-ink-muted">{item.nameEn}</span>
                          </>
                        ) : (
                          item.nameEn
                        )}
                      </h3>
                      <p className="tabular mt-0.5 text-sm">
                        {money(item.price)}
                        {item.variants.length > 0 && <span className="text-ink-subtle"> onwards</span>}
                      </p>
                      {(traditional ? item.descriptionHi || item.descriptionEn : item.descriptionEn) && (
                        <p className="mt-1 line-clamp-2 text-sm text-ink-muted" lang={traditional && item.descriptionHi ? "hi" : undefined}>
                          {traditional ? item.descriptionHi || item.descriptionEn : item.descriptionEn}
                        </p>
                      )}
                      {item.allergens.length > 0 && <p className="mt-1 text-xs text-ink-subtle">Contains {item.allergens.join(", ")}</p>}
                    </div>
                    <div className="flex w-28 shrink-0 flex-col items-center gap-2">
                      {item.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element -- outlet-supplied external URL
                        <img src={item.imageUrl} alt="" loading="lazy" className="aspect-square w-28 rounded-md object-cover" />
                      )}
                      {item.soldOut ? (
                        <span className="text-xs font-medium text-chili-600">Sold out</span>
                      ) : canOrder ? (
                        <Button size="sm" variant={count ? "primary" : "secondary"} className={clsx("w-24", item.imageUrl && "-mt-6 shadow-float")} onClick={() => onAdd(item)}>
                          {count ? `Add · ${count}` : "Add"}
                        </Button>
                      ) : null}
                      {canOrder && needsOptions(item) && !item.soldOut && <span className="text-2xs text-ink-subtle">Options</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <p className="py-8 text-center text-xs text-ink-subtle">
        Prices are before GST unless the bill says otherwise.
        {data.outlet.fssai && ` FSSAI ${data.outlet.fssai}.`}
      </p>
    </>
  );
}

function OrderTab({ data }: { data: GuestBootstrap }) {
  const lines = data.session?.lines.filter((line) => line.status !== "void") ?? [];
  if (!lines.length) {
    return (
      <div className="py-16 text-center">
        <Utensils className="mx-auto size-8 text-ink-subtle" />
        <p className="mt-3 text-sm text-ink-muted">Nothing ordered at this table yet.</p>
      </div>
    );
  }
  const cooking = lines.filter((line) => line.status === "fired").length;
  return (
    <>
      <p className="mb-3 text-sm text-ink-muted" aria-live="polite">
        {cooking ? `${cooking} ${cooking === 1 ? "dish is" : "dishes are"} being prepared.` : "Everything has been served. Enjoy!"}
      </p>
      <ul className="divide-y divide-line rounded-lg bg-surface ring-1 ring-line">
        {lines.map((line) => (
          <li key={line.id} className="flex items-start gap-3 px-4 py-3">
            <span className="tabular w-7 text-sm font-semibold">{line.qty}×</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{line.name}</p>
              {(line.modifierNames.length > 0 || line.guestLabel) && (
                <p className="text-xs text-ink-subtle">{[line.modifierNames.join(", "), line.guestLabel].filter(Boolean).join(" · ")}</p>
              )}
            </div>
            <span
              className={clsx(
                "rounded-full px-2 py-0.5 text-xs font-medium",
                line.status === "served" ? "bg-leaf-50 text-leaf-800" : "bg-amber-100 text-amber-800",
              )}
            >
              {line.status === "served" ? "Served" : "Preparing"}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

const CALLS: { type: RequestType; icon: React.ComponentType<{ className?: string }> }[] = [
  { type: "call_waiter", icon: HandPlatter },
  { type: "water", icon: Droplets },
  { type: "cutlery", icon: Utensils },
  { type: "cleanup", icon: WandSparkles },
  { type: "bill", icon: ReceiptText },
  { type: "call_manager", icon: UserRoundCog },
];

function CallSheet({ token, open, onClose, onSent }: { token: string; open: boolean; onClose: () => void; onSent: () => void }) {
  const [sending, setSending] = useState<RequestType | null>(null);
  async function send(type: RequestType) {
    setSending(type);
    try {
      await guestApi.call(token, type);
      toast.success(type === "bill" ? "Bill requested. Staff will bring it." : "Staff notified");
      onSent();
      onClose();
    } catch (error) {
      toast.error(error instanceof ApiError && error.status === 429 ? "Already asked. Staff are on their way." : errorMessage(error));
    } finally {
      setSending(null);
    }
  }
  return (
    <Dialog open={open} onClose={onClose} title="What do you need?" size="sm">
      <div className="grid grid-cols-2 gap-3">
        {CALLS.map(({ type, icon: Icon }) => (
          <button
            key={type}
            type="button"
            disabled={Boolean(sending)}
            onClick={() => void send(type)}
            className="flex flex-col items-center gap-2 rounded-lg border border-line-strong px-3 py-4 text-sm font-medium transition-colors hover:border-leaf-700 hover:bg-leaf-50 disabled:opacity-50"
          >
            {sending === type ? <Spinner className="size-5" /> : <Icon className="size-5 text-leaf-700" />}
            {REQUEST_LABEL[type]}
          </button>
        ))}
      </div>
    </Dialog>
  );
}

function CheckoutDialog({
  token,
  data,
  open,
  cart,
  setCart,
  onClose,
  onPlaced,
}: {
  token: string;
  data: GuestBootstrap;
  open: boolean;
  cart: CartLine[];
  setCart: React.Dispatch<React.SetStateAction<CartLine[]>>;
  onClose: () => void;
  onPlaced: () => void;
}) {
  const needsOtp = data.outlet.requireOrderOtp;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState<"code" | "order" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useOnChange(open, (isOpen) => {
    if (isOpen) setError(null);
  });
  useEffect(() => {
    if (open && cart.length === 0) onClose();
  }, [open, cart.length, onClose]);

  async function sendCode() {
    setError(null);
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Enter a 10-digit phone number");
      return;
    }
    setBusy("code");
    try {
      const result = await guestApi.otp(token, phone, "order");
      setCodeSent(true);
      toast.success(`Code sent to ${result.phone}`);
      if (result.devOtp) setCode(result.devOtp);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function place() {
    setError(null);
    if (needsOtp && (!codeSent || code.length < 4)) {
      setError("Enter the code sent to your phone");
      return;
    }
    setBusy("order");
    try {
      await guestApi.order(token, {
        lines: toOrderLines(cart, name),
        guestLabel: name.trim() || undefined,
        phone: needsOtp ? phone : undefined,
        otp: needsOtp ? code : undefined,
      });
      toast.success("Order sent to the kitchen");
      onPlaced();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      title="Your order"
      description={`Table ${data.table.name}`}
      footer={
        <Button size="lg" className="w-full" loading={busy === "order"} onClick={() => void place()}>
          Place order · <span className="tabular">{money(cartTotal(cart))}</span>
        </Button>
      }
    >
      <div className="space-y-5">
        <ul className="divide-y divide-line">
          {cart.map((line) => (
            <li key={line.key} className="flex items-center gap-3 py-3">
              <DietMark veg={line.item.veg} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{line.item.nameEn}</p>
                {optionSummary(line) && <p className="text-xs text-ink-subtle">{optionSummary(line)}</p>}
                {line.notes && <p className="text-xs italic text-ink-muted">“{line.notes}”</p>}
              </div>
              <QtyStepper size="sm" value={line.qty} onChange={(qty) => setCart((current) => setQty(current, line.key, qty))} label={line.item.nameEn} />
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-subtle">GST is added on the bill where applicable.</p>
        <Field label="Your name" hint="Optional. Helps when splitting the bill.">
          {(props) => <Input {...props} maxLength={40} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        {needsOtp && (
          <div className="space-y-3 rounded-md bg-paper p-4">
            <p className="text-sm font-medium">This restaurant confirms orders with a phone code.</p>
            <div className="flex gap-2">
              <Input aria-label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={15} />
              <Button variant="secondary" loading={busy === "code"} onClick={() => void sendCode()}>
                {codeSent ? "Resend" : "Send code"}
              </Button>
            </div>
            {codeSent && (
              <Input aria-label="Code" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} maxLength={8} />
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-md bg-chili-50 px-3 py-2 text-sm text-chili-700">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}

function upiLink(outletName: string, upiId: string, amount: number, note: string) {
  const params = new URLSearchParams({ pa: upiId, pn: outletName, am: amount.toFixed(2), cu: "INR", tn: note });
  return `upi://pay?${params.toString()}`;
}

function BillTab({ token, data, onChange }: { token: string; data: GuestBootstrap; onChange: () => void }) {
  const [paying, setPaying] = useState<Invoice | null>(null);
  const [joining, setJoining] = useState(false);
  const [rating, setRating] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  async function pdf(invoice: Invoice) {
    setDownloading(invoice.id);
    try {
      await guestApi.downloadPdf(token, invoice.id, invoice.number);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="space-y-4">
      {data.invoices.length === 0 ? (
        <div className="py-12 text-center">
          <ReceiptText className="mx-auto size-8 text-ink-subtle" />
          <p className="mt-3 text-sm text-ink-muted">No bill yet. Tap Call staff → Bill please when you’re ready.</p>
        </div>
      ) : (
        data.invoices.map((invoice) => (
          <article key={invoice.id} className="perforated bg-[#fffdf6] px-5 pb-7 pt-7 shadow-ticket">
            <header className="flex items-baseline justify-between border-b border-dashed border-ink/25 pb-2">
              <h2 className="display text-lg font-bold">{invoice.number}</h2>
              <span className={clsx("text-xs font-medium", invoice.status === "paid" ? "text-leaf-700" : "text-amber-800")}>
                {invoice.status === "paid" ? "Paid" : invoice.status === "refunded" ? "Refunded" : "To pay"}
              </span>
            </header>
            <ul className="tabular space-y-1 py-3 text-sm">
              {invoice.lines.map((line) => (
                <li key={line.lineId} className="flex justify-between gap-3">
                  <span className="font-sans">
                    {line.qty}× {line.name}
                  </span>
                  <span>{moneyExact(line.gross)}</span>
                </li>
              ))}
            </ul>
            <dl className="tabular space-y-1 border-t border-dashed border-ink/25 pt-2 text-sm">
              <div className="flex justify-between text-ink-muted">
                <dt>GST included above</dt>
                <dd>{moneyExact(invoice.tax)}</dd>
              </div>
              {invoice.discount > 0 && (
                <div className="flex justify-between text-ink-muted">
                  <dt>Discount (included above)</dt>
                  <dd>{moneyExact(invoice.discount)}</dd>
                </div>
              )}
              {invoice.loyalty > 0 && (
                <div className="flex justify-between text-ink-muted">
                  <dt>Points used</dt>
                  <dd>− {moneyExact(invoice.loyalty)}</dd>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-semibold">
                <dt>Total</dt>
                <dd>{moneyExact(invoice.total)}</dd>
              </div>
              {invoice.splitPeople > 1 && (
                <p className="text-xs text-ink-subtle">About {money(invoice.total / invoice.splitPeople)} each for {invoice.splitPeople} people</p>
              )}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {invoice.status === "issued" && data.outlet.upiId && (
                <Button className="flex-1" onClick={() => setPaying(invoice)}>
                  Pay by UPI
                </Button>
              )}
              <Button variant="secondary" icon={<Download className="size-4" />} loading={downloading === invoice.id} onClick={() => void pdf(invoice)}>
                Invoice PDF
              </Button>
            </div>
            {invoice.status === "issued" && !data.outlet.upiId && (
              <p className="mt-3 text-xs text-ink-muted">Pay at the counter by cash or card.</p>
            )}
          </article>
        ))
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {data.session && !data.session.loyaltyAccountId && (
          <button type="button" onClick={() => setJoining(true)} className="flex items-center justify-between rounded-lg bg-surface px-4 py-4 text-left ring-1 ring-line hover:ring-leaf-700">
            <span>
              <span className="block text-sm font-semibold">Join and earn points</span>
              <span className="block text-xs text-ink-muted">
                1 point per {money(data.outlet.loyaltyRupeesPerPoint)} paid, worth {money(data.outlet.pointValue)} each
              </span>
            </span>
            <ChevronRight className="size-4 text-ink-subtle" />
          </button>
        )}
        {data.session?.loyaltyAccountId && (
          <p className="rounded-lg bg-leaf-50 px-4 py-4 text-sm text-leaf-800">
            You’re earning points on this visit ({data.session.phoneMasked}). Ask staff to redeem them on your bill.
          </p>
        )}
        <button type="button" onClick={() => setRating(true)} className="flex items-center justify-between rounded-lg bg-surface px-4 py-4 text-left ring-1 ring-line hover:ring-leaf-700">
          <span>
            <span className="block text-sm font-semibold">Rate your visit</span>
            <span className="block text-xs text-ink-muted">Tell {data.outlet.name} how it went</span>
          </span>
          <Star className="size-4 text-amber-600" />
        </button>
      </div>
      {data.outlet.gstin && <p className="text-center text-xs text-ink-subtle">GSTIN {data.outlet.gstin}</p>}

      <UpiDialog token={token} data={data} invoice={paying} onClose={() => setPaying(null)} onClaimed={onChange} />
      <LoyaltyDialog token={token} open={joining} onClose={() => setJoining(false)} onJoined={onChange} />
      <RatingDialog token={token} open={rating} onClose={() => setRating(false)} />
    </div>
  );
}

function UpiDialog({
  token,
  data,
  invoice,
  onClose,
  onClaimed,
}: {
  token: string;
  data: GuestBootstrap;
  invoice: Invoice | null;
  onClose: () => void;
  onClaimed: () => void;
}) {
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(idempotencyKey);
  useOnChange(invoice?.id, () => {
    setReference("");
    setKey(idempotencyKey());
  });
  if (!invoice) return <Dialog open={false} onClose={onClose} title="" />;

  async function claim() {
    if (!invoice) return;
    setBusy(true);
    try {
      await guestApi.pay(token, { invoiceId: invoice.id, amount: invoice.total, reference: reference.trim() || undefined, idempotencyKey: key });
      toast.success("Thanks! Staff will confirm your payment.");
      onClaimed();
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onClose={busy ? () => undefined : onClose}
      title={`Pay ${moneyExact(invoice.total)}`}
      description={`To ${data.outlet.name} (${data.outlet.upiId})`}
      size="sm"
      footer={
        <Button className="w-full" variant="secondary" loading={busy} onClick={() => void claim()}>
          I’ve paid
        </Button>
      }
    >
      <div className="space-y-4">
        <a
          href={upiLink(data.outlet.name, data.outlet.upiId, invoice.total, invoice.number)}
          className="flex h-12 w-full items-center justify-center rounded-md bg-leaf-900 text-base font-semibold text-on-brand hover:bg-leaf-800"
        >
          Open UPI app
        </a>
        <p className="text-xs text-ink-muted">
          On a computer? Pay {data.outlet.upiId} from your phone’s UPI app, using {invoice.number} as the note.
        </p>
        <Field label="UPI reference" hint="Optional. The 12-digit UTR helps staff find your payment.">
          {(props) => <Input {...props} inputMode="numeric" maxLength={80} value={reference} onChange={(e) => setReference(e.target.value)} />}
        </Field>
      </div>
    </Dialog>
  );
}

function LoyaltyDialog({ token, open, onClose, onJoined }: { token: string; open: boolean; onClose: () => void; onJoined: () => void }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  useOnChange(open, (isOpen) => {
    if (isOpen) {
      setCode("");
      setSent(false);
      setJoined(null);
      setError(null);
    }
  });

  async function send() {
    setError(null);
    if (phone.replace(/\D/g, "").length < 10) return setError("Enter a 10-digit phone number");
    setBusy(true);
    try {
      const result = await guestApi.otp(token, phone, "loyalty");
      setSent(true);
      if (result.devOtp) setCode(result.devOtp);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function verify() {
    setError(null);
    setBusy(true);
    try {
      const result = await guestApi.loyalty(token, phone, code);
      setJoined(result.points);
      onJoined();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title="Join and earn points" size="sm">
      <AnimatePresence mode="wait">
        {joined !== null ? (
          <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3 text-center">
            <p className="display text-4xl font-semibold">{joined}</p>
            <p className="text-sm text-ink-muted">points so far. This visit’s points are added when the bill is paid.</p>
            <Button className="w-full" onClick={onClose}>
              Done
            </Button>
          </motion.div>
        ) : (
          <motion.div key="form" className="space-y-4">
            <p className="text-sm text-ink-muted">We’ll text a code to confirm it’s your number. By joining you agree to receive visit updates from this restaurant.</p>
            <div className="flex gap-2">
              <Input aria-label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={15} />
              <Button variant="secondary" loading={busy && !sent} onClick={() => void send()}>
                {sent ? "Resend" : "Send code"}
              </Button>
            </div>
            {sent && (
              <>
                <Input aria-label="Code" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} maxLength={8} />
                <Button className="w-full" loading={busy} disabled={code.length < 4} onClick={() => void verify()}>
                  Join
                </Button>
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-chili-600">
                {error}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </Dialog>
  );
}

function RatingDialog({ token, open, onClose }: { token: string; open: boolean; onClose: () => void }) {
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useOnChange(open, (isOpen) => {
    if (isOpen) {
      setScore(0);
      setComment("");
      setDone(false);
      setReview(null);
    }
  });
  async function submit() {
    setBusy(true);
    try {
      const result = await guestApi.rate(token, score, comment.trim() || undefined);
      setReview(result.googleReviewUrl || null);
      setDone(true);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={done ? "Thank you" : "How was your visit?"}
      size="sm"
      footer={
        done ? (
          <Button onClick={onClose}>Close</Button>
        ) : (
          <Button loading={busy} disabled={!score} onClick={() => void submit()}>
            Send rating
          </Button>
        )
      }
    >
      {done ? (
        <div className="space-y-3 text-sm">
          <p className="text-ink-muted">Your rating has been shared with the team.</p>
          {review && (
            <a href={review} target="_blank" rel="noopener noreferrer" className="inline-flex font-medium text-leaf-700 underline-offset-4 hover:underline">
              Leave a Google review too
            </a>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-center gap-2" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" role="radio" aria-checked={score === value} aria-label={`${value} star${value > 1 ? "s" : ""}`} onClick={() => setScore(value)}>
                <Star className={clsx("size-9 transition-colors", value <= score ? "fill-amber-500 text-amber-500" : "text-line-strong")} />
              </button>
            ))}
          </div>
          <Field label="Anything to add?">
            {(props) => <Textarea {...props} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} />}
          </Field>
        </div>
      )}
    </Dialog>
  );
}
