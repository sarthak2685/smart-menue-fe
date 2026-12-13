"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Building2, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Badge, Card, DataTable, EmptyState, ErrorState, ListSkeleton, PageHeader, Pagination, SearchInput, Stat, usePaged } from "@/components/ui/data";
import { Field, Input, Segmented } from "@/components/ui/field";
import { ConfirmDialog, Dialog } from "@/components/ui/overlay";
import { platformApi, qk } from "@/lib/endpoints";
import { number } from "@/lib/format";
import { useAction } from "@/lib/queries";
import type { PlatformOutlet } from "@/lib/types";

export default function AdminPage() {
  return (
    <RequirePermission capability="platform.outlets">
      <Outlets />
    </RequirePermission>
  );
}

function Outlets() {
  const outlets = useQuery({ queryKey: qk.platformOutlets, queryFn: platformApi.outlets });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | PlatformOutlet["status"]>("all");
  const [creating, setCreating] = useState(false);
  const [changing, setChanging] = useState<PlatformOutlet | null>(null);

  const setOutletStatus = useAction(
    ({ id, status }: { id: string; status: PlatformOutlet["status"] }) => platformApi.setStatus(id, status),
    {
      success: (row) => (row.status === "active" ? `${row.name} reactivated` : `${row.name} suspended`),
      invalidate: [qk.platformOutlets],
      onSuccess: () => setChanging(null),
    },
  );

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (outlets.data ?? []).filter(
      (row) =>
        (status === "all" || row.status === status) &&
        (!term || row.name.toLowerCase().includes(term) || row.ownerEmail.toLowerCase().includes(term)),
    );
  }, [outlets.data, search, status]);
  const paged = usePaged(rows, 20);
  const active = (outlets.data ?? []).filter((row) => row.status === "active").length;

  return (
    <>
      <PageHeader
        title="Outlets"
        description="Every restaurant on Smart Menu. Suspending an outlet signs its staff out and closes its guest menus until reactivated."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
            New outlet
          </Button>
        }
      />
      <Card className="mb-6 grid grid-cols-3 divide-x divide-line">
        <Stat label="Outlets" value={outlets.isPending ? "…" : number(outlets.data?.length ?? 0)} />
        <Stat label="Active" value={outlets.isPending ? "…" : number(active)} />
        <Stat label="Suspended" value={outlets.isPending ? "…" : number((outlets.data?.length ?? 0) - active)} />
      </Card>
      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <SearchInput value={search} onChange={setSearch} placeholder="Outlet name or owner email" className="sm:w-80" />
          <Segmented
            size="sm"
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "active", label: "Active" },
              { value: "suspended", label: "Suspended" },
            ]}
          />
        </div>
        {outlets.isPending ? (
          <ListSkeleton />
        ) : outlets.isError ? (
          <ErrorState error={outlets.error} onRetry={() => void outlets.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState icon={<Building2 className="size-5" />} title={outlets.data.length ? "No outlets match" : "No outlets yet"} />
        ) : (
          <>
            <DataTable
              caption="Outlets"
              rows={paged.slice}
              rowKey={(row) => row.id}
              columns={[
                {
                  key: "name",
                  header: "Outlet",
                  cell: (row) => (
                    <span>
                      <span className="block font-medium">{row.name}</span>
                      <span className="block text-xs text-ink-subtle">{row.gstin || "No GSTIN"}</span>
                    </span>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  cell: (row) => <Badge tone={row.status === "active" ? "leaf" : "chili"}>{row.status === "active" ? "Active" : "Suspended"}</Badge>,
                },
                { key: "owner", header: "Owner", cell: (row) => <span className="text-ink-muted">{row.ownerEmail || "—"}</span> },
                {
                  key: "action",
                  header: "",
                  align: "right",
                  cell: (row) => (
                    <Button size="sm" variant={row.status === "active" ? "quiet-danger" : "secondary"} onClick={() => setChanging(row)}>
                      {row.status === "active" ? "Suspend" : "Reactivate"}
                    </Button>
                  ),
                },
              ]}
            />
            <Pagination {...paged} />
          </>
        )}
      </Card>
      <CreateOutletDialog open={creating} onClose={() => setCreating(false)} />
      <ConfirmDialog
        open={Boolean(changing)}
        onClose={() => setChanging(null)}
        title={changing?.status === "active" ? `Suspend ${changing?.name}?` : `Reactivate ${changing?.name ?? ""}?`}
        description={
          changing?.status === "active"
            ? "Staff are signed out on their next request and guest QR menus stop working. Data is kept."
            : "Staff can sign in again and guest QR menus work again."
        }
        confirmLabel={changing?.status === "active" ? "Suspend outlet" : "Reactivate"}
        tone={changing?.status === "active" ? "danger" : "primary"}
        pending={setOutletStatus.isPending}
        onConfirm={() => changing && setOutletStatus.mutate({ id: changing.id, status: changing.status === "active" ? "suspended" : "active" })}
      />
    </>
  );
}

// Mirrors CreateOutletDto in be/src/modules/outlets/outlets.controller.ts.
const schema = z.object({
  outletName: z.string().trim().min(1, "Name the outlet").max(80),
  ownerName: z.string().trim().min(1, "Enter the owner’s name").max(80),
  ownerEmail: z.string().trim().email("Enter a valid email"),
  ownerPassword: z.string().min(8, "Use at least 8 characters").max(72),
});
type Values = z.infer<typeof schema>;

function CreateOutletDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  useEffect(() => {
    if (open) reset({ outletName: "", ownerName: "", ownerEmail: "", ownerPassword: "" });
  }, [open, reset]);
  const create = useAction(platformApi.createOutlet, {
    success: (row) => `${row.name} created`,
    invalidate: [qk.platformOutlets],
    onSuccess: onClose,
  });
  const submit = handleSubmit((values) => create.mutate(values));
  return (
    <Dialog
      open={open}
      onClose={create.isPending ? () => undefined : onClose}
      title="New outlet"
      description="Creates the outlet and its owner account. If the email already has an account, that person becomes owner of this outlet too and keeps their existing password."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
            Cancel
          </Button>
          <Button loading={create.isPending} onClick={() => void submit()}>
            Create outlet
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Outlet name" required error={errors.outletName?.message}>
          {(props) => <Input {...props} {...register("outletName")} />}
        </Field>
        <Field label="Owner name" required error={errors.ownerName?.message}>
          {(props) => <Input {...props} {...register("ownerName")} />}
        </Field>
        <Field label="Owner email" required error={errors.ownerEmail?.message}>
          {(props) => <Input {...props} type="email" autoComplete="off" {...register("ownerEmail")} />}
        </Field>
        <Field label="Owner password" required error={errors.ownerPassword?.message} hint="Used only for a new account.">
          {(props) => <Input {...props} type="text" autoComplete="new-password" {...register("ownerPassword")} />}
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
