"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Segmented, Select } from "@/components/ui/field";
import { Dialog } from "@/components/ui/overlay";
import { billingApi, qk } from "@/lib/endpoints";
import { money } from "@/lib/format";
import { useAction, useOffers } from "@/lib/queries";
import type { TableSession } from "@/lib/types";
import { useOnChange } from "@/lib/hooks";

type DiscountMode = "none" | "offer" | "manual";

/** Estimated bill before discounts, using the same tax rules as the API. */
function estimate(session: TableSession, lineIds: string[]) {
  let net = 0;
  let tax = 0;
  for (const line of session.lines) {
    if (!lineIds.includes(line.id)) continue;
    const base = line.unitPrice * line.qty;
    const rate = line.taxRate / 100;
    const lineNet = line.taxMode === "inclusive" ? base / (1 + rate) : base;
    net += lineNet;
    tax += line.taxMode === "inclusive" ? base - lineNet : base * rate;
  }
  return { net: Math.round(net * 100) / 100, tax: Math.round(tax * 100) / 100 };
}

/**
 * Issue a GST invoice for some or all unbilled lines. The API prices the bill,
 * applies the offer or discount, redeems points and numbers the invoice; this
 * dialog only collects the choices and mirrors the API's rules:
 * an offer OR a manual discount (never both), a reason for any manual discount,
 * points only when the guest has joined loyalty at the table.
 */
