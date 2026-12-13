"use client";

import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { ArrowLeft, Ban, CheckCheck, Plus, ReceiptText, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { InvoiceBadge, SessionBadge } from "@/components/app/badges";
import { useAuth } from "@/components/auth/auth-provider";
import { CanAccess, RequirePermission } from "@/components/auth/guards";
import { IssueBillDialog } from "@/components/billing/issue-bill";
import { OrderComposer } from "@/components/menu/order-composer";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, EmptyState, ErrorState, ListSkeleton } from "@/components/ui/data";
import { ConfirmDialog } from "@/components/ui/overlay";
import { ApiError } from "@/lib/api-client";
import { qk, sessionsApi } from "@/lib/endpoints";
import { dateTime, elapsed, money } from "@/lib/format";
import { useAction, useInvoices } from "@/lib/queries";
import type { SessionLine } from "@/lib/types";

export default function OrderDetailPage() {
  return (
    <RequirePermission capability="orders.view">
      <OrderDetail />
    </RequirePermission>
  );
}

function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const session = useQuery({ queryKey: qk.session(id), queryFn: () => sessionsApi.get(id), refetchInterval: 15_000 });
  const invoices = useInvoices();
  const [adding, setAdding] = useState(false);
  const [billing, setBilling] = useState(false);
  const [voiding, setVoiding] = useState<SessionLine | null>(null);
  const [reopening, setReopening] = useState(false);

  const invalidate = [qk.session(id), qk.sessions, qk.tickets];
  const served = useAction(({ lineId }: { lineId: string }) => sessionsApi.served(id, lineId), {
    success: "Marked served",
    invalidate,
  });
  const voidLine = useAction(({ lineId, reason }: { lineId: string; reason: string }) => sessionsApi.voidLine(id, lineId, reason), {
    success: "Item voided",
    invalidate,
    onSuccess: () => setVoiding(null),
  });
  const reopen = useAction(() => sessionsApi.reopen(id), {
    success: "Table reopened for more orders",
    invalidate,
    onSuccess: () => setReopening(false),
  });

  if (session.isPending) {
    return (
      <Card>
        <ListSkeleton rows={6} />
      </Card>
    );
  }
  if (session.isError) {
    const gone = session.error instanceof ApiError && (session.error.status === 404 || session.error.status === 403);
    return (
      <Card>
        {gone ? (
          <EmptyState
            title="This table isn’t available to you"
            description="It may have closed, or it’s in a section you’re not assigned to."
            action={<Link href="/app/orders" className="text-sm font-medium text-leaf-700 hover:underline">Back to tables</Link>}
          />
        ) : (
          <ErrorState error={session.error} onRetry={() => void session.refetch()} />
        )}
      </Card>
    );
  }

  const data = session.data;
  const lines = data.lines;
  const unbilled = lines.filter((line) => line.status !== "void" && !line.invoiceId);
  const tableInvoices = (invoices.data ?? []).filter((invoice) => invoice.sessionId === data.id);
  const closed = data.status === "closed";

  return (
    <>
      <Link href="/app/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Tables
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="display text-3xl font-semibold">{data.tableName}</h1>
            <SessionBadge status={data.status} />
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Seated {dateTime(data.openedAt)} ({elapsed(data.openedAt)})
            {data.phoneMasked && ` · Guest ${data.phoneMasked}`}
            {data.loyaltyAccountId && " · Loyalty member"}
          </p>
        </div>
        {!closed && (
          <div className="flex flex-wrap gap-2">
            {data.status === "billing" && (
              <CanAccess capability="orders.reopen">
                <Button variant="secondary" icon={<RotateCcw className="size-4" />} onClick={() => setReopening(true)}>
                  Reopen for orders
                </Button>
              </CanAccess>
            )}
            {data.status === "open" && (
              <Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => setAdding(true)}>
                Add items
              </Button>
            )}
            <CanAccess capability="billing.issue">
              <Button icon={<ReceiptText className="size-4" />} onClick={() => setBilling(true)} disabled={unbilled.length === 0}>
                Issue bill
              </Button>
            </CanAccess>
          </div>
        )}
      </div>

      {data.status === "billing" && (
        <p className="mb-6 rounded-md border border-amber-400/60 bg-amber-100/60 px-4 py-3 text-sm">
          This table asked for the bill or has an invoice. New orders are paused
          {can("orders.reopen") ? " until you reopen it." : ". A manager can reopen it."}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card>
          <CardHeader title="Ordered" description={`${lines.length} lines · prices before tax`} />
          {lines.length === 0 ? (
            <EmptyState title="Nothing ordered yet" description="Add items to send tickets to the kitchen." />
          ) : (
            <ul className="divide-y divide-line">
              {lines.map((line) => {
                const isVoid = line.status === "void";
                return (
                  <li key={line.id} className={clsx("flex flex-wrap items-start gap-3 px-4 py-3 sm:px-5", isVoid && "opacity-60")}>
                    <span className="tabular w-7 pt-0.5 text-sm font-semibold">{line.qty}×</span>
                    <div className="min-w-0 flex-1">
                      <p className={clsx("text-sm font-medium", isVoid && "line-through")}>{line.name}</p>
                      <p className="text-xs text-ink-subtle">
                        {[line.modifierNames.join(", "), line.guestLabel, line.station].filter(Boolean).join(" · ")}
                      </p>
                      {line.notes && <p className="text-xs italic text-ink-muted">“{line.notes}”</p>}
                      {isVoid && line.voidReason && <p className="text-xs text-chili-600">Voided: {line.voidReason}</p>}
                    </div>
                    <span className="tabular text-sm text-ink-muted">{money(line.unitPrice * line.qty)}</span>
                    <span className="flex w-full items-center justify-end gap-2 sm:w-auto">
                      {line.invoiceId ? (
                        <Badge>Billed</Badge>
                      ) : isVoid ? (
                        <Badge tone="chili">Void</Badge>
                      ) : line.status === "served" ? (
                        <Badge tone="leaf">Served</Badge>
                      ) : (
                        <Badge tone="amber">Cooking</Badge>
                      )}
                      {!closed && line.status === "fired" && !line.invoiceId && (
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<CheckCheck className="size-3.5" />}
                          loading={served.isPending && served.variables?.lineId === line.id}
                          onClick={() => served.mutate({ lineId: line.id })}
                        >
                          Served
                        </Button>
                      )}
                      {!closed && !isVoid && !line.invoiceId && (
                        <CanAccess capability="orders.void">
                          <Button size="sm" variant="quiet-danger" icon={<Ban className="size-3.5" />} onClick={() => setVoiding(line)}>
                            Void
                          </Button>
                        </CanAccess>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <CanAccess capability="billing.view">
          <Card className="self-start">
            <CardHeader title="Invoices for this visit" />
            {tableInvoices.length === 0 ? (
              <p className="px-5 py-6 text-sm text-ink-subtle">No invoice yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {tableInvoices.map((invoice) => (
                  <li key={invoice.id}>
                    <Link href={`/app/invoices/${invoice.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-surface-2">
                      <span>
                        <span className="block font-medium">{invoice.number}</span>
                        <span className="tabular text-xs text-ink-subtle">{money(invoice.total)}</span>
                      </span>
                      <InvoiceBadge status={invoice.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </CanAccess>
      </div>

      <OrderComposer key={data.tableId} open={adding} tableId={data.tableId} onClose={() => setAdding(false)} />
      {can("billing.issue") && <IssueBillDialog session={data} open={billing} onClose={() => setBilling(false)} />}
      <ConfirmDialog
        open={Boolean(voiding)}
        onClose={() => setVoiding(null)}
        title={`Void ${voiding?.qty ?? ""}× ${voiding?.name ?? ""}?`}
        description="The kitchen ticket is marked void and it won’t be billed."
        confirmLabel="Void item"
        reasonLabel="Why is it being voided?"
        pending={voidLine.isPending}
        onConfirm={(reason) => voiding && voidLine.mutate({ lineId: voiding.id, reason })}
      />
      <ConfirmDialog
        open={reopening}
        onClose={() => setReopening(false)}
        title={`Reopen ${data.tableName}?`}
        description="Guests and waiters can order again. Existing invoices stay as they are."
        confirmLabel="Reopen"
        tone="primary"
        pending={reopen.isPending}
        onConfirm={() => reopen.mutate(undefined)}
      />
    </>
  );
}
