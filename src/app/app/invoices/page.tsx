"use client";

import { FileDown, ReceiptText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { InvoiceBadge } from "@/components/app/badges";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, DataTable, EmptyState, ErrorState, ListSkeleton, PageHeader, Pagination, SearchInput, usePaged } from "@/components/ui/data";
import { Field, Input, Segmented } from "@/components/ui/field";
import { Dialog } from "@/components/ui/overlay";
import { errorMessage } from "@/lib/api-client";
import { billingApi } from "@/lib/endpoints";
import { dateTime, istDay, money, todayIst } from "@/lib/format";
import { useInvoices } from "@/lib/queries";
import type { InvoiceStatus } from "@/lib/types";

export default function InvoicesPage() {
  return (
    <RequirePermission capability="billing.view">
      <Invoices />
    </RequirePermission>
  );
}

function Invoices() {
  const router = useRouter();
  const invoices = useInvoices();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | InvoiceStatus>("all");
  const [exporting, setExporting] = useState(false);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (invoices.data ?? []).filter(
      (row) =>
        (status === "all" || row.status === status) &&
        (!term || row.number.toLowerCase().includes(term) || row.tableName.toLowerCase().includes(term)),
    );
  }, [invoices.data, search, status]);
  const paged = usePaged(rows, 20);

  return (
    <>
      <PageHeader
        title="Invoices"
        description="GST invoices numbered per financial year. This list shows the latest 100; export a date range for your accountant."
        actions={
          <Button variant="secondary" icon={<FileDown className="size-4" />} onClick={() => setExporting(true)}>
            Export CSV
          </Button>
        }
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <SearchInput value={search} onChange={setSearch} placeholder="Invoice number or table" className="sm:w-72" />
          <Segmented
            size="sm"
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "issued", label: "Unpaid" },
              { value: "paid", label: "Paid" },
              { value: "refunded", label: "Refunded" },
              { value: "void", label: "Void" },
            ]}
          />
        </div>
        {invoices.isPending ? (
          <ListSkeleton />
        ) : invoices.isError ? (
          <ErrorState error={invoices.error} onRetry={() => void invoices.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<ReceiptText className="size-5" />}
            title={invoices.data.length ? "No invoices match" : "No invoices yet"}
            description={invoices.data.length ? "Try another search or status." : "Issue a bill from a seated table to create the first invoice."}
          />
        ) : (
          <>
            <DataTable
              caption="Invoices"
              rows={paged.slice}
              rowKey={(row) => row.id}
              onRowClick={(row) => router.push(`/app/invoices/${row.id}`)}
              columns={[
                { key: "number", header: "Invoice", cell: (row) => <span className="font-medium">{row.number}</span> },
                { key: "total", header: "Total", align: "right", cell: (row) => <span className="font-semibold">{money(row.total)}</span> },
                { key: "table", header: "Table", cell: (row) => row.tableName },
                { key: "status", header: "Status", cell: (row) => <InvoiceBadge status={row.status} /> },
                { key: "date", header: "Issued", cell: (row) => <span className="text-ink-muted">{dateTime(row.createdAt)}</span> },
                { key: "tax", header: "GST", align: "right", cell: (row) => <span className="text-ink-muted">{money(row.tax)}</span>, hideOnMobile: true },
              ]}
            />
            <Pagination {...paged} />
          </>
        )}
      </Card>
      <ExportDialog open={exporting} onClose={() => setExporting(false)} />
    </>
  );
}

function ExportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const today = todayIst();
  const [from, setFrom] = useState(today.slice(0, 8) + "01");
  const [to, setTo] = useState(today);
  const [busy, setBusy] = useState(false);
  const invalid = !from || !to || from > to;

  async function download() {
    if (invalid) return;
    setBusy(true);
    try {
      await billingApi.exportCsv(istDay(from).from, istDay(to).to);
      toast.success("Export downloaded");
      onClose();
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
      title="Export invoices"
      description="A CSV with number, date, table, status, net, GST, discount, loyalty and total. Dates are in IST."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={busy} disabled={invalid} onClick={() => void download()}>
            Download CSV
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="From" required>
          {(props) => <Input {...props} type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />}
        </Field>
        <Field label="To" required error={from > to ? "End date is before start" : undefined}>
          {(props) => <Input {...props} type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />}
        </Field>
      </div>
    </Dialog>
  );
}
