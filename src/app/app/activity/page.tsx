"use client";

import { History, MessageSquare } from "lucide-react";
import { useMemo, useState } from "react";
import { RequirePermission } from "@/components/auth/guards";
import { Badge, Card, EmptyState, ErrorState, ListSkeleton, PageHeader, Pagination, SearchInput, usePaged } from "@/components/ui/data";
import { Segmented } from "@/components/ui/field";
import { dateTime, money } from "@/lib/format";
import { useAudit, useNotifications, useStaff } from "@/lib/queries";
import type { AuditEntry, NotificationJob } from "@/lib/types";

export default function ActivityPage() {
  const [tab, setTab] = useState<"log" | "messages">("log");
  return (
    <RequirePermission capability="activity.view">
      <PageHeader
        title="Activity"
        description="Sensitive actions, like price changes, voids, discounts and refunds, are recorded with who did them and why."
        actions={
          <Segmented
            label="View"
            value={tab}
            onChange={setTab}
            options={[
              { value: "log", label: "Activity log" },
              { value: "messages", label: "Guest messages" },
            ]}
          />
        }
      />
      {tab === "log" ? <AuditLog /> : <Messages />}
    </RequirePermission>
  );
}

const ACTION_LABEL: Record<string, string> = {
  "outlet.signup": "Opened the outlet",
  "outlet.create": "Outlet created by platform",
  "outlet.status": "Outlet status changed",
  "outlet.upi": "Changed the UPI ID",
  "staff.create": "Added a staff member",
  "item.create": "Added a dish",
  "item.update": "Edited a dish",
  "item.availability": "Changed availability",
  "line.void": "Voided an ordered item",
  "invoice.discount": "Gave a discount",
  "invoice.void": "Voided an invoice",
  "payment.refund": "Refunded a payment",
};

function detail(entry: AuditEntry) {
  const meta = entry.meta ?? {};
  if (entry.action === "item.update" && typeof meta.before === "number" && typeof meta.price === "number" && meta.before !== meta.price) {
    return `Price ${money(meta.before)} → ${money(meta.price)}`;
  }
  if (entry.action === "item.availability") return meta.soldOut ? "Marked sold out" : "Back on the menu";
  if (entry.action === "invoice.discount" && typeof meta.discount === "number") return `${money(meta.discount)} off`;
  if (entry.action === "payment.refund" && typeof meta.amount === "number") return `${money(meta.amount)} refunded`;
  if (entry.action === "staff.create" && typeof meta.role === "string") return `As ${meta.role}`;
  if (entry.action === "outlet.status" && typeof meta.status === "string") return `Now ${meta.status}`;
  return "";
}

function AuditLog() {
  const audit = useAudit();
  const staff = useStaff();
  const [search, setSearch] = useState("");
  const names = useMemo(() => new Map((staff.data ?? []).map((row) => [row.userId, row.name])), [staff.data]);
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (audit.data ?? []).filter((row) => {
      if (!term) return true;
      const text = `${ACTION_LABEL[row.action] ?? row.action} ${names.get(row.actorId) ?? ""} ${row.reason}`.toLowerCase();
      return text.includes(term);
    });
  }, [audit.data, search, names]);
  const paged = usePaged(rows, 20);

  return (
    <Card>
      <div className="border-b border-line px-4 py-3 sm:px-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by action, person or reason" className="sm:w-80" />
      </div>
      {audit.isPending ? (
        <ListSkeleton />
      ) : audit.isError ? (
        <ErrorState error={audit.error} onRetry={() => void audit.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState icon={<History className="size-5" />} title="Nothing recorded yet" />
      ) : (
        <>
          <ol className="divide-y divide-line">
            {paged.slice.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                <div>
                  <p className="text-sm">
                    <span className="font-medium">{names.get(entry.actorId) ?? "Platform team"}</span>{" "}
                    <span className="text-ink-muted">{(ACTION_LABEL[entry.action] ?? entry.action).toLowerCase()}</span>
                  </p>
                  {(detail(entry) || entry.reason) && (
                    <p className="mt-0.5 text-xs text-ink-subtle">
                      {[detail(entry), entry.reason && `“${entry.reason}”`].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <time className="shrink-0 text-xs text-ink-subtle" dateTime={entry.createdAt}>
                  {dateTime(entry.createdAt)}
                </time>
              </li>
            ))}
          </ol>
          <Pagination {...paged} />
        </>
      )}
      <p className="border-t border-line px-5 py-3 text-xs text-ink-subtle">Shows the latest 50 entries.</p>
    </Card>
  );
}

const MESSAGE_LABEL: Record<string, string> = {
  order_received: "Order received",
  food_ready: "Food ready",
  invoice: "Invoice",
  loyalty_otp: "Loyalty code",
  order_otp: "Order code",
  winback: "Win-back",
};

function Messages() {
  const jobs = useNotifications();
  const paged = usePaged(jobs.data ?? [], 20);
  return (
    <Card>
      <p className="border-b border-line bg-amber-100/50 px-5 py-3 text-xs text-ink-muted">
        No SMS or WhatsApp provider is connected to this server yet. Messages are queued and marked sent, but guests
        don’t receive them. Ask your developer to connect a provider.
      </p>
      {jobs.isPending ? (
        <ListSkeleton />
      ) : jobs.isError ? (
        <ErrorState error={jobs.error} onRetry={() => void jobs.refetch()} />
      ) : (jobs.data ?? []).length === 0 ? (
        <EmptyState icon={<MessageSquare className="size-5" />} title="No messages yet" description="Messages are queued when guests share their phone at the table." />
      ) : (
        <>
          <ul className="divide-y divide-line">
            {paged.slice.map((job: NotificationJob) => (
              <li key={job.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                <div>
                  <p className="font-medium">{MESSAGE_LABEL[job.type] ?? job.type}</p>
                  <p className="tabular text-xs text-ink-subtle">
                    To ******{job.to.slice(-4)} · {dateTime(job.createdAt)}
                  </p>
                </div>
                <Badge tone={job.status === "sent" ? "leaf" : job.status === "failed" ? "chili" : "amber"}>
                  {job.status === "sent" ? "Sent" : job.status === "failed" ? "Failed" : "Queued"}
                </Badge>
              </li>
            ))}
          </ul>
          <Pagination {...paged} />
        </>
      )}
    </Card>
  );
}
