"use client";

import { Gift, Plus } from "lucide-react";
import { useState } from "react";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, ListSkeleton, PageHeader } from "@/components/ui/data";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Dialog } from "@/components/ui/overlay";
import { offersApi, qk } from "@/lib/endpoints";
import { money, WEEKDAYS } from "@/lib/format";
import { useAction, useCatalog, useOffers } from "@/lib/queries";
import type { Offer, OfferInput } from "@/lib/types";
import { useOnChange } from "@/lib/hooks";

export default function OffersPage() {
  return (
    <RequirePermission capability="offers.manage">
      <Offers />
    </RequirePermission>
  );
}

function describe(offer: Offer, itemName?: string) {
  const what =
    offer.type === "percent"
      ? `${offer.value}% off the bill`
      : offer.type === "flat"
        ? `${money(offer.value)} off the bill`
        : `${offer.value}% off one ${itemName ?? "item"}`;
  const parts = [what];
  if (offer.minBill > 0) parts.push(`on bills over ${money(offer.minBill)}`);
  if (offer.happyHour?.start) {
    const days = offer.happyHour.days.length ? offer.happyHour.days.map((d) => WEEKDAYS[d]).join(", ") : "every day";
    parts.push(`${days}, ${offer.happyHour.start}–${offer.happyHour.end}`);
  }
  parts.push(`${offer.perGuest} use${offer.perGuest === 1 ? "" : "s"} per guest`);
  return parts.join(" · ");
}

