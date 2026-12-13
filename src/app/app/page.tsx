"use client";

import { BellRing, ChefHat, Clock4, Plus, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ColumnChart, RankBars } from "@/components/charts/bar-chart";
import { useAuth } from "@/components/auth/auth-provider";
import { CallsList } from "@/components/app/calls-list";
import { SessionBadge } from "@/components/app/badges";
import { OrderComposer } from "@/components/menu/order-composer";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, ErrorState, ListSkeleton, PageHeader, Stat } from "@/components/ui/data";
import { Skeleton } from "@/components/ui/spinner";
import { dateOnly, elapsed, money, number, seconds } from "@/lib/format";
import { useCatalog, useLiveCounts, useOverview, useSections, useSessions, useShift, useTickets } from "@/lib/queries";
import { useNow } from "@/lib/hooks";

export default function OverviewPage() {
  const { role } = useAuth();
  if (role === "waiter") return <WaiterOverview />;
  if (role === "chef") return <ChefOverview />;
  return <ManagerOverview />;
}

function ManagerOverview() {
  const { me } = useAuth();
  const live = useLiveCounts();
  const today = useOverview();
  const shift = useShift();

  const hourly = (today.data?.hourly ?? []).map((row) => ({
    key: String(row.hour),
    label: `${row.hour % 12 || 12}${row.hour < 12 ? "a" : "p"}`,
    value: row.total,
  }));

  return (
    <>
      <PageHeader
        title={me?.outlet?.name ?? "Overview"}
        description={`Today, ${dateOnly(new Date())}. Figures cover bills issued since midnight IST.`}
        actions={
          <>
            <LinkButton href="/app/orders" variant="secondary">
              Tables & orders
            </LinkButton>
            <LinkButton href="/app/reports">Reports</LinkButton>
          </>
        }
      />

      {shift.data && !shift.data.id && (
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-amber-400/60 bg-amber-100/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold">No shift is running</p>
            <p className="text-sm text-ink-muted">
              Waiters only see tables and receive calls for sections assigned to them in a shift. Until then, calls go to
              managers.
            </p>
          </div>
          <LinkButton href="/app/shift" variant="primary" size="sm">
            Start shift
          </LinkButton>
        </div>
      )}

      <Card className="mb-6 grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0" aria-label="Right now">
        {live.isPending ? (
          Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="space-y-2 px-5 py-4">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-7 w-12" />
            </div>
          ))
        ) : live.isError ? (
          <div className="sm:col-span-3">
            <ErrorState error={live.error} onRetry={() => void live.refetch()} />
          </div>
        ) : (
          <>
            <Link href="/app/orders" className="hover:bg-surface-2">
              <Stat label="Tables seated now" value={number(live.data.openSessions)} hint="Open or waiting for the bill" />
            </Link>
            <Link href="/app/calls" className="hover:bg-surface-2">
              <Stat
                label="Guest calls waiting"
                value={number(live.data.pendingCalls)}
                tone={live.data.pendingCalls > 0 ? "alert" : undefined}
                hint="Not yet marked done"
              />
            </Link>
            <Link href="/app/kitchen" className="hover:bg-surface-2">
              <Stat label="Tickets in the kitchen" value={number(live.data.kitchenQueue)} hint="New or cooking" />
            </Link>
          </>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Sales today, by hour" description="Bill totals after discounts and loyalty, excluding void bills" />
            <div className="grid grid-cols-2 divide-x divide-line border-b border-line sm:grid-cols-4">
              {today.isPending ? (
                Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="space-y-2 px-5 py-4">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                ))
              ) : today.data ? (
                <>
                  <Stat label="Sales" value={money(today.data.sales)} />
                  <Stat label="Bills" value={number(today.data.bills)} />
                  <Stat label="Avg. cook time" value={seconds(today.data.avgKitchenSeconds)} hint="Ticket to ready" />
                  <Stat label="Avg. call answer" value={seconds(today.data.avgCallSeconds)} hint="Call to accept" />
                </>
              ) : null}
            </div>
            <div className="px-4 py-5 sm:px-5">
              {today.isError ? (
                <ErrorState error={today.error} onRetry={() => void today.refetch()} />
              ) : today.isPending ? (
                <Skeleton className="h-44 w-full" />
              ) : (
                <ColumnChart data={hourly} format={money} caption="Sales today by hour (IST)" />
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Best sellers today" description="By quantity on today’s bills" />
            <div className="px-4 py-5 sm:px-5">
              {today.data && today.data.topItems.length ? (
                <RankBars
                  caption="Best sellers today"
                  rows={today.data.topItems.map((row) => ({ label: row.name, value: row.qty, detail: money(row.amount) }))}
                  format={(value) => `${value} sold`}
                />
              ) : today.isPending ? (
                <Skeleton className="h-32 w-full" />
              ) : (
                <p className="py-6 text-center text-sm text-ink-subtle">Dishes show up here once bills are issued.</p>
              )}
            </div>
          </Card>
        </div>

        <Card className="self-start">
          <CardHeader
            title="Guest calls"
            description="Escalated calls first"
            action={
              <LinkButton href="/app/calls" variant="ghost" size="sm">
                All calls
              </LinkButton>
            }
          />
          <CallsList limit={6} compact />
        </Card>
      </div>
    </>
  );
}

