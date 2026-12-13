"use client";

import { CheckCircle2, CreditCard } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PaymentBadge } from "@/components/app/badges";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, DataTable, EmptyState, ErrorState, ListSkeleton, PageHeader, Pagination, usePaged } from "@/components/ui/data";
import { Segmented } from "@/components/ui/field";
import { billingApi, qk } from "@/lib/endpoints";
import { dateTime, money } from "@/lib/format";
import { useAction, useInvoices, usePayments } from "@/lib/queries";
import type { Payment } from "@/lib/types";

export default function PaymentsPage() {
  return (
    <RequirePermission capability="payments.record">
      <Payments />
    </RequirePermission>
  );
}

function Payments() {
  const payments = usePayments();
  const invoices = useInvoices();
  const [status, setStatus] = useState<"all" | Payment["status"]>("all");
  const confirm = useAction((id: string) => billingApi.confirm(id), {
    success: (row) => `${money(row.amount)} confirmed`,
    invalidate: [qk.payments, qk.invoices],
  });

  const numbers = useMemo(() => new Map((invoices.data ?? []).map((row) => [row.id, row.number])), [invoices.data]);
  const rows = (payments.data ?? []).filter((row) => status === "all" || row.status === status);
  const pendingCount = (payments.data ?? []).filter((row) => row.status === "pending").length;
  const paged = usePaged(rows, 20);

  return (
    <>
      <PageHeader
        title="Payments"
        description="The 40 most recent payments. Guests can claim a UPI payment from their table; confirm it once it shows in your UPI app."
      />
      {pendingCount > 0 && (
        <p className="mb-4 rounded-md border border-amber-400/60 bg-amber-100/60 px-4 py-3 text-sm">
          {pendingCount} UPI {pendingCount === 1 ? "payment needs" : "payments need"} confirming.
        </p>
      )}
      <Card>
        <div className="border-b border-line px-4 py-3 sm:px-5">
          <Segmented
            size="sm"
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "pending", label: "To confirm" },
              { value: "recorded", label: "Received" },
              { value: "refunded", label: "Refunded" },
            ]}
          />
        </div>
        {payments.isPending ? (
          <ListSkeleton />
        ) : payments.isError ? (
          <ErrorState error={payments.error} onRetry={() => void payments.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState icon={<CreditCard className="size-5" />} title="No payments here" description="Payments appear once you record them on an invoice or a guest pays by UPI." />
        ) : (
          <>
            <DataTable
              caption="Payments"
              rows={paged.slice}
              rowKey={(row) => row.id}
              columns={[
                { key: "amount", header: "Amount", cell: (row) => <span className="tabular font-semibold">{money(row.amount)}</span> },
                { key: "status", header: "Status", cell: (row) => <PaymentBadge status={row.status} /> },
                {
                  key: "invoice",
                  header: "Invoice",
                  cell: (row) => (
                    <Link href={`/app/invoices/${row.invoiceId}`} className="text-leaf-700 hover:underline" onClick={(e) => e.stopPropagation()}>
                      {numbers.get(row.invoiceId) ?? "View invoice"}
                    </Link>
                  ),
                },
                { key: "method", header: "Method", cell: (row) => <span className="uppercase text-ink-muted">{row.method}</span> },
                { key: "when", header: "When", cell: (row) => <span className="text-ink-muted">{dateTime(row.createdAt)}</span>, hideOnMobile: true },
                {
                  key: "action",
                  header: "",
                  align: "right",
                  cell: (row) =>
                    row.status === "pending" ? (
                      <Button size="sm" icon={<CheckCircle2 className="size-3.5" />} loading={confirm.isPending && confirm.variables === row.id} onClick={() => confirm.mutate(row.id)}>
                        Confirm
                      </Button>
                    ) : row.reference ? (
                      <span className="text-xs text-ink-subtle">Ref {row.reference}</span>
                    ) : null,
                },
              ]}
            />
            <Pagination {...paged} />
          </>
        )}
      </Card>
    </>
  );
}
