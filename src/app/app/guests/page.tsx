"use client";

import { Cake, Megaphone, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, DataTable, EmptyState, ErrorState, ListSkeleton, PageHeader, Pagination, SearchInput, Stat, usePaged } from "@/components/ui/data";
import { Field, Input, Select } from "@/components/ui/field";
import { Dialog } from "@/components/ui/overlay";
import { loyaltyApi, qk } from "@/lib/endpoints";
import { dateOnly, number } from "@/lib/format";
import { useAction, useLoyalty, useOutlet } from "@/lib/queries";
import type { LoyaltyAccount } from "@/lib/types";
import { useOnChange } from "@/lib/hooks";

export default function GuestsPage() {
  return (
    <RequirePermission capability="loyalty.manage">
      <Guests />
    </RequirePermission>
  );
}

type Sort = "points" | "recent" | "lapsed";

function Guests() {
  const accounts = useLoyalty();
  const outlet = useOutlet();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("points");
  const [birthdayFor, setBirthdayFor] = useState<LoyaltyAccount | null>(null);
  const [winback, setWinback] = useState(false);

  const rows = useMemo(() => {
    const term = search.replace(/\D/g, "");
    const list = (accounts.data ?? []).filter((row) => !term || row.phone.includes(term));
    const time = (row: LoyaltyAccount) => (row.lastVisitAt ? new Date(row.lastVisitAt).getTime() : 0);
    return [...list].sort((a, b) => (sort === "points" ? b.points - a.points : sort === "recent" ? time(b) - time(a) : time(a) - time(b)));
  }, [accounts.data, search, sort]);
  const paged = usePaged(rows, 20);
  const totalPoints = (accounts.data ?? []).reduce((sum, row) => sum + row.points, 0);

  return (
    <>
      <PageHeader
        title="Loyalty guests"
        description={
          outlet.data
            ? `Guests join by verifying their phone at the table. They earn 1 point per ${number(outlet.data.loyaltyRupeesPerPoint)} rupees paid; each point is worth ₹${outlet.data.pointValue}.`
            : "Guests join by verifying their phone at the table."
        }
        actions={
          <Button variant="secondary" icon={<Megaphone className="size-4" />} onClick={() => setWinback(true)}>
            Win back lapsed guests
          </Button>
        }
      />
      <Card className="mb-6 grid grid-cols-2 divide-x divide-line">
        <Stat label="Members" value={accounts.isPending ? "…" : number(accounts.data?.length ?? 0)} hint="Shows up to 100" />
        <Stat label="Points outstanding" value={accounts.isPending ? "…" : number(totalPoints)} />
      </Card>
      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <SearchInput value={search} onChange={setSearch} placeholder="Search phone number" className="sm:w-64" />
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="sm:w-48">
            <option value="points">Most points</option>
            <option value="recent">Visited recently</option>
            <option value="lapsed">Longest since visit</option>
          </Select>
        </div>
        {accounts.isPending ? (
          <ListSkeleton />
        ) : accounts.isError ? (
          <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Users className="size-5" />}
            title={accounts.data.length ? "No guest with that number" : "No members yet"}
            description={accounts.data.length ? undefined : "Guests see “Join and earn points” on the table page."}
          />
        ) : (
          <>
            <DataTable
              caption="Loyalty members"
              rows={paged.slice}
              rowKey={(row) => row.id}
              columns={[
                { key: "phone", header: "Phone", cell: (row) => <span className="tabular font-medium">{row.phone}</span> },
                { key: "points", header: "Points", align: "right", cell: (row) => <span className="font-semibold">{number(row.points)}</span> },
                { key: "visit", header: "Last paid visit", cell: (row) => <span className="text-ink-muted">{row.lastVisitAt ? dateOnly(row.lastVisitAt) : "—"}</span> },
                {
                  key: "birthday",
                  header: "Birthday",
                  cell: (row) => (
                    <button type="button" onClick={() => setBirthdayFor(row)} className="inline-flex items-center gap-1.5 text-sm text-leaf-700 hover:underline">
                      <Cake className="size-3.5" />
                      {row.birthday || "Add"}
                    </button>
                  ),
                },
              ]}
            />
            <Pagination {...paged} />
          </>
        )}
      </Card>
      <BirthdayDialog account={birthdayFor} onClose={() => setBirthdayFor(null)} />
      <WinbackDialog open={winback} onClose={() => setWinback(false)} />
    </>
  );
}

function BirthdayDialog({ account, onClose }: { account: LoyaltyAccount | null; onClose: () => void }) {
  const [value, setValue] = useState(account?.birthday ?? "");
  useOnChange(account, (next) => setValue(next?.birthday ?? ""));
  const save = useAction(({ id, birthday }: { id: string; birthday: string }) => loyaltyApi.setBirthday(id, birthday), {
    success: "Birthday saved",
    invalidate: [qk.loyalty],
    onSuccess: onClose,
  });
  return (
    <Dialog
      open={Boolean(account)}
      onClose={onClose}
      title="Guest birthday"
      description={account?.phone}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={() => account && save.mutate({ id: account.id, birthday: value })}>
            Save
          </Button>
        </>
      }
    >
      <Field label="Birthday" hint="Day and month are enough. Saved as entered.">
        {(props) => <Input {...props} maxLength={10} placeholder="DD-MM" value={value} onChange={(e) => setValue(e.target.value)} />}
      </Field>
    </Dialog>
  );
}

function WinbackDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [days, setDays] = useState("30");
  const [result, setResult] = useState<number | null>(null);
  useOnChange(open, (isOpen) => {
    if (isOpen) {
      setDays("30");
      setResult(null);
    }
  });
  const run = useAction((inactiveDays: number) => loyaltyApi.winback(inactiveDays), {
    invalidate: [qk.notifications],
    onSuccess: (data) => setResult(data.queued),
  });
  const value = Number(days);
  const invalid = !Number.isInteger(value) || value < 1 || value > 365;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Win back lapsed guests"
      description="Queues a “we miss you” message to every member who hasn’t paid a visit in this many days. Each guest gets at most one per day."
      size="sm"
      footer={
        result === null ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button loading={run.isPending} disabled={invalid} onClick={() => run.mutate(value)}>
              Queue messages
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>Done</Button>
        )
      }
    >
      {result === null ? (
        <Field label="Not seen for (days)" required error={invalid ? "Between 1 and 365" : undefined}>
          {(props) => <Input {...props} type="number" min={1} max={365} value={days} onChange={(e) => setDays(e.target.value)} />}
        </Field>
      ) : (
        <div className="space-y-2 text-sm">
          <p>
            <span className="tabular font-semibold">{result}</span> {result === 1 ? "message" : "messages"} queued.
          </p>
          <p className="text-ink-muted">
            Track them under Activity → Messages. Note: this server has no SMS or WhatsApp provider connected yet, so
            queued messages are marked sent without being delivered.
          </p>
        </div>
      )}
    </Dialog>
  );
}