function Offers() {
  const offers = useOffers();
  const catalog = useCatalog();
  const [creating, setCreating] = useState(false);
  const toggle = useAction(({ id, active }: { id: string; active: boolean }) => offersApi.setActive(id, active), {
    success: (row) => (row.active ? `${row.name} is live` : `${row.name} paused`),
    invalidate: [qk.offers],
  });
  const itemName = (id: string) => catalog.data?.items.find((item) => item.id === id)?.nameEn;

  return (
    <>
      <PageHeader
        title="Offers"
        description="Live offers show on the guest menu. Staff apply them when issuing a bill; the API checks hours, minimum bill and per-guest limits."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
            New offer
          </Button>
        }
      />
      <Card>
        {offers.isPending ? (
          <ListSkeleton rows={3} />
        ) : offers.isError ? (
          <ErrorState error={offers.error} onRetry={() => void offers.refetch()} />
        ) : offers.data.length === 0 ? (
          <EmptyState
            icon={<Gift className="size-5" />}
            title="No offers yet"
            description="Try a happy-hour discount on weekday afternoons, or a percentage off a signature dish."
            action={<Button onClick={() => setCreating(true)}>Create an offer</Button>}
          />
        ) : (
          <ul className="divide-y divide-line">
            {offers.data.map((offer) => (
              <li key={offer.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium">{offer.name}</p>
                  <p className="mt-0.5 text-xs text-ink-subtle">{describe(offer, itemName(offer.itemId))}</p>
                </div>
                <div className="w-36 shrink-0">
                  <Switch
                    label={offer.active ? "Live" : "Paused"}
                    checked={offer.active}
                    disabled={toggle.isPending && toggle.variables?.id === offer.id}
                    onChange={(active) => toggle.mutate({ id: offer.id, active })}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="mt-4 text-xs text-ink-subtle">Offers can’t be edited once created. Pause one and create a replacement to change it.</p>
      <OfferDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

function OfferDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const catalog = useCatalog();
  const [form, setForm] = useState({
    name: "",
    type: "percent" as Offer["type"],
    value: "",
    itemId: "",
    minBill: "",
    perGuest: "1",
    timed: false,
    days: [] as number[],
    start: "17:00",
    end: "19:00",
  });
  const [tried, setTried] = useState(false);
  useOnChange(open, (isOpen) => {
    if (isOpen) {
      setForm({ name: "", type: "percent", value: "", itemId: "", minBill: "", perGuest: "1", timed: false, days: [], start: "17:00", end: "19:00" });
      setTried(false);
    }
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((current) => ({ ...current, [key]: value }));

  const create = useAction(offersApi.create, { success: (row) => `${row.name} created`, invalidate: [qk.offers], onSuccess: onClose });
  const value = Number(form.value);
  const errors = {
    name: !form.name.trim() ? "Name the offer" : undefined,
    value:
      !form.value || Number.isNaN(value) || value <= 0
        ? "Enter a value"
        : form.type !== "flat" && value > 100
          ? "A percentage can’t exceed 100"
          : undefined,
    itemId: form.type === "item" && !form.itemId ? "Choose the dish" : undefined,
    perGuest: !Number.isInteger(Number(form.perGuest)) || Number(form.perGuest) < 1 || Number(form.perGuest) > 100 ? "1–100" : undefined,
    time: form.timed && (!form.start || !form.end) ? "Set both times" : undefined,
  };

  function submit() {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const body: OfferInput = {
      name: form.name.trim(),
      type: form.type,
      value,
      itemId: form.type === "item" ? form.itemId : undefined,
      minBill: form.minBill ? Number(form.minBill) : undefined,
      perGuest: Number(form.perGuest),
      days: form.timed ? form.days : undefined,
      start: form.timed ? form.start : undefined,
      end: form.timed ? form.end : undefined,
      active: true,
    };
    create.mutate(body);
  }

  return (
    <Dialog
      open={open}
      onClose={create.isPending ? () => undefined : onClose}
      title="New offer"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
            Cancel
          </Button>
          <Button loading={create.isPending} onClick={submit}>
            Create offer
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required error={tried ? errors.name : undefined} hint="Guests see this on the menu.">
          {(props) => <Input {...props} maxLength={80} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Chai-time 20% off" />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" required>
            {(props) => (
              <Select {...props} value={form.type} onChange={(e) => set("type", e.target.value as Offer["type"])}>
                <option value="percent">% off the bill</option>
                <option value="flat">₹ off the bill</option>
                <option value="item">% off one dish</option>
              </Select>
            )}
          </Field>
          <Field label={form.type === "flat" ? "Amount (₹)" : "Percent off"} required error={tried ? errors.value : undefined}>
            {(props) => <Input {...props} type="number" min={0} step="0.01" value={form.value} onChange={(e) => set("value", e.target.value)} />}
          </Field>
        </div>
        {form.type === "item" && (
          <Field label="Dish" required error={tried ? errors.itemId : undefined} hint="Applies to one unit of this dish on the bill.">
            {(props) => (
              <Select {...props} value={form.itemId} onChange={(e) => set("itemId", e.target.value)}>
                <option value="">Choose a dish</option>
                {(catalog.data?.items ?? [])
                  .filter((item) => item.active)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nameEn}
                    </option>
                  ))}
              </Select>
            )}
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Minimum bill (₹)" hint="Before tax. Leave empty for none.">
            {(props) => <Input {...props} type="number" min={0} step="1" value={form.minBill} onChange={(e) => set("minBill", e.target.value)} />}
          </Field>
          <Field label="Uses per guest" required error={tried ? errors.perGuest : undefined} hint="Counted by phone number.">
            {(props) => <Input {...props} type="number" min={1} max={100} step="1" value={form.perGuest} onChange={(e) => set("perGuest", e.target.value)} />}
          </Field>
        </div>
        <div className="rounded-md border border-line p-4">
          <Switch label="Only at certain hours" description="Like a happy hour. Times are IST." checked={form.timed} onChange={(value) => set("timed", value)} />
          {form.timed && (
            <div className="mt-4 space-y-4">
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Days</legend>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS.map((day, index) => {
                    const on = form.days.includes(index);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set("days", on ? form.days.filter((d) => d !== index) : [...form.days, index].sort())}
                        className={on ? "rounded-full bg-leaf-900 px-3 py-1 text-sm font-semibold text-on-brand" : "rounded-full border border-line-strong px-3 py-1 text-sm text-ink-muted"}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs text-ink-subtle">None selected means every day.</p>
              </fieldset>
              <div className="grid grid-cols-2 gap-3">
                <Field label="From" error={tried ? errors.time : undefined}>
                  {(props) => <Input {...props} type="time" value={form.start} onChange={(e) => set("start", e.target.value)} />}
                </Field>
                <Field label="Until">{(props) => <Input {...props} type="time" value={form.end} onChange={(e) => set("end", e.target.value)} />}</Field>
              </div>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
