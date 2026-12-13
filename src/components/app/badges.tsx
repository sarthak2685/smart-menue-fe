import { Badge } from "@/components/ui/data";
import { REQUEST_STATUS_LABEL, TICKET_LABEL } from "@/lib/format";
import type { InvoiceStatus, Payment, RequestStatus, TableSession, TicketStatus } from "@/lib/types";

export function TicketBadge({ status }: { status: TicketStatus }) {
  const tone = status === "ready" ? "leaf" : status === "preparing" ? "amber" : status === "void" ? "chili" : status === "new" ? "ink" : "neutral";
  return <Badge tone={tone}>{TICKET_LABEL[status]}</Badge>;
}

export function RequestBadge({ status }: { status: RequestStatus }) {
  const tone =
    status === "escalated_owner" || status === "escalated_manager"
      ? "chili"
      : status === "accepted"
        ? "leaf"
        : status === "pending"
          ? "amber"
          : "neutral";
  return <Badge tone={tone}>{REQUEST_STATUS_LABEL[status]}</Badge>;
}

export function InvoiceBadge({ status }: { status: InvoiceStatus }) {
  const map = {
    issued: { tone: "amber", label: "Unpaid" },
    paid: { tone: "leaf", label: "Paid" },
    void: { tone: "neutral", label: "Void" },
    refunded: { tone: "chili", label: "Refunded" },
  } as const;
  return <Badge tone={map[status].tone}>{map[status].label}</Badge>;
}

export function PaymentBadge({ status }: { status: Payment["status"] }) {
  const map = {
    pending: { tone: "amber", label: "Needs confirming" },
    recorded: { tone: "leaf", label: "Received" },
    refunded: { tone: "chili", label: "Refunded" },
  } as const;
  return <Badge tone={map[status].tone}>{map[status].label}</Badge>;
}

export function SessionBadge({ status }: { status: TableSession["status"] }) {
  if (status === "billing") return <Badge tone="amber">Billing</Badge>;
  if (status === "closed") return <Badge>Closed</Badge>;
  return <Badge tone="leaf">Seated</Badge>;
}