function WaiterOverview() {
  const { me } = useAuth();
  const shift = useShift();
  const sections = useSections();
  const sessions = useSessions();
  const tickets = useTickets();
  const [composing, setComposing] = useState(false);

  const mySections = (shift.data?.assignments ?? [])
    .filter((row) => row.waiterId === me?.user.id)
    .map((row) => sections.data?.find((section) => section.id === row.sectionId)?.name)
    .filter(Boolean);
  const ready = (tickets.data ?? []).filter((ticket) => ticket.status === "ready");

  return (
    <>
      <PageHeader
        title={`Hi, ${me?.user.name.split(" ")[0] ?? ""}`}
        description={
          shift.isPending
            ? "Checking your shift…"
            : !shift.data?.id
              ? "No shift is running yet. Your manager starts it and assigns sections."
              : mySections.length
                ? `You’re on ${mySections.join(", ")} this shift.`
                : "You’re not assigned to a section yet. Ask your manager to assign you."
        }
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setComposing(true)} disabled={!mySections.length}>
            New order
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Guests calling you" description="Accept, then mark done once handled" />
          <CallsList />
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Ready to pick up"
              action={
                <LinkButton href="/app/kitchen" variant="ghost" size="sm">
                  Pickups
                </LinkButton>
              }
            />
            {tickets.isPending ? (
              <ListSkeleton rows={2} />
            ) : ready.length === 0 ? (
              <EmptyState icon={<ChefHat className="size-5" />} title="Nothing waiting at the pass" className="py-8" />
            ) : (
              <ul className="divide-y divide-line">
                {ready.map((ticket) => (
                  <li key={ticket.id} className="flex items-center justify-between px-5 py-3 text-sm">
                    <span>
                      <span className="font-medium">{ticket.tableName}</span>{" "}
                      <span className="text-ink-subtle">· {ticket.lines.filter((l) => !l.voided).length} items from {ticket.station}</span>
                    </span>
                    <span className="text-xs text-ink-subtle">ready {elapsed(ticket.readyAt)} ago</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="My tables"
              action={
                <LinkButton href="/app/orders" variant="ghost" size="sm">
                  Open tables
                </LinkButton>
              }
            />
            {sessions.isPending ? (
              <ListSkeleton rows={3} />
            ) : (sessions.data ?? []).length === 0 ? (
              <EmptyState icon={<UtensilsCrossed className="size-5" />} title="No guests seated in your sections" className="py-8" />
            ) : (
              <ul className="divide-y divide-line">
                {sessions.data!.map((session) => (
                  <li key={session.id}>
                    <Link href={`/app/orders/${session.id}`} className="flex items-center justify-between px-5 py-3 text-sm hover:bg-surface-2">
                      <span className="font-medium">{session.tableName}</span>
                      <span className="flex items-center gap-3 text-xs text-ink-subtle">
                        {session.lines.filter((l) => l.status === "fired").length} cooking
                        <SessionBadge status={session.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
      <OrderComposer open={composing} onClose={() => setComposing(false)} />
    </>
  );
}

function ChefOverview() {
  const tickets = useTickets();
  const catalog = useCatalog();
  const now = useNow(30_000);
  const rows = tickets.data ?? [];
  const soldOut = (catalog.data?.items ?? []).filter((item) => item.active && item.soldOut);
  const count = (status: string) => rows.filter((row) => row.status === status).length;
  const oldest = rows
    .filter((row) => row.status === "new" || row.status === "preparing")
    .sort((a, b) => new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime())[0];

  return (
    <>
      <PageHeader
        title="Kitchen today"
        description="Live counts from the ticket board."
        actions={<LinkButton href="/app/kitchen">Open ticket board</LinkButton>}
      />
      <Card className="mb-6 grid grid-cols-2 divide-x divide-line sm:grid-cols-4">
        <Stat label="New" value={tickets.isPending ? "…" : count("new")} />
        <Stat label="Cooking" value={tickets.isPending ? "…" : count("preparing")} />
        <Stat label="Ready at the pass" value={tickets.isPending ? "…" : count("ready")} />
        <Stat
          label="Oldest open ticket"
          value={oldest ? elapsed(oldest.createdAt) : "—"}
          hint={oldest ? `${oldest.tableName}, ${oldest.station}` : undefined}
          tone={oldest && now - new Date(oldest.createdAt ?? 0).getTime() > 20 * 60_000 ? "alert" : undefined}
        />
      </Card>
      <Card>
        <CardHeader
          title="Sold out right now"
          description="Guests and waiters can’t order these"
          action={
            <LinkButton href="/app/menu" variant="ghost" size="sm">
              Availability
            </LinkButton>
          }
        />
        {soldOut.length === 0 ? (
          <EmptyState icon={<Clock4 className="size-5" />} title="Everything on the menu is available" className="py-8" />
        ) : (
          <ul className="flex flex-wrap gap-2 px-5 py-4">
            {soldOut.map((item) => (
              <li key={item.id} className="rounded-full bg-chili-50 px-3 py-1 text-sm text-chili-700">
                {item.nameEn}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="mt-6 flex items-center gap-2 text-xs text-ink-subtle">
        <BellRing className="size-3.5" /> New tickets also arrive as a notification while this app is open.
      </p>
    </>
  );
}
