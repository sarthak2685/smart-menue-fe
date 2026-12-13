"use client";

import { CalendarCheck2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ColumnChart, RankBars } from "@/components/charts/bar-chart";
import { CanAccess, RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, ErrorState, PageHeader, Stat } from "@/components/ui/data";
import { Field, Input, Segmented } from "@/components/ui/field";
import { ConfirmDialog, Dialog } from "@/components/ui/overlay";
import { Skeleton } from "@/components/ui/spinner";
import { reportsApi } from "@/lib/endpoints";
import { dateOnly, istDay, minutes, money, number, seconds, shiftDate, todayIst } from "@/lib/format";
import { useAction, useOffers, useOverview } from "@/lib/queries";
import type { DayCloseResult } from "@/lib/types";

export default function ReportsPage() {
  return (
    <RequirePermission capability="reports.view">
      <Reports />
    </RequirePermission>
  );
}

type Preset = "today" | "yesterday" | "7d" | "30d" | "custom";

function Reports() {
  const today = todayIst();
  const [preset, setPreset] = useState<Preset>("today");
  const [customFrom, setCustomFrom] = useState(shiftDate(today, -6));
  const [customTo, setCustomTo] = useState(today);
  const [closing, setClosing] = useState(false);
  const [closed, setClosed] = useState<DayCloseResult | null>(null);

  const range = useMemo(() => {
    switch (preset) {
      case "today":
        return { ...istDay(today), label: `Today, ${dateOnly(new Date())}` };
      case "yesterday": {
        const day = shiftDate(today, -1);
        return { ...istDay(day), label: `Yesterday, ${dateOnly(istDay(day).from)}` };
      }
      case "7d":
        return { from: istDay(shiftDate(today, -6)).from, to: istDay(today).to, label: "Last 7 days" };
      case "30d":
        return { from: istDay(shiftDate(today, -29)).from, to: istDay(today).to, label: "Last 30 days" };
      default:
        return { from: istDay(customFrom).from, to: istDay(customTo).to, label: `${dateOnly(istDay(customFrom).from)} – ${dateOnly(istDay(customTo).from)}` };
    }
  }, [preset, today, customFrom, customTo]);

  const customInvalid = preset === "custom" && customFrom > customTo;
  const overview = useOverview(customInvalid ? undefined : range.from, customInvalid ? undefined : range.to);
  const offers = useOffers();
  const closeDay = useAction(() => reportsApi.closeDay(), {
    invalidate: [["reports"]],
    onSuccess: (result) => {
      setClosing(false);
      setClosed(result);
    },
  });

  const data = overview.data;
  const offerName = (id: string) => offers.data?.find((offer) => offer.id === id)?.name ?? "Removed offer";
  const hourly = (data?.hourly ?? []).map((row) => ({
    key: String(row.hour),
    label: `${row.hour % 12 || 12}${row.hour < 12 ? "a" : "p"}`,
    value: row.total,
  }));

  return (
    <>
      <PageHeader
        title="Reports"
        description="Built from issued invoices, payments, kitchen tickets and guest calls. Void invoices are excluded from sales."
        actions={
          <CanAccess capability="reports.dayClose">
            <Button variant="secondary" icon={<CalendarCheck2 className="size-4" />} onClick={() => setClosing(true)}>
              Close today
            </Button>
          </CanAccess>
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Segmented
          label="Period"
          value={preset}
          onChange={setPreset}
          options={[
            { value: "today", label: "Today" },
            { value: "yesterday", label: "Yesterday" },
            { value: "7d", label: "7 days" },
            { value: "30d", label: "30 days" },
            { value: "custom", label: "Custom" },
          ]}
        />
        {preset === "custom" && (
          <div className="flex gap-2">
            <Field label="From">{(props) => <Input {...props} type="date" value={customFrom} max={customTo} onChange={(e) => setCustomFrom(e.target.value)} />}</Field>
            <Field label="To" error={customInvalid ? "Before start" : undefined}>
              {(props) => <Input {...props} type="date" value={customTo} min={customFrom} max={today} onChange={(e) => setCustomTo(e.target.value)} />}
            </Field>
          </div>
        )}
      </div>
      <p className="mb-3 text-sm font-medium text-ink-muted">{range.label}</p>

      {overview.isError ? (
        <Card>
          <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-4 [&>*]:bg-surface">
            {overview.isPending || !data ? (
              Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="space-y-2 px-5 py-4">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-7 w-24" />
                </div>
              ))
            ) : (
              <>
                <Stat label="Sales" value={money(data.sales)} hint="After discounts and points" />
                <Stat label="Bills" value={number(data.bills)} hint={data.bills ? `Avg ${money(data.sales / data.bills)}` : undefined} />
                <Stat label="GST collected" value={money(data.tax)} />
                <Stat label="Discounts given" value={money(data.discounts)} />
              </>
            )}
          </Card>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader title="Sales by hour of day" description="All days in the period combined, IST" />
              <div className="px-4 py-5 sm:px-5">
                {overview.isPending ? <Skeleton className="h-44 w-full" /> : <ColumnChart data={hourly} format={money} caption="Sales by hour of day" />}
              </div>
            </Card>
            <Card>
              <CardHeader title="Service speed" description="Averages across the period" />
              <dl className="divide-y divide-line">
                <Metric label="Call answered" value={seconds(data?.avgCallSeconds ?? null)} hint="Guest call to accept" />
                <Metric label="Kitchen time" value={seconds(data?.avgKitchenSeconds ?? null)} hint="Ticket fired to ready" />
                <Metric label="Table turn" value={minutes(data?.avgTurnMinutes ?? null)} hint="Seated to closed" />
                <Metric label="Voided invoices" value={number(data?.voids ?? 0)} />
                <Metric label="Refunds" value={money(data?.refunds ?? 0)} />
              </dl>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Best sellers" description="Top 8 dishes by quantity" />
              <div className="px-4 py-5 sm:px-5">
                {data?.topItems.length ? (
                  <RankBars caption="Best sellers" rows={data.topItems.map((row) => ({ label: row.name, value: row.qty, detail: money(row.amount) }))} format={(v) => `${v} sold`} />
                ) : (
                  <p className="py-6 text-center text-sm text-ink-subtle">No bills in this period.</p>
                )}
              </div>
            </Card>
            <Card>
              <CardHeader title="Loyalty and offers" />
              <dl className="divide-y divide-line">
                <Metric label="Members (all time)" value={number(data?.loyalty.accounts ?? 0)} />
                <Metric label="Points earned" value={number(data?.loyalty.earned ?? 0)} />
                <Metric label="Points redeemed" value={number(data?.loyalty.redeemed ?? 0)} />
                {(data?.offers ?? []).map((row) => (
                  <Metric key={row.id} label={offerName(row.id)} value={`${number(row.uses)} uses`} />
                ))}
              </dl>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={closing}
        onClose={() => setClosing(false)}
        title="Close today’s books?"
        description="Saves a snapshot of today’s totals that won’t change later. You can only close a day once; service can carry on afterwards."
        confirmLabel="Close the day"
        tone="primary"
        pending={closeDay.isPending}
        onConfirm={() => closeDay.mutate(undefined)}
      />
      <Dialog
        open={Boolean(closed)}
        onClose={() => setClosed(null)}
        title={closed?.alreadyClosed ? `${closed.day} was already closed` : `Closed ${closed?.day ?? ""}`}
        description={closed?.alreadyClosed ? "This is the snapshot saved earlier." : "Snapshot saved."}
        size="sm"
        footer={<Button onClick={() => setClosed(null)}>Done</Button>}
      >
        {closed && (
          <dl className="divide-y divide-line rounded-md border border-line">
            <Metric label="Sales" value={money(closed.snapshot.sales)} />
            <Metric label="Bills" value={number(closed.snapshot.bills)} />
            <Metric label="GST" value={money(closed.snapshot.tax)} />
            <Metric label="Discounts" value={money(closed.snapshot.discounts)} />
            <Metric label="Refunds" value={money(closed.snapshot.refunds)} />
          </dl>
        )}
      </Dialog>
    </>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
      <dt>
        {label}
        {hint && <span className="block text-xs text-ink-subtle">{hint}</span>}
      </dt>
      <dd className="tabular font-semibold">{value}</dd>
    </div>
  );
}
