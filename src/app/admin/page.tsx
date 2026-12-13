"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Building2, MoreHorizontal, Plus, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { RequirePermission } from "@/components/auth/guards";
import { Button, IconButton } from "@/components/ui/button";
import { Badge, Card, DataTable, EmptyState, ErrorState, ListSkeleton, PageHeader, Pagination, SearchInput, Stat, usePaged } from "@/components/ui/data";
import { Field, Input, Segmented } from "@/components/ui/field";
import { ConfirmDialog, Dialog } from "@/components/ui/overlay";
import { platformApi, qk } from "@/lib/endpoints";
import { number } from "@/lib/format";
import { useAction } from "@/lib/queries";
import { useIsClient } from "@/lib/hooks";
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
  const [viewing, setViewing] = useState<PlatformOutlet | null>(null);
  const [editing, setEditing] = useState<PlatformOutlet | null>(null);
  const [changing, setChanging] = useState<PlatformOutlet | null>(null);
  const [removing, setRemoving] = useState<PlatformOutlet | null>(null);

  const setOutletStatus = useAction(
    ({ id, status }: { id: string; status: PlatformOutlet["status"] }) => platformApi.setStatus(id, status),
    {
      success: (row) => (row.status === "active" ? `${row.name} reactivated` : `${row.name} suspended`),
      invalidate: [qk.platformOutlets],
      onSuccess: () => setChanging(null),
    },
  );
  const deleteOutlet = useAction((id: string) => platformApi.deleteOutlet(id), {
    success: "Outlet deleted",
    invalidate: [qk.platformOutlets],
    onSuccess: () => setRemoving(null),
  });

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (outlets.data ?? []).filter(
      (row) =>
        (status === "all" || row.status === status) &&
        (!term ||
          row.name.toLowerCase().includes(term) ||
          row.ownerEmail.toLowerCase().includes(term) ||
          row.ownerName.toLowerCase().includes(term)),
    );
  }, [outlets.data, search, status]);
  const paged = usePaged(rows, 20);
  const active = (outlets.data ?? []).filter((row) => row.status === "active").length;

  return (
    <>
      <PageHeader
        title="Outlets"
        description="Every restaurant on Smart Menu. Each owner email is one account. Suspending an outlet signs its staff out and closes its guest menus until reactivated."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<RefreshCw className="size-4" />}
              loading={outlets.isFetching && !outlets.isPending}
              onClick={() => void outlets.refetch()}
            >
              Refresh
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
              New outlet
            </Button>
          </>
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
                {
                  key: "owner",
                  header: "Owner",
                  cell: (row) => (
                    <span>
                      <span className="block text-ink">{row.ownerName || "—"}</span>
                      <span className="block text-xs text-ink-muted">{row.ownerEmail || "—"}</span>
                    </span>
                  ),
                },
                {
                  key: "action",
                  header: "",
                  align: "right",
                  cell: (row) => (
                    <RowMenu
                      label={`Actions for ${row.name}`}
                      items={[
                        { label: "View", onSelect: () => setViewing(row) },
                        { label: "Edit", onSelect: () => setEditing(row) },
                        {
                          label: row.status === "active" ? "Suspend" : "Activate",
                          onSelect: () => setChanging(row),
                        },
                        { label: "Delete", tone: "danger", onSelect: () => setRemoving(row) },
                      ]}
                    />
                  ),
                },
              ]}
            />
            <Pagination {...paged} />
          </>
        )}
      </Card>
      <CreateOutletDialog open={creating} onClose={() => setCreating(false)} />
      <ViewOutletDialog outlet={viewing} onClose={() => setViewing(null)} />
      <EditOutletDialog outlet={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={Boolean(changing)}
        onClose={() => setChanging(null)}
        title={changing?.status === "active" ? `Suspend ${changing?.name}?` : `Activate ${changing?.name ?? ""}?`}
        description={
          changing?.status === "active"
            ? "Staff are signed out on their next request and guest QR menus stop working. Data is kept."
            : "Staff can sign in again and guest QR menus work again."
        }
        confirmLabel={changing?.status === "active" ? "Suspend outlet" : "Activate"}
        tone={changing?.status === "active" ? "danger" : "primary"}
        pending={setOutletStatus.isPending}
        onConfirm={() => changing && setOutletStatus.mutate({ id: changing.id, status: changing.status === "active" ? "suspended" : "active" })}
      />
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title={`Delete ${removing?.name ?? "outlet"}?`}
        description="This removes the outlet, its staff accounts, menu, tables, bills, and loyalty data. This cannot be undone."
        confirmLabel="Delete outlet"
        pending={deleteOutlet.isPending}
        onConfirm={() => removing && deleteOutlet.mutate(removing.id)}
      />
    </>
  );
}

