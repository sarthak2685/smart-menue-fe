"use client";

import clsx from "clsx";
import { FolderPlus, Pencil, Plus, Soup, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { DietMark } from "@/components/brand";
import { useAuth } from "@/components/auth/auth-provider";
import { CanAccess, RequirePermission } from "@/components/auth/guards";
import { ItemFormDrawer } from "@/components/menu/item-form";
import { Button, IconButton } from "@/components/ui/button";
import { Badge, Card, EmptyState, ErrorState, ListSkeleton, PageHeader, SearchInput } from "@/components/ui/data";
import { Field, Input, Segmented, Switch } from "@/components/ui/field";
import { ConfirmDialog, Dialog } from "@/components/ui/overlay";
import { catalogApi, qk } from "@/lib/endpoints";
import { money, STATION_LABEL } from "@/lib/format";
import { useAction, useCatalog } from "@/lib/queries";
import type { Item } from "@/lib/types";

export default function MenuPage() {
  return (
    <RequirePermission capability="menu.view">
      <Menu />
    </RequirePermission>
  );
}

type Filter = "all" | "available" | "soldout" | "removed";

function Menu() {
  const { role, can } = useAuth();
  const catalog = useCatalog();
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Item | null>(null);
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<Item | null>(null);
  const [addingCategory, setAddingCategory] = useState(false);

  const toggle = useAction(({ id, soldOut }: { id: string; soldOut: boolean }) => catalogApi.setSoldOut(id, soldOut), {
    success: (item) => (item.soldOut ? `${item.nameEn} marked sold out` : `${item.nameEn} is back on`),
    invalidate: [qk.catalog],
  });
  const remove = useAction((id: string) => catalogApi.remove(id), {
    success: (item) => `${item.nameEn} removed from the menu`,
    invalidate: [qk.catalog],
    onSuccess: () => setRemoving(null),
  });

  const categories = catalog.data?.categories ?? [];
  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (catalog.data?.items ?? []).filter((item) => {
      if (filter === "removed" ? item.active : !item.active) return false;
      if (filter === "available" && item.soldOut) return false;
      if (filter === "soldout" && !item.soldOut) return false;
      if (category !== "all" && item.categoryId !== category) return false;
      return !term || item.nameEn.toLowerCase().includes(term) || item.nameHi.includes(term);
    });
  }, [catalog.data, search, filter, category]);

  const countFor = (id: string) => (catalog.data?.items ?? []).filter((item) => item.active && item.categoryId === id).length;
  const manage = can("menu.manage");
  const description =
    role === "chef"
      ? "Mark dishes sold out when you run out. Guests and waiters can’t order them until you switch them back on."
      : role === "waiter"
        ? "The menu guests see, with prices before tax."
        : "Everything guests see when they scan a table’s QR code.";

  return (
    <>
      <PageHeader
        title={role === "chef" ? "Availability" : "Menu"}
        description={description}
        actions={
          <CanAccess capability="menu.manage">
            <Button variant="secondary" icon={<FolderPlus className="size-4" />} onClick={() => setAddingCategory(true)}>
              Category
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)} disabled={!categories.length}>
              Add dish
            </Button>
          </CanAccess>
        }
      />

      {catalog.isPending ? (
        <Card>
          <ListSkeleton rows={8} />
        </Card>
      ) : catalog.isError ? (
        <Card>
          <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
        </Card>
      ) : categories.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Soup className="size-5" />}
            title="Start your menu with a category"
            description={manage ? "Categories group dishes on the guest menu, like Starters, Mains or Drinks." : "The owner or a manager hasn’t added the menu yet."}
            action={
              manage && (
                <Button icon={<FolderPlus className="size-4" />} onClick={() => setAddingCategory(true)}>
                  Add first category
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="Categories" className="lg:sticky lg:top-24 lg:self-start">
            <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 scrollbar-none lg:mx-0 lg:flex-col lg:px-0">
              {[{ id: "all", nameEn: "All dishes", nameHi: "" }, ...categories].map((row) => (
                <li key={row.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setCategory(row.id)}
                    aria-current={category === row.id ? "true" : undefined}
                    className={clsx(
                      "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm",
                      category === row.id ? "bg-leaf-900 font-semibold text-on-brand" : "text-ink-muted hover:bg-surface hover:text-ink",
                    )}
                  >
                    {row.nameEn}
                    {row.id !== "all" && <span className="tabular text-xs opacity-70">{countFor(row.id)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <Card>
            <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <SearchInput value={search} onChange={setSearch} placeholder="Search dishes" className="sm:w-64" />
              <Segmented
                size="sm"
                label="Show"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "All" },
                  { value: "available", label: "Available" },
                  { value: "soldout", label: "Sold out" },
                  ...(manage ? [{ value: "removed" as const, label: "Removed" }] : []),
                ]}
              />
            </div>
            {items.length === 0 ? (
              <EmptyState
                title={filter === "removed" ? "No removed dishes" : "No dishes here"}
                description={manage && filter === "all" ? "Add a dish to this category." : "Try another filter or search."}
              />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- owner-supplied external URL
                      <img src={item.imageUrl} alt="" loading="lazy" className="size-12 shrink-0 rounded-md object-cover" />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-leaf-50 text-leaf-700">
                        <Soup className="size-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <DietMark veg={item.veg} />
                        <span className="truncate">{item.nameEn}</span>
                        {item.nameHi && (
                          <span lang="hi" className="hidden truncate text-ink-subtle sm:inline">
                            {item.nameHi}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        <span className="tabular">{money(item.price)}</span>
                        {item.taxMode === "inclusive" ? " incl." : " +"} {item.taxRate}% GST · {STATION_LABEL[item.station]}
                        {item.variants.length > 0 && ` · ${item.variants.length} sizes`}
                        {item.modifierGroups.length > 0 && " · add-ons"}
                      </p>
                    </div>
                    {!item.active ? (
                      <Badge>Removed</Badge>
                    ) : can("menu.availability") ? (
                      <div className="w-44">
                        <Switch
                          label={item.soldOut ? "Sold out" : "Available"}
                          checked={!item.soldOut}
                          disabled={toggle.isPending && toggle.variables?.id === item.id}
                          onChange={(available) => toggle.mutate({ id: item.id, soldOut: !available })}
                        />
                      </div>
                    ) : item.soldOut ? (
                      <Badge tone="chili">Sold out</Badge>
                    ) : null}
                    {manage && item.active && (
                      <div className="flex gap-1">
                        <IconButton label={`Edit ${item.nameEn}`} onClick={() => setEditing(item)}>
                          <Pencil className="size-4" />
                        </IconButton>
                        <IconButton label={`Remove ${item.nameEn}`} onClick={() => setRemoving(item)} className="hover:text-chili-600">
                          <Trash2 className="size-4" />
                        </IconButton>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {manage && (
        <ItemFormDrawer
          open={creating || Boolean(editing)}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          item={editing}
          categories={categories.filter((row) => row.active)}
          defaultCategoryId={category !== "all" ? category : (categories[0]?.id ?? "")}
        />
      )}
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.nameEn ?? "dish"}?`}
        description="It disappears from the guest menu and order screens. Past orders and invoices keep it. A removed dish can’t be restored yet, so to pause it, mark it sold out instead."
        confirmLabel="Remove dish"
        pending={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.id)}
      />
      <CategoryDialog open={addingCategory} onClose={() => setAddingCategory(false)} onCreated={(id) => setCategory(id)} />
    </>
  );
}

function CategoryDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [nameEn, setNameEn] = useState("");
  const [nameHi, setNameHi] = useState("");
  const [sort, setSort] = useState("0");
  const [tried, setTried] = useState(false);
  const create = useAction(catalogApi.createCategory, {
    success: (row) => `${row.nameEn} added`,
    invalidate: [qk.catalog],
    onSuccess: (row) => {
      onCreated(row.id);
      setNameEn("");
      setNameHi("");
      setSort("0");
      setTried(false);
      onClose();
    },
  });
  const error = !nameEn.trim() ? "Name the category" : nameEn.length > 80 ? "Up to 80 characters" : undefined;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add a category"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={create.isPending}
            onClick={() => {
              setTried(true);
              if (!error) create.mutate({ nameEn: nameEn.trim(), nameHi: nameHi.trim() || undefined, sort: Number(sort) || 0 });
            }}
          >
            Add category
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name (English)" required error={tried ? error : undefined}>
          {(props) => <Input {...props} maxLength={80} value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Starters" />}
        </Field>
        <Field label="Name (Hindi)">
          {(props) => <Input {...props} lang="hi" maxLength={80} value={nameHi} onChange={(e) => setNameHi(e.target.value)} />}
        </Field>
        <Field label="Menu order" hint="Lower numbers show first.">
          {(props) => <Input {...props} type="number" step={1} value={sort} onChange={(e) => setSort(e.target.value)} />}
        </Field>
      </div>
    </Dialog>
  );
}
