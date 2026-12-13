"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Ban, CheckCircle2, Download, IndianRupee, Undo2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { InvoiceBadge, PaymentBadge } from "@/components/app/badges";
import { useAuth } from "@/components/auth/auth-provider";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, ErrorState, ListSkeleton } from "@/components/ui/data";
import { Field, Input, Segmented } from "@/components/ui/field";
import { ConfirmDialog, Dialog } from "@/components/ui/overlay";
import { ApiError, errorMessage, idempotencyKey } from "@/lib/api-client";
import { billingApi, qk } from "@/lib/endpoints";
import { dateTime, money, moneyExact } from "@/lib/format";
import { useAction } from "@/lib/queries";
import type { InvoiceDetail, Payment, PaymentMethod } from "@/lib/types";
import { useOnChange } from "@/lib/hooks";

export default function InvoicePage() {
  return (
    <RequirePermission capability="billing.view">
      <Invoice />
    </RequirePermission>
  );
}

const METHOD_LABEL: Record<PaymentMethod, string> = { cash: "Cash", upi: "UPI", card: "Card" };

function balanceOf(invoice: InvoiceDetail) {
  const received = invoice.payments
    .filter((row) => row.status !== "pending")
    .reduce((sum, row) => sum + row.amount - row.refundedAmount, 0);
  const pending = invoice.payments.filter((row) => row.status === "pending").reduce((sum, row) => sum + row.amount, 0);
  return { received, pending, due: Math.max(0, Math.round((invoice.total - received - pending) * 100) / 100) };
}