function RowMenu({
  label,
  items,
}: {
  label: string;
  items: { label: string; onSelect: () => void; tone?: "danger" }[];
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const mounted = useIsClient();
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = button.current?.getBoundingClientRect();
      if (!rect) return;
      const width = 168;
      setPos({
        top: rect.bottom + 6,
        left: Math.max(8, rect.right - width),
      });
    };
    place();
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (button.current?.contains(target) || menu.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <IconButton
        ref={button}
        label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
      >
        <MoreHorizontal className="size-5" />
      </IconButton>
      {mounted &&
        open &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            aria-label={label}
            className="fixed z-50 min-w-[168px] rounded-md border border-line bg-surface py-1 shadow-float"
            style={{ top: pos.top, left: pos.left }}
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={
                  item.tone === "danger"
                    ? "block w-full px-3 py-2 text-left text-sm text-chili-600 hover:bg-chili-50"
                    : "block w-full px-3 py-2 text-left text-sm text-ink hover:bg-surface-2"
                }
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
              >
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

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
    setError,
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
  const submit = handleSubmit(async (values) => {
    try {
      await create.mutateAsync(values);
    } catch (error) {
      if (error && typeof error === "object" && "status" in error && (error as { status: number }).status === 409) {
        setError("ownerEmail", { message: "This email already has an account. Use a new owner email." });
      }
    }
  });
  return (
    <Dialog
      open={open}
      onClose={create.isPending ? () => undefined : onClose}
      title="New outlet"
      description="Creates the outlet and a new owner login. Each email can belong to only one account, including the superadmin email."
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
        <Field label="Owner email" required error={errors.ownerEmail?.message} hint="Must be unused. One email, one account.">
          {(props) => <Input {...props} type="email" autoComplete="off" {...register("ownerEmail")} />}
        </Field>
        <Field label="Owner password" required error={errors.ownerPassword?.message} hint="At least 8 characters.">
          {(props) => <Input {...props} type="text" autoComplete="new-password" {...register("ownerPassword")} />}
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

function ViewOutletDialog({ outlet, onClose }: { outlet: PlatformOutlet | null; onClose: () => void }) {
  const detail = useQuery({
    queryKey: [...qk.platformOutlets, outlet?.id],
    queryFn: () => platformApi.outlet(outlet!.id),
    enabled: Boolean(outlet),
  });
  const row = detail.data ?? outlet;
  return (
    <Dialog open={Boolean(outlet)} onClose={onClose} title={row?.name ?? "Outlet"} description="Outlet details for platform admin.">
      {row && (
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <Detail label="Status" value={row.status === "active" ? "Active" : "Suspended"} />
          <Detail label="Slug" value={row.slug} />
          <Detail label="Owner" value={row.ownerName || "—"} />
          <Detail label="Owner email" value={row.ownerEmail || "—"} />
          <Detail label="GSTIN" value={row.gstin || "—"} />
          <Detail label="FSSAI" value={row.fssai || "—"} />
          <Detail label="UPI" value={row.upiId || "—"} />
          <Detail label="Invoice prefix" value={row.invoicePrefix} />
          <Detail label="Service style" value={row.serviceStyle} />
          <Detail label="Menu skin" value={row.menuSkin} />
          <Detail label="Order OTP" value={row.requireOrderOtp ? "Required" : "Off"} />
          <Detail label="Loyalty" value={`₹${row.loyaltyRupeesPerPoint} = ${row.pointValue} pt`} />
        </dl>
      )}
    </Dialog>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-subtle">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink">{value}</dd>
    </div>
  );
}

const editSchema = z.object({
  name: z.string().trim().min(1, "Name the outlet").max(80),
  ownerName: z.string().trim().min(1, "Enter the owner’s name").max(80),
  gstin: z.string().trim().max(20),
  fssai: z.string().trim().max(20),
});
type EditValues = z.infer<typeof editSchema>;

function EditOutletDialog({ outlet, onClose }: { outlet: PlatformOutlet | null; onClose: () => void }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditValues>({ resolver: zodResolver(editSchema) });
  useEffect(() => {
    if (outlet) {
      reset({
        name: outlet.name,
        ownerName: outlet.ownerName,
        gstin: outlet.gstin,
        fssai: outlet.fssai,
      });
    }
  }, [outlet, reset]);
  const save = useAction(
    (values: EditValues) => platformApi.updateOutlet(outlet!.id, values),
    {
      success: (row) => `${row.name} updated`,
      invalidate: [qk.platformOutlets],
      onSuccess: onClose,
    },
  );
  const submit = handleSubmit((values) => save.mutate(values));
  return (
    <Dialog
      open={Boolean(outlet)}
      onClose={save.isPending ? () => undefined : onClose}
      title="Edit outlet"
      description="Owner email stays the same. One email is one account."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={() => void submit()}>
            Save
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Outlet name" required error={errors.name?.message}>
          {(props) => <Input {...props} {...register("name")} />}
        </Field>
        <Field label="Owner name" required error={errors.ownerName?.message}>
          {(props) => <Input {...props} {...register("ownerName")} />}
        </Field>
        <Field label="GSTIN" error={errors.gstin?.message}>
          {(props) => <Input {...props} {...register("gstin")} />}
        </Field>
        <Field label="FSSAI" error={errors.fssai?.message}>
          {(props) => <Input {...props} {...register("fssai")} />}
        </Field>
        <Field label="Owner email" hint="Emails cannot be reused or changed here.">
          {(props) => <Input {...props} value={outlet?.ownerEmail ?? ""} disabled />}
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
