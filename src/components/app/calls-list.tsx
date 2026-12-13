"use client";

import clsx from "clsx";
import { BellRing, Check, Hand } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/data";
import { qk, requestsApi } from "@/lib/endpoints";
import { elapsed, REQUEST_LABEL } from "@/lib/format";
import { useAction, useRequests } from "@/lib/queries";
import type { ServiceRequest } from "@/lib/types";
import { RequestBadge } from "./badges";
import { useNow } from "@/lib/hooks";


/**
 * Guest calls. The API returns waiters only their own *pending* calls, so a
 * call they accept is kept here locally until they mark it done.
 */
export function CallsList({ limit, compact }: { limit?: number; compact?: boolean }) {
  const { role } = useAuth();
  const requests = useRequests();
  const now = useNow();
  const [mine, setMine] = useState<Record<string, ServiceRequest>>({});

  const accept = useAction(requestsApi.accept, {
    success: (row) => `On it: ${row.tableName}`,
    invalidate: [qk.requests, qk.live],
    onSuccess: (row) => setMine((current) => ({ ...current, [row.id]: row })),
  });
  const done = useAction(requestsApi.done, {
    success: (row) => `${row.tableName} handled`,
    invalidate: [qk.requests, qk.live],
    onSuccess: (row) =>
      setMine((current) => {
        const next = { ...current };
        delete next[row.id];
        return next;
      }),
  });

  if (requests.isPending) return <ListSkeleton rows={3} />;
  if (requests.isError) return <ErrorState error={requests.error} onRetry={() => void requests.refetch()} />;

  const server = requests.data ?? [];
  const merged = [...server, ...Object.values(mine).filter((row) => !server.some((item) => item.id === row.id))];
  // Escalated first, then oldest first.
  const rank = (row: ServiceRequest) => (row.status.startsWith("escalated") ? 0 : row.status === "pending" ? 1 : 2);
  const rows = merged
    .sort((a, b) => rank(a) - rank(b) || new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime())
    .slice(0, limit);

  if (!rows.length) {
    return (
      <EmptyState
        icon={<BellRing className="size-5" />}
        title="No guests waiting"
        description={
          role === "waiter"
            ? "Calls from tables in your sections appear here, with a buzz on your phone."
            : "Calls appear here as guests tap Call waiter, Water or Bill please."
        }
        className={compact ? "py-8" : undefined}
      />
    );
  }

  return (
    <ul className="divide-y divide-line">
      {rows.map((row) => {
        const waiting = row.createdAt ? (now - new Date(row.createdAt).getTime()) / 1000 : 0;
        const urgent = row.status.startsWith("escalated") || (row.status === "pending" && waiting > 60);
        return (
          <li key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
            <span
              className={clsx(
                "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                urgent ? "animate-ring bg-chili-600 text-white" : "bg-amber-100 text-amber-800",
              )}
              aria-hidden
            >
              {row.tableName.slice(0, 3)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {row.tableName} · {REQUEST_LABEL[row.type]}
              </p>
              <p className="text-xs text-ink-subtle">
                {elapsed(row.createdAt, now)} ago
                {row.acceptedByName ? ` · ${row.acceptedByName}` : ""}
              </p>
            </div>
            <RequestBadge status={row.status} />
            {row.status === "accepted" ? (
              <Button size="sm" variant="secondary" icon={<Check className="size-3.5" />} loading={done.isPending && done.variables === row.id} onClick={() => done.mutate(row.id)}>
                Done
              </Button>
            ) : (
              <Button size="sm" icon={<Hand className="size-3.5" />} loading={accept.isPending && accept.variables === row.id} onClick={() => accept.mutate(row.id)}>
                Accept
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

