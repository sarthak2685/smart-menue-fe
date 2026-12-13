"use client";

import clsx from "clsx";
import { Plus, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SessionBadge } from "@/components/app/badges";
import { useAuth } from "@/components/auth/auth-provider";
import { RequirePermission } from "@/components/auth/guards";
import { OrderComposer } from "@/components/menu/order-composer";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, PageHeader, SearchInput } from "@/components/ui/data";
import { Segmented } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/spinner";
import { elapsed, money } from "@/lib/format";
import { useSections, useSessions, useTables } from "@/lib/queries";
import type { TableSession } from "@/lib/types";

function runningTotal(session: TableSession) {
  return session.lines
    .filter((line) => line.status !== "void")
    .reduce((sum, line) => {
      const base = line.unitPrice * line.qty;
      return sum + (line.taxMode === "exclusive" ? base * (1 + line.taxRate / 100) : base);
    }, 0);
}

export default function OrdersPage() {
  return (
    <RequirePermission capability="orders.view">
      <Orders />
    </RequirePermission>
  );
}

function Orders() {
  const { role } = useAuth();
  const sessions = useSessions();
  const tables = useTables();
  const sections = useSections();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "open" | "billing">("all");
  const [section, setSection] = useState("all");
  const [composeFor, setComposeFor] = useState<string | null>(null);

  const byTable = useMemo(() => new Map((sessions.data ?? []).map((row) => [row.tableId, row])), [sessions.data]);
  const visibleTables = (tables.data ?? []).filter(
    (table) =>
      (section === "all" || table.sectionId === section) &&
      (!search.trim() || table.name.toLowerCase().includes(search.trim().toLowerCase())) &&
      (status === "all" || byTable.get(table.id)?.status === status),
  );
  const sectionList = sections.data ?? [];
  const loading = sessions.isPending || tables.isPending;

  return (
    <>
      <PageHeader
        title={role === "waiter" ? "My tables" : "Tables & orders"}
        description={
          role === "waiter"
            ? "Tables in the sections assigned to you this shift."
            : "Every table on the floor. Seated tables show what’s been ordered so far."
        }
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setComposeFor("")}>
            New order
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Find a table" className="sm:w-64" />
        <Segmented
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All" },
            { value: "open", label: "Seated" },
            { value: "billing", label: "Billing" },
          ]}
        />
        {sectionList.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
            {[{ id: "all", name: "All sections" }, ...sectionList].map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => setSection(row.id)}
                aria-pressed={section === row.id}
                className={clsx(
                  "shrink-0 rounded-full border px-3 py-1 text-sm",
                  section === row.id ? "border-leaf-900 bg-leaf-900 font-semibold text-on-brand" : "border-line-strong text-ink-muted hover:text-ink",
                )}
              >
                {row.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : sessions.isError || tables.isError ? (
        <Card>
          <ErrorState
            error={sessions.error ?? tables.error}
            onRetry={() => {
              void sessions.refetch();
              void tables.refetch();
            }}
          />
        </Card>
      ) : (tables.data ?? []).length === 0 ? (
        <Card>
          <EmptyState
            icon={<UtensilsCrossed className="size-5" />}
            title={role === "waiter" ? "No tables assigned to you" : "No tables yet"}
            description={
              role === "waiter"
                ? "Your manager assigns sections when the shift starts."
                : "Add sections and tables in Tables & QR, then print each table’s QR code."
            }
          />
        </Card>
      ) : visibleTables.length === 0 ? (
        <Card>
          <EmptyState title="No tables match these filters" />
        </Card>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visibleTables.map((table) => {
            const session = byTable.get(table.id);
            const cooking = session?.lines.filter((line) => line.status === "fired").length ?? 0;
            const sectionName = sectionList.find((row) => row.id === table.sectionId)?.name;
            if (!session) {
              return (
                <li key={table.id}>
                  <button
                    type="button"
                    onClick={() => setComposeFor(table.id)}
                    className="flex h-full min-h-32 w-full flex-col justify-between rounded-lg border border-dashed border-line-strong bg-transparent p-4 text-left transition-colors hover:border-leaf-700 hover:bg-surface"
                  >
                    <span>
                      <span className="display block text-xl font-semibold text-ink-muted">{table.name}</span>
                      {sectionName && <span className="text-xs text-ink-subtle">{sectionName}</span>}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-leaf-700">
                      <Plus className="size-3.5" /> Take order
                    </span>
                  </button>
                </li>
              );
            }
            return (
              <li key={table.id}>
                <Link
                  href={`/app/orders/${session.id}`}
                  className={clsx(
                    "flex h-full min-h-32 flex-col justify-between rounded-lg border bg-surface p-4 shadow-raise transition-colors hover:border-leaf-700",
                    session.status === "billing" ? "border-amber-400" : "border-line",
                  )}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span>
                      <span className="display block text-xl font-semibold">{table.name}</span>
                      {sectionName && <span className="text-xs text-ink-subtle">{sectionName}</span>}
                    </span>
                    <SessionBadge status={session.status} />
                  </span>
                  <span className="mt-3 flex items-end justify-between text-xs text-ink-muted">
                    <span>
                      {cooking > 0 ? `${cooking} cooking` : "All served"}
                      <span className="block text-ink-subtle">seated {elapsed(session.openedAt)}</span>
                    </span>
                    <span className="tabular text-sm font-semibold text-ink">{money(runningTotal(session))}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <OrderComposer
        key={composeFor ?? "closed"}
        open={composeFor !== null}
        tableId={composeFor || undefined}
        onClose={() => setComposeFor(null)}
      />
    </>
  );
}