function Invoice() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const invoice = useQuery({ queryKey: qk.invoice(id), queryFn: () => billingApi.invoice(id) });
  const [paying, setPaying] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [refunding, setRefunding] = useState<Payment | null>(null);
  const [downloading, setDownloading] = useState(false);

  const invalidate = [qk.invoice(id), qk.invoices, qk.payments, qk.sessions];
  const voidInvoice = useAction((reason: string) => billingApi.void(id, reason), {
    success: "Invoice voided. Its items can be billed again.",
    invalidate,
    onSuccess: () => setVoiding(false),
  });
  const confirm = useAction((paymentId: string) => billingApi.confirm(paymentId), {
    success: "UPI payment confirmed",
    invalidate,
  });

  if (invoice.isPending) {
    return (
      <Card>
        <ListSkeleton rows={6} />
      </Card>
    );
  }
  if (invoice.isError) {
    return (
      <Card>
        {invoice.error instanceof ApiError && invoice.error.status === 404 ? (
          <EmptyState title="Invoice not found" action={<Link href="/app/invoices" className="text-sm font-medium text-leaf-700 hover:underline">Back to invoices</Link>} />
        ) : (
          <ErrorState error={invoice.error} onRetry={() => void invoice.refetch()} />
        )}
      </Card>
    );
  }

  const data = invoice.data;
  const { received, pending, due } = balanceOf(data);
  const isVoid = data.status === "void";

  async function pdf() {
    setDownloading(true);
    try {
      await billingApi.downloadPdf(data.id, data.number);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <Link href="/app/invoices" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Invoices
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="display text-2xl font-semibold sm:text-3xl">{data.number}</h1>
            <InvoiceBadge status={data.status} />
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            {data.tableName} · issued {dateTime(data.createdAt)} ·{" "}
            <Link href={`/app/orders/${data.sessionId}`} className="text-leaf-700 hover:underline">
              view table
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<Download className="size-4" />} loading={downloading} onClick={() => void pdf()}>
            PDF
          </Button>
          {!isVoid && can("billing.void") && (
            <Button variant="quiet-danger" icon={<Ban className="size-4" />} onClick={() => setVoiding(true)}>
              Void
            </Button>
          )}
          {!isVoid && due > 0 && can("payments.record") && (
            <Button icon={<IndianRupee className="size-4" />} onClick={() => setPaying(true)}>
              Record payment
            </Button>
          )}
        </div>
      </div>

      {isVoid && data.voidReason && (
        <p className="mb-6 rounded-md bg-paper px-4 py-3 text-sm text-ink-muted ring-1 ring-line">Voided: {data.voidReason}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader title="Items" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Invoice lines</caption>
              <thead>
                <tr className="border-b border-line text-xs text-ink-muted">
                  <th scope="col" className="px-5 py-2 text-left font-medium">Item</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Qty</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Net</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">GST</th>
                  <th scope="col" className="px-5 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="tabular divide-y divide-line">
                {data.lines.map((line) => (
                  <tr key={line.lineId}>
                    <td className="px-5 py-2.5 font-sans">{line.name}</td>
                    <td className="px-3 py-2.5 text-right">{line.qty}</td>
                    <td className="px-3 py-2.5 text-right text-ink-muted">{moneyExact(line.net)}</td>
                    <td className="px-3 py-2.5 text-right text-ink-muted">{moneyExact(line.tax)}</td>
                    <td className="px-5 py-2.5 text-right">{moneyExact(line.gross)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="tabular space-y-1.5 border-t border-line px-5 py-4 text-sm">
            <Row label="Net" value={moneyExact(data.net)} />
            <Row label="GST" value={moneyExact(data.tax)} />
            {data.discount > 0 && <Row label={`Discount${data.discountReason ? ` (${data.discountReason})` : ""}`} value={`− ${moneyExact(data.discount)}`} note="Applied before GST" />}
            {data.loyalty > 0 && <Row label={`Loyalty (${data.loyaltyPoints} points)`} value={`− ${moneyExact(data.loyalty)}`} />}
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd>{moneyExact(data.total)}</dd>
            </div>
            {data.splitPeople > 1 && (
              <p className="pt-1 text-xs text-ink-subtle">
                Split {data.splitPeople} ways: {data.shares.map((share) => money(share)).join(" · ")}
              </p>
            )}
          </dl>
        </Card>

        <Card className="self-start">
          <CardHeader title="Payments" />
          <dl className="tabular grid grid-cols-3 divide-x divide-line border-b border-line text-center">
            <div className="px-2 py-3">
              <dt className="text-xs text-ink-muted">Received</dt>
              <dd className="font-semibold">{money(received)}</dd>
            </div>
            <div className="px-2 py-3">
              <dt className="text-xs text-ink-muted">To confirm</dt>
              <dd className="font-semibold">{money(pending)}</dd>
            </div>
            <div className="px-2 py-3">
              <dt className="text-xs text-ink-muted">Due</dt>
              <dd className={due > 0 && !isVoid ? "font-semibold text-chili-600" : "font-semibold"}>{money(isVoid ? 0 : due)}</dd>
            </div>
          </dl>
          {data.payments.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-subtle">No payments yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.payments.map((payment) => (
                <li key={payment.id} className="space-y-2 px-5 py-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span>
                      <span className="tabular font-medium">{moneyExact(payment.amount)}</span>{" "}
                      <span className="text-ink-muted">{METHOD_LABEL[payment.method]}</span>
                    </span>
                    <PaymentBadge status={payment.status} />
                  </div>
                  <p className="text-xs text-ink-subtle">
                    {dateTime(payment.createdAt)}
                    {payment.reference && ` · Ref ${payment.reference}`}
                    {payment.refundedAmount > 0 && ` · ${money(payment.refundedAmount)} refunded`}
                  </p>
                  <div className="flex gap-2">
                    {payment.status === "pending" && (
                      <Button
                        size="sm"
                        icon={<CheckCircle2 className="size-3.5" />}
                        loading={confirm.isPending && confirm.variables === payment.id}
                        onClick={() => confirm.mutate(payment.id)}
                      >
                        Confirm received
                      </Button>
                    )}
                    {payment.status === "recorded" && can("payments.refund") && (
                      <Button size="sm" variant="ghost" icon={<Undo2 className="size-3.5" />} onClick={() => setRefunding(payment)}>
                        Refund
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {pending > 0 && (
            <p className="border-t border-line px-5 py-3 text-xs text-ink-muted">
              Guests mark UPI payments themselves. Check your UPI app before confirming.
            </p>
          )}
        </Card>
      </div>

      <PaymentDialog invoice={data} due={due} open={paying} onClose={() => setPaying(false)} />
      <RefundDialog payment={refunding} invoiceId={data.id} onClose={() => setRefunding(null)} />
      <ConfirmDialog
        open={voiding}
        onClose={() => setVoiding(false)}
        title={`Void ${data.number}?`}
        description={
          received > 0
            ? "Refund the payments on this invoice first. The API won’t void an invoice that still holds money."
            : "The invoice number stays used. Its items return to the table so they can be billed again, and any redeemed points are returned."
        }
        confirmLabel="Void invoice"
        reasonLabel="Why is it being voided?"
        pending={voidInvoice.isPending}
        onConfirm={(reason) => voidInvoice.mutate(reason)}
      />
    </>
  );
}

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">
        {label}
        {note && <span className="block text-xs text-ink-subtle">{note}</span>}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

function PaymentDialog({ invoice, due, open, onClose }: { invoice: InvoiceDetail; due: number; open: boolean; onClose: () => void }) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [amount, setAmount] = useState(() => due.toFixed(2));
  const [reference, setReference] = useState("");
  const [key, setKey] = useState(idempotencyKey);
  const [tried, setTried] = useState(false);

  // Fresh form and one idempotency key each time the dialog opens: a double
  // click or retry inside one attempt records the payment once.
  useOnChange(open, (isOpen) => {
    if (isOpen) {
      setMethod("cash");
      setAmount(due.toFixed(2));
      setReference("");
      setKey(idempotencyKey());
      setTried(false);
    }
  });

  const pay = useAction(billingApi.pay, {
    success: (payment) => `${money(payment.amount)} recorded`,
    invalidate: [qk.invoice(invoice.id), qk.invoices, qk.payments, qk.sessions],
    onSuccess: onClose,
  });
  const value = Number(amount);
  const error = !amount || Number.isNaN(value) || value <= 0 ? "Enter the amount received" : value > due + 0.05 ? `At most ${moneyExact(due)} is due` : undefined;

  return (
    <Dialog
      open={open}
      onClose={pay.isPending ? () => undefined : onClose}
      title="Record payment"
      description={`${invoice.number} · ${moneyExact(due)} due`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pay.isPending}>
            Cancel
          </Button>
          <Button
            loading={pay.isPending}
            onClick={() => {
              setTried(true);
              if (!error) pay.mutate({ invoiceId: invoice.id, method, amount: value, reference: reference.trim() || undefined, idempotencyKey: key });
            }}
          >
            Record {amount && !error ? money(value) : "payment"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Segmented
          label="Method"
          value={method}
          onChange={setMethod}
          options={[
            { value: "cash", label: "Cash" },
            { value: "upi", label: "UPI" },
            { value: "card", label: "Card" },
          ]}
        />
        <Field label="Amount (₹)" required error={tried ? error : undefined} hint="Take part payments for split bills.">
          {(props) => <Input {...props} type="number" min={0.01} step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}
        </Field>
        {method !== "cash" && (
          <Field label="Reference" hint={method === "upi" ? "UPI transaction ID, optional." : "Card slip number, optional."}>
            {(props) => <Input {...props} maxLength={80} value={reference} onChange={(e) => setReference(e.target.value)} />}
          </Field>
        )}
      </div>
    </Dialog>
  );
}

function RefundDialog({ payment, invoiceId, onClose }: { payment: Payment | null; invoiceId: string; onClose: () => void }) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const left = payment ? Math.round((payment.amount - payment.refundedAmount) * 100) / 100 : 0;
  useOnChange(payment?.id, (id) => {
    if (id) {
      setAmount(left.toFixed(2));
      setReason("");
      setTried(false);
    }
  });
  const refund = useAction(({ id, reason, amount }: { id: string; reason: string; amount: number }) => billingApi.refund(id, reason, amount), {
    success: (row) => `Refund recorded. ${money(row.refundedAmount)} refunded on this payment.`,
    invalidate: [qk.invoice(invoiceId), qk.invoices, qk.payments],
    onSuccess: onClose,
  });
  const value = Number(amount);
  const errors = {
    amount: !amount || value <= 0 ? "Enter an amount" : value > left + 0.001 ? `At most ${moneyExact(left)} can be refunded` : undefined,
    reason: !reason.trim() ? "A refund needs a reason" : undefined,
  };
  return (
    <Dialog
      open={Boolean(payment)}
      onClose={refund.isPending ? () => undefined : onClose}
      title="Refund payment"
      description="This records a refund you’ve already paid back. It doesn’t move money."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={refund.isPending}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={refund.isPending}
            onClick={() => {
              setTried(true);
              if (payment && !errors.amount && !errors.reason) refund.mutate({ id: payment.id, reason: reason.trim(), amount: value });
            }}
          >
            Record refund
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Amount (₹)" required error={tried ? errors.amount : undefined}>
          {(props) => <Input {...props} type="number" min={0.01} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />}
        </Field>
        <Field label="Reason" required error={tried ? errors.reason : undefined} hint="Saved to the activity log.">
          {(props) => <Input {...props} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </div>
    </Dialog>
  );
}
