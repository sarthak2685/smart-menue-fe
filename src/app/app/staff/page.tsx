"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAuth } from "@/components/auth/auth-provider";
import { CanAccess, RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Badge, Card, DataTable, EmptyState, ErrorState, ListSkeleton, PageHeader, Pagination, SearchInput, usePaged } from "@/components/ui/data";
import { Field, Input, Select } from "@/components/ui/field";
import { Dialog } from "@/components/ui/overlay";
import { ApiError } from "@/lib/api-client";
import { outletApi, qk } from "@/lib/endpoints";
import { initials } from "@/lib/format";
import { creatableStaffRoles, ROLE_LABEL } from "@/lib/permissions";
import { useAction, useStaff } from "@/lib/queries";
import type { Role } from "@/lib/types";

export default function StaffPage() {
  return (
    <RequirePermission capability="staff.view">
      <Staff />
    </RequirePermission>
  );
}

const ROLE_HELP: Record<"manager" | "waiter" | "chef", string> = {
  manager: "Runs service: menu, tables, shifts, billing, offers and reports.",
  waiter: "Takes orders and answers calls for assigned sections.",
  chef: "Works the ticket board and marks dishes sold out.",
};

function Staff() {
  const { me } = useAuth();
  const staff = useStaff();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"all" | Role>("all");
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (staff.data ?? [])
      .filter((row) => role === "all" || row.role === role)
      .filter((row) => !term || row.name.toLowerCase().includes(term) || row.email.toLowerCase().includes(term));
  }, [staff.data, search, role]);
  const paged = usePaged(rows, 15);

  return (
    <>
      <PageHeader
        title="Staff"
        description="Everyone with an account at this outlet. Each person signs in with their own email."
        actions={
          <CanAccess capability="staff.create">
            <Button icon={<UserPlus className="size-4" />} onClick={() => setAdding(true)}>
              Add staff
            </Button>
          </CanAccess>
        }
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email" className="sm:w-72" />
          <Select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="sm:w-44">
            <option value="all">All roles</option>
            {(["owner", "manager", "waiter", "chef"] as const).map((value) => (
              <option key={value} value={value}>
                {ROLE_LABEL[value]}
              </option>
            ))}
          </Select>
        </div>
        {staff.isPending ? (
          <ListSkeleton />
        ) : staff.isError ? (
          <ErrorState error={staff.error} onRetry={() => void staff.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState icon={<Users className="size-5" />} title="No one matches" description="Try a different search or role." />
        ) : (
          <>
            <DataTable
              caption="Staff"
              rows={paged.slice}
              rowKey={(row) => row.membershipId}
              columns={[
                {
                  key: "name",
                  header: "Name",
                  cell: (row) => (
                    <span className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-leaf-50 text-xs font-semibold text-leaf-800">
                        {initials(row.name)}
                      </span>
                      <span>
                        <span className="block font-medium">
                          {row.name}
                          {row.userId === me?.user.id && <span className="ml-1.5 text-xs font-normal text-ink-subtle">(you)</span>}
                        </span>
                        <span className="block text-xs text-ink-subtle sm:hidden">{row.email}</span>
                      </span>
                    </span>
                  ),
                },
                { key: "role", header: "Role", cell: (row) => <Badge tone={row.role === "owner" ? "ink" : row.role === "manager" ? "leaf" : "neutral"}>{ROLE_LABEL[row.role]}</Badge> },
                { key: "email", header: "Email", cell: (row) => <span className="text-ink-muted">{row.email}</span>, hideOnMobile: true },
              ]}
            />
            <Pagination {...paged} />
          </>
        )}
      </Card>
      <p className="mt-4 text-xs text-ink-subtle">
        Removing staff or changing their role isn’t available yet. Contact the Smart Menu team to deactivate an account.
      </p>
      <AddStaffDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

// Mirrors StaffDto in be/src/modules/outlets/outlets.controller.ts.
const schema = z.object({
  name: z.string().trim().min(1, "Enter their name").max(80),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters"),
  role: z.enum(["manager", "waiter", "chef"]),
});
type Values = z.infer<typeof schema>;

function AddStaffDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { role } = useAuth();
  const allowed = creatableStaffRoles(role);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { role: "waiter" } });
  useEffect(() => {
    if (open) reset({ name: "", email: "", password: "", role: "waiter" });
  }, [open, reset]);

  const create = useAction(outletApi.createStaff, {
    success: (row) => `${row.name} can now sign in as ${ROLE_LABEL[row.role].toLowerCase()}`,
    invalidate: [qk.staff],
    onSuccess: onClose,
  });
  const submit = handleSubmit((values) =>
    create.mutate(values, {
      onError: (error) => {
        if (error instanceof ApiError && error.status === 409) setError("email", { message: "This email already has an account" });
      },
    }),
  );
  const selected = watch("role");

  return (
    <Dialog
      open={open}
      onClose={create.isPending ? () => undefined : onClose}
      title="Add staff"
      description="Share the email and password with them in person. They can sign in straight away."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
            Cancel
          </Button>
          <Button loading={create.isPending} onClick={() => void submit()}>
            Add staff
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" required error={errors.name?.message}>
          {(props) => <Input {...props} autoComplete="off" {...register("name")} />}
        </Field>
        <Field label="Email" required error={errors.email?.message}>
          {(props) => <Input {...props} type="email" autoComplete="off" {...register("email")} />}
        </Field>
        <Field label="Temporary password" required error={errors.password?.message} hint="At least 8 characters.">
          {(props) => <Input {...props} type="text" autoComplete="new-password" {...register("password")} />}
        </Field>
        <Field label="Role" required hint={ROLE_HELP[selected]}>
          {(props) => (
            <Select {...props} {...register("role")}>
              {allowed.map((value) => (
                <option key={value} value={value}>
                  {ROLE_LABEL[value]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