export function IssueBillDialog({ session, open, onClose }: { session: TableSession; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const offers = useOffers();
  const billable = useMemo(() => session.lines.filter((line) => line.status !== "void" && !line.invoiceId), [session.lines]);
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<DiscountMode>("none");
  const [offerId, setOfferId] = useState("");
  const [discount, setDiscount] = useState("");
  const [reason, setReason] = useState("");
  const [points, setPoints] = useState("");
  const [split, setSplit] = useState("1");
  const [tried, setTried] = useState(false);

  // Reset only when the dialog opens, so a live refresh of the session
  // doesn't wipe what the manager has already picked.
  useOnChange(open, (isOpen) => {
    if (isOpen) {
      setSelected(billable.map((line) => line.id));
      setMode("none");
      setOfferId("");
      setDiscount("");
      setReason("");
      setPoints("");
      setSplit("1");
      setTried(false);
    }
  });

  const issue = useAction(billingApi.issue, {
    success: (invoice) => `Invoice ${invoice.number} issued`,
    invalidate: [qk.sessions, qk.session(session.id), qk.invoices, qk.live],
    onSuccess: (invoice) => {
      onClose();
      router.push(`/app/invoices/${invoice.id}`);
    },
  });

  const { net, tax } = estimate(session, selected);
  const discountValue = Number(discount);
  const errors = {
    lines: selected.length === 0 ? "Choose at least one item to bill" : undefined,
    offer: mode === "offer" && !offerId ? "Choose an offer" : undefined,
    discount:
      mode === "manual" && (!discount || Number.isNaN(discountValue) || discountValue <= 0)
        ? "Enter a discount amount in rupees"
        : mode === "manual" && discountValue > net
          ? "Discount can’t be more than the bill before tax"
          : undefined,
    reason: mode === "manual" && !reason.trim() ? "A discount needs a reason" : undefined,
    points: points && (!Number.isInteger(Number(points)) || Number(points) < 0) ? "Use a whole number of points" : undefined,
    split: !Number.isInteger(Number(split)) || Number(split) < 1 || Number(split) > 50 ? "Split between 1 and 50 people" : undefined,
  };
  const invalid = Object.values(errors).some(Boolean);

  function submit() {
    setTried(true);
    if (invalid) return;
    issue.mutate({
      sessionId: session.id,
      lineIds: selected.length === billable.length ? undefined : selected,
      offerId: mode === "offer" ? offerId : undefined,
      discount: mode === "manual" ? discountValue : undefined,
      discountReason: mode === "manual" ? reason.trim() : undefined,
      loyaltyPoints: points ? Number(points) : undefined,
      splitPeople: Number(split) > 1 ? Number(split) : undefined,
    });
  }

  const activeOffers = (offers.data ?? []).filter((offer) => offer.active);

  return (
    <Dialog
      open={open}
      onClose={issue.isPending ? () => undefined : onClose}
      title={`Bill ${session.tableName}`}
      description="Creates a numbered GST invoice. Billed items can’t be voided afterwards."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={issue.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={issue.isPending}>
            Issue invoice
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <fieldset>
          <legend className="mb-2 flex w-full items-center justify-between text-sm font-semibold">
            Items on this bill
            <button
              type="button"
              className="text-xs font-normal text-leaf-700 hover:underline"
              onClick={() => setSelected(selected.length === billable.length ? [] : billable.map((line) => line.id))}
            >
              {selected.length === billable.length ? "Clear all" : "Select all"}
            </button>
          </legend>
          <ul className="max-h-56 divide-y divide-line overflow-y-auto rounded-md border border-line">
            {billable.map((line) => (
              <li key={line.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    className="accent-leaf-700"
                    checked={selected.includes(line.id)}
                    onChange={(event) =>
                      setSelected((current) =>
                        event.target.checked ? [...current, line.id] : current.filter((id) => id !== line.id),
                      )
                    }
                  />
                  <span className="tabular w-6 text-ink-muted">{line.qty}×</span>
                  <span className="flex-1">
                    {line.name}
                    {line.guestLabel && <span className="ml-2 text-xs text-ink-subtle">{line.guestLabel}</span>}
                  </span>
                  <span className="tabular text-ink-muted">{money(line.unitPrice * line.qty)}</span>
                </label>
              </li>
            ))}
          </ul>
          {tried && errors.lines && <p className="mt-1.5 text-xs text-chili-600">{errors.lines}</p>}
          <p className="mt-2 text-xs text-ink-subtle">
            Bill some items now and the rest later to split by guest.
          </p>
        </fieldset>

        <div className="space-y-3">
          <p className="text-sm font-semibold">Discount</p>
          <Segmented
            label="Discount"
            value={mode}
            onChange={setMode}
            options={[
              { value: "none", label: "None" },
              { value: "offer", label: "Apply an offer" },
              { value: "manual", label: "Manual discount" },
            ]}
          />
          {mode === "offer" && (
            <Field
              label="Offer"
              required
              error={tried ? errors.offer : undefined}
              hint={activeOffers.length === 0 ? "No active offers. Create one under Offers." : "The API checks the minimum bill, hours and per-guest limit."}
            >
              {(props) => (
                <Select {...props} value={offerId} onChange={(event) => setOfferId(event.target.value)}>
                  <option value="">Choose an offer</option>
                  {activeOffers.map((offer) => (
                    <option key={offer.id} value={offer.id}>
                      {offer.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          {mode === "manual" && (
            <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
              <Field label="Amount (₹)" required error={tried ? errors.discount : undefined}>
                {(props) => (
                  <Input {...props} type="number" min={0} step="0.01" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
                )}
              </Field>
              <Field label="Reason" required error={tried ? errors.reason : undefined} hint="Saved to the activity log.">
                {(props) => <Input {...props} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Regular guest, late order" />}
              </Field>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Redeem loyalty points"
            error={tried ? errors.points : undefined}
            hint={session.loyaltyAccountId ? `Guest ${session.phoneMasked} joined loyalty at this table.` : "Available once the guest joins loyalty from the table page."}
          >
            {(props) => (
              <Input
                {...props}
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={points}
                disabled={!session.loyaltyAccountId}
                onChange={(e) => setPoints(e.target.value)}
              />
            )}
          </Field>
          <Field label="Split between" error={tried ? errors.split : undefined} hint="Shows each person’s share on the invoice.">
            {(props) => <Input {...props} type="number" min={1} max={50} step={1} inputMode="numeric" value={split} onChange={(e) => setSplit(e.target.value)} />}
          </Field>
        </div>

        <dl className="space-y-1.5 rounded-md bg-paper px-4 py-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-muted">Items before tax</dt>
            <dd className="tabular">{money(net)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">GST</dt>
            <dd className="tabular">{money(tax)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-1.5 font-semibold">
            <dt>Estimate before discounts</dt>
            <dd className="tabular">{money(net + tax)}</dd>
          </div>
          <p className="pt-1 text-xs text-ink-subtle">The invoice shows the final total after discounts and points.</p>
        </dl>
      </div>
    </Dialog>
  );
}
