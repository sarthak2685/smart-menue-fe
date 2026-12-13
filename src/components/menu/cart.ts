// Cart model shared by the staff order screen and the guest table page.
// Price and validation rules follow SessionsService.snapshot() in the API,
// which recomputes everything server-side; this only previews it.
import type { Item, OrderLineInput } from "@/lib/types";

export interface CartLine {
  key: string;
  item: Item;
  variantId?: string;
  modifierIds: string[];
  qty: number;
  notes: string;
}

export function unitPrice(item: Item, variantId?: string, modifierIds: string[] = []) {
  let unit = item.price;
  const variant = item.variants.find((row) => row.id === variantId);
  if (variant) unit += variant.priceDelta;
  for (const group of item.modifierGroups) {
    for (const option of group.options) if (modifierIds.includes(option.id)) unit += option.priceDelta;
  }
  return Math.max(0, Math.round(unit * 100) / 100);
}

/** Shelf price including tax when tax is added on top (exclusive). */
export function displayPrice(item: Item) {
  return item.price;
}

export function selectionError(item: Item, variantId?: string, modifierIds: string[] = []): string | null {
  if (item.variants.length && !item.variants.some((row) => row.id === variantId)) return "Choose a size";
  for (const group of item.modifierGroups) {
    const chosen = group.options.filter((option) => modifierIds.includes(option.id)).length;
    if (group.required && chosen === 0) return `Choose ${group.name.toLowerCase()}`;
    if (chosen > group.max) return `Pick up to ${group.max} for ${group.name.toLowerCase()}`;
  }
  return null;
}

export function needsOptions(item: Item) {
  return item.variants.length > 0 || item.modifierGroups.length > 0;
}

export function lineKey(itemId: string, variantId: string | undefined, modifierIds: string[], notes: string) {
  return [itemId, variantId ?? "", [...modifierIds].sort().join("+"), notes.trim()].join("|");
}

export function addToCart(cart: CartLine[], line: Omit<CartLine, "key">): CartLine[] {
  const key = lineKey(line.item.id, line.variantId, line.modifierIds, line.notes);
  const existing = cart.find((row) => row.key === key);
  if (existing) {
    return cart.map((row) => (row.key === key ? { ...row, qty: Math.min(20, row.qty + line.qty) } : row));
  }
  return [...cart, { ...line, key }];
}

export function setQty(cart: CartLine[], key: string, qty: number): CartLine[] {
  if (qty <= 0) return cart.filter((row) => row.key !== key);
  return cart.map((row) => (row.key === key ? { ...row, qty: Math.min(20, qty) } : row));
}

export function cartTotal(cart: CartLine[]) {
  return cart.reduce((sum, row) => sum + unitPrice(row.item, row.variantId, row.modifierIds) * row.qty, 0);
}

export function cartCount(cart: CartLine[]) {
  return cart.reduce((sum, row) => sum + row.qty, 0);
}

export function toOrderLines(cart: CartLine[], guestLabel?: string): OrderLineInput[] {
  return cart.map((row) => ({
    itemId: row.item.id,
    variantId: row.variantId,
    modifierIds: row.modifierIds.length ? row.modifierIds : undefined,
    qty: row.qty,
    notes: row.notes.trim() || undefined,
    guestLabel: guestLabel?.trim() || undefined,
  }));
}

export function optionSummary(line: CartLine) {
  const variant = line.item.variants.find((row) => row.id === line.variantId)?.name;
  const mods = line.item.modifierGroups.flatMap((group) =>
    group.options.filter((option) => line.modifierIds.includes(option.id)).map((option) => option.name),
  );
  return [variant, ...mods].filter(Boolean).join(", ");
}
