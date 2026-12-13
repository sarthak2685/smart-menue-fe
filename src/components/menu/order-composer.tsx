"use client";

import clsx from "clsx";
import { Plus, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import { DietMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton, SearchInput } from "@/components/ui/data";
import { Field, Input, Select } from "@/components/ui/field";
import { Drawer } from "@/components/ui/overlay";
import { qk, sessionsApi } from "@/lib/endpoints";
import { money } from "@/lib/format";
import { useAction, useCatalog, useSections, useTables } from "@/lib/queries";
import type { Item, TableSession } from "@/lib/types";
import { addToCart, cartCount, cartTotal, needsOptions, optionSummary, setQty, toOrderLines, type CartLine } from "./cart";
import { ItemOptionsDialog, QtyStepper } from "./item-options";

/**
 * Staff order entry. Waiters only get the tables of sections assigned to them
 * this shift — the API filters /floor/tables and rejects others.
 */
export function OrderComposer({
  open,
  onClose,
  tableId: fixedTableId,
  onPlaced,
}: {
  open: boolean;
  onClose: () => void;
  tableId?: string;
  onPlaced?: (session: TableSession) => void;
}) {
  const catalog = useCatalog();
  const tables = useTables();
  const sections = useSections();
  const [tableId, setTableId] = useState(fixedTableId ?? "");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [guestLabel, setGuestLabel] = useState("");
  const [picking, setPicking] = useState<Item | null>(null);
  const [tableError, setTableError] = useState(false);

  const effectiveTable = fixedTableId ?? tableId;
  const place = useAction(sessionsApi.order, {
    success: (result) => `Sent to kitchen for ${result.session.tableName}`,
    invalidate: [qk.sessions, qk.tickets, qk.live],
    onSuccess: (result) => {
      setCart([]);
      setGuestLabel("");
      onPlaced?.(result.session);
      onClose();
    },
  });

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (catalog.data?.items ?? []).filter(
      (item) =>
        item.active &&
        (category === "all" || item.categoryId === category) &&
        (!term || item.nameEn.toLowerCase().includes(term) || item.nameHi.includes(term)),
    );
  }, [catalog.data, search, category]);

  const categories = (catalog.data?.categories ?? []).filter((row) => row.active);
  const sectionName = (id: string) => sections.data?.find((row) => row.id === id)?.name ?? "";

  function add(item: Item) {
    if (needsOptions(item)) setPicking(item);
    else setCart((current) => addToCart(current, { item, modifierIds: [], qty: 1, notes: "" }));
  }

  function submit() {
    if (!effectiveTable) {
      setTableError(true);
      return;
    }
    place.mutate({ tableId: effectiveTable, guestLabel: guestLabel.trim() || undefined, lines: toOrderLines(cart) });
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="New order"
      description="Items go straight to their kitchen station as tickets."
      size="xl"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-sm text-ink-muted">
            <span className="tabular font-semibold text-ink">{cartCount(cart)}</span> items ·{" "}
            <span className="tabular font-semibold text-ink">{money(cartTotal(cart))}</span>{" "}
            <span className="text-xs">before tax</span>
          </span>
          <Button onClick={submit} loading={place.isPending} disabled={!cart.length}>
            Send to kitchen
          </Button>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-4">
          {!fixedTableId && (
            <Field
              label="Table"
              required
              error={tableError && !tableId ? "Choose the table this order is for" : undefined}
              hint={tables.data?.length === 0 ? "No tables available. Waiters see only tables in their assigned sections." : undefined}
            >
              {(props) => (
                <Select {...props} value={tableId} onChange={(event) => setTableId(event.target.value)}>
                  <option value="">Choose a table</option>
                  {(tables.data ?? []).map((table) => (
                    <option key={table.id} value={table.id}>
                      {table.name}
                      {sectionName(table.sectionId) ? ` (${sectionName(table.sectionId)})` : ""}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          <SearchInput value={search} onChange={setSearch} placeholder="Search dishes" />
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-none">
            {[{ id: "all", nameEn: "All" }, ...categories].map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => setCategory(row.id)}
                aria-pressed={category === row.id}
                className={clsx(
                  "shrink-0 rounded-full border px-3 py-1 text-sm",
                  category === row.id ? "border-leaf-900 bg-leaf-900 font-semibold text-on-brand" : "border-line-strong text-ink-muted hover:text-ink",
                )}
              >
                {row.nameEn}
              </button>
            ))}
          </div>
          {catalog.isPending ? (
            <ListSkeleton rows={6} />
          ) : catalog.isError ? (
            <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
          ) : items.length === 0 ? (
            <EmptyState title="No dishes match" description="Try another category or search term." />
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-3 py-2.5">
                  <DietMark veg={item.veg} />
                  <div className="min-w-0 flex-1">
                    <p className={clsx("truncate text-sm font-medium", item.soldOut && "text-ink-subtle line-through")}>
                      {item.nameEn}
                    </p>
                    <p className="tabular text-xs text-ink-subtle">
                      {money(item.price)}
                      {needsOptions(item) ? " · options" : ""}
                    </p>
                  </div>
                  {item.soldOut ? (
                    <span className="text-xs font-medium text-chili-600">Sold out</span>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => add(item)} icon={<Plus className="size-3.5" />}>
                      Add
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-0 lg:self-start">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingBag className="size-4" /> This order
          </h3>
          {cart.length === 0 ? (
            <p className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-subtle">
              Add dishes from the menu.
            </p>
          ) : (
            <ul className="space-y-3">
              {cart.map((line) => (
                <li key={line.key} className="rounded-md border border-line px-3 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{line.item.nameEn}</p>
                      {optionSummary(line) && <p className="text-xs text-ink-subtle">{optionSummary(line)}</p>}
                      {line.notes && <p className="text-xs italic text-ink-muted">“{line.notes}”</p>}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <QtyStepper
                      size="sm"
                      value={line.qty}
                      onChange={(qty) => setCart((current) => setQty(current, line.key, qty))}
                      label={line.item.nameEn}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Field label="Guest or seat" hint="Optional. Helps split the bill later.">
            {(props) => (
              <Input {...props} maxLength={40} value={guestLabel} onChange={(event) => setGuestLabel(event.target.value)} placeholder="e.g. Seat 2" />
            )}
          </Field>
        </aside>
      </div>
      <ItemOptionsDialog
        item={picking}
        onClose={() => setPicking(null)}
        onAdd={(line) => setCart((current) => addToCart(current, line))}
      />
    </Drawer>
  );
}
