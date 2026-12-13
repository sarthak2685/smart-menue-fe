"use client";

import clsx from "clsx";
import { ChefHat, Flame, HandPlatter, Timer } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { useNow } from "@/lib/hooks";
import { useAuth } from "@/components/auth/auth-provider";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, PageHeader } from "@/components/ui/data";
import { Skeleton } from "@/components/ui/spinner";
import { kitchenApi, qk } from "@/lib/endpoints";
import { clock, elapsed, minutesSince, STATION_LABEL } from "@/lib/format";
import { useAction, useTickets } from "@/lib/queries";
import type { KitchenTicket, Station } from "@/lib/types";

const COLUMNS = [
  { status: "new", title: "New", hint: "Just fired from a table" },
  { status: "preparing", title: "Cooking", hint: "On the stove" },
  { status: "ready", title: "Ready at the pass", hint: "Waiting for a waiter" },
] as const;

export default function KitchenPage() {
  return (
    <RequirePermission capability="kitchen.view">
      <KitchenBoard />
    </RequirePermission>
  );
}

function KitchenBoard() {
  const { role, can } = useAuth();
  const tickets = useTickets();
  const now = useNow(20_000);
  const [station, setStation] = useState<"all" | Station>("all");
  const [mobileColumn, setMobileColumn] = useState<(typeof COLUMNS)[number]["status"]>(role === "waiter" ? "ready" : "new");

  const update = useAction(
    ({ id, status }: { id: string; status: "preparing" | "ready" | "served" }) => kitchenApi.setStatus(id, status),
    {
      success: (ticket, { status }) =>
        status === "served" ? `${ticket.tableName} served` : status === "ready" ? `${ticket.tableName} is ready` : `Cooking ${ticket.tableName}`,
      invalidate: [qk.tickets, qk.sessions, qk.live],
    },
  );

  const stations = useMemo(
    () => [...new Set((tickets.data ?? []).map((ticket) => ticket.station))].sort() as Station[],
    [tickets.data],
  );
  const rows = (tickets.data ?? []).filter((ticket) => station === "all" || ticket.station === station);

  function actionFor(ticket: KitchenTicket) {
    const pending = update.isPending && update.variables?.id === ticket.id;
    if (ticket.status === "new" && can("kitchen.cook")) {
      return (
        <Button size="sm" variant="secondary" icon={<Flame className="size-3.5" />} loading={pending} onClick={() => update.mutate({ id: ticket.id, status: "preparing" })}>
          Start cooking
        </Button>
      );
    }
    if (ticket.status === "preparing" && can("kitchen.cook")) {
      return (
        <Button size="sm" variant="accent" icon={<ChefHat className="size-3.5" />} loading={pending} onClick={() => update.mutate({ id: ticket.id, status: "ready" })}>
          Mark ready
        </Button>
      );
    }
    if (ticket.status === "ready" && can("kitchen.serve")) {
      return (
        <Button size="sm" icon={<HandPlatter className="size-3.5" />} loading={pending} onClick={() => update.mutate({ id: ticket.id, status: "served" })}>
          Picked up & served
        </Button>
      );
    }
    return null;
  }

  return (
    <>
      <PageHeader
        title={role === "waiter" ? "Pickups" : "Ticket board"}
        description={
          role === "waiter"
            ? "Tickets for tables in your sections. Pick up when they reach Ready."
            : "Every order splits into one ticket per station. Oldest tickets are at the top."
        }
      />

      {stations.length > 1 && (
        <div className="mb-5 flex gap-1.5 overflow-x-auto scrollbar-none" role="group" aria-label="Filter by station">
          {(["all", ...stations] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStation(value)}
              aria-pressed={station === value}
              className={clsx(
                "shrink-0 rounded-full border px-3 py-1 text-sm",
                station === value ? "border-leaf-900 bg-leaf-900 font-semibold text-on-brand" : "border-line-strong text-ink-muted hover:text-ink",
              )}
            >
              {value === "all" ? "All stations" : STATION_LABEL[value] ?? value}
            </button>
          ))}
        </div>
      )}

      {/* Phone: one column at a time */}
      <div className="mb-4 grid grid-cols-3 gap-1 rounded-md bg-surface p-1 ring-1 ring-line md:hidden" role="tablist">
        {COLUMNS.map((column) => (
          <button
            key={column.status}
            role="tab"
            aria-selected={mobileColumn === column.status}
            onClick={() => setMobileColumn(column.status)}
            className={clsx(
              "rounded-[7px] py-1.5 text-sm font-medium",
              mobileColumn === column.status ? "bg-leaf-900 font-semibold text-on-brand" : "text-ink-muted",
            )}
          >
            {column.title.split(" ")[0]}{" "}
            <span className="tabular">{rows.filter((row) => row.status === column.status).length}</span>
          </button>
        ))}
      </div>

      {tickets.isPending ? (
        <div className="grid gap-4 md:grid-cols-3">
          {COLUMNS.map((column) => (
            <Skeleton key={column.status} className="h-80" />
          ))}
        </div>
      ) : tickets.isError ? (
        <Card>
          <ErrorState error={tickets.error} onRetry={() => void tickets.refetch()} />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {COLUMNS.map((column) => {
            const items = rows.filter((row) => row.status === column.status);
            return (
              <section
                key={column.status}
                aria-label={column.title}
                className={clsx("rounded-lg bg-leaf-50/70 p-3 ring-1 ring-line", mobileColumn !== column.status && "hidden md:block")}
              >
                <header className="mb-3 flex items-baseline justify-between px-1">
                  <h2 className="text-sm font-semibold">
                    {column.title} <span className="tabular text-ink-subtle">{items.length}</span>
                  </h2>
                  <span className="text-xs text-ink-subtle">{column.hint}</span>
                </header>
                {items.length === 0 ? (
                  <EmptyState title="Clear" className="py-10" />
                ) : (
                  <ul className="space-y-3">
                    <AnimatePresence initial={false}>
                      {items.map((ticket) => {
                        const age = minutesSince(ticket.createdAt, now);
                        const late = column.status !== "ready" && age > 20;
                        return (
                          <motion.li
                            key={ticket.id}
                            layout
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.18 }}
                            className={clsx(
                              "rounded-[16px] bg-surface p-4 shadow-raise ring-1",
                              late ? "ring-chili-600" : "ring-line",
                            )}
                          >
                            <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-ink/20 pb-2">
                              <span className="display text-lg font-bold">{ticket.tableName}</span>
                              <span className={clsx("tabular inline-flex items-center gap-1 text-xs", late ? "font-semibold text-chili-600" : "text-ink-muted")}>
                                <Timer className="size-3.5" />
                                {column.status === "ready" ? `ready ${elapsed(ticket.readyAt, now)}` : elapsed(ticket.createdAt, now)}
                              </span>
                            </div>
                            <p className="py-1.5 text-xs text-ink-muted">
                              {STATION_LABEL[ticket.station as Station] ?? ticket.station} · fired {clock(ticket.createdAt)}
                            </p>
                            <ul className="space-y-1 text-sm">
                              {ticket.lines.map((line) => (
                                <li key={line.lineId} className={clsx("flex gap-2", line.voided && "text-ink-subtle line-through")}>
                                  <span className="tabular w-6 shrink-0 font-semibold">{line.qty}×</span>
                                  <span>
                                    {line.name}
                                    {line.notes && <span className="block text-xs italic text-ink-muted no-underline">{line.notes}</span>}
                                    {line.voided && <span className="ml-1 text-xs text-chili-600 no-underline">void</span>}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            {actionFor(ticket) && <div className="mt-3 flex justify-end">{actionFor(ticket)}</div>}
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
