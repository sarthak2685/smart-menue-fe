"use client";

import clsx from "clsx";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { DietMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Dialog } from "@/components/ui/overlay";
import { money } from "@/lib/format";
import type { Item } from "@/lib/types";
import { selectionError, unitPrice, type CartLine } from "./cart";
import { useOnChange } from "@/lib/hooks";

export function QtyStepper({
  value,
  onChange,
  min = 0,
  label,
  size = "md",
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  label: string;
  size?: "sm" | "md";
}) {
  const box = size === "sm" ? "size-7" : "size-9";
  return (
    <div className="inline-flex items-center rounded-md border border-line-strong bg-surface" role="group" aria-label={label}>
      <button
        type="button"
        className={clsx(box, "flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-30")}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus className="size-3.5" />
      </button>
      <span className="tabular min-w-6 text-center text-sm font-semibold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={clsx(box, "flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-30")}
        onClick={() => onChange(value + 1)}
        disabled={value >= 20}
        aria-label={`Increase ${label}`}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

/** Size, add-ons, quantity and note for one item, then "Add". */
export function ItemOptionsDialog({
  item,
  onClose,
  onAdd,
  showHindi,
}: {
  item: Item | null;
  onClose: () => void;
  onAdd: (line: Omit<CartLine, "key">) => void;
  showHindi?: boolean;
}) {
  const [variantId, setVariantId] = useState<string | undefined>(item?.variants[0]?.id);
  const [modifierIds, setModifierIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [tried, setTried] = useState(false);

  useOnChange(item, (next) => {
    if (next) {
      setVariantId(next.variants[0]?.id);
      setModifierIds([]);
      setQty(1);
      setNotes("");
      setTried(false);
    }
  });

  if (!item) return <Dialog open={false} onClose={onClose} title="" />;
  const error = selectionError(item, variantId, modifierIds);
  const price = unitPrice(item, variantId, modifierIds) * qty;

  function toggle(groupId: string, optionId: string) {
    const group = item!.modifierGroups.find((row) => row.id === groupId)!;
    setModifierIds((current) => {
      if (current.includes(optionId)) return current.filter((id) => id !== optionId);
      const inGroup = group.options.map((option) => option.id);
      const chosen = current.filter((id) => inGroup.includes(id));
      // Single-choice groups swap; multi-choice groups stop at the limit.
      if (group.max === 1) return [...current.filter((id) => !inGroup.includes(id)), optionId];
      if (chosen.length >= group.max) return current;
      return [...current, optionId];
    });
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={item.nameEn}
      description={
        <span className="flex items-center gap-2">
          <DietMark veg={item.veg} />
          {showHindi && item.nameHi ? <span lang="hi">{item.nameHi}</span> : item.descriptionEn || null}
        </span>
      }
      footer={
        <div className="flex w-full items-center gap-3">
          <QtyStepper value={qty} onChange={setQty} min={1} label="quantity" />
          <Button
            className="flex-1"
            size="lg"
            onClick={() => {
              setTried(true);
              if (!error) {
                onAdd({ item, variantId, modifierIds, qty, notes });
                onClose();
              }
            }}
          >
            Add · <span className="tabular">{money(price)}</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {item.variants.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">
              Size <span className="font-normal text-ink-subtle">(choose 1)</span>
            </legend>
            <div className="grid gap-2">
              {item.variants.map((variant) => (
                <label
                  key={variant.id}
                  className={clsx(
                    "flex cursor-pointer items-center justify-between rounded-md border px-3 py-2.5 text-sm",
                    variantId === variant.id ? "border-leaf-700 bg-leaf-50" : "border-line-strong",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="variant"
                      className="accent-leaf-700"
                      checked={variantId === variant.id}
                      onChange={() => setVariantId(variant.id)}
                    />
                    {variant.name}
                  </span>
                  <span className="tabular text-ink-muted">{money(item.price + variant.priceDelta)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {item.modifierGroups.map((group) => (
          <fieldset key={group.id}>
            <legend className="mb-2 text-sm font-semibold">
              {group.name}{" "}
              <span className="font-normal text-ink-subtle">
                ({group.required ? "required" : "optional"}
                {group.max > 1 ? `, up to ${group.max}` : ""})
              </span>
            </legend>
            <div className="grid gap-2">
              {group.options.map((option) => {
                const checked = modifierIds.includes(option.id);
                return (
                  <label
                    key={option.id}
                    className={clsx(
                      "flex cursor-pointer items-center justify-between rounded-md border px-3 py-2.5 text-sm",
                      checked ? "border-leaf-700 bg-leaf-50" : "border-line-strong",
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type={group.max === 1 ? "radio" : "checkbox"}
                        name={group.id}
                        className="accent-leaf-700"
                        checked={checked}
                        onChange={() => toggle(group.id, option.id)}
                      />
                      {option.name}
                    </span>
                    {option.priceDelta !== 0 && (
                      <span className="tabular text-ink-muted">
                        {option.priceDelta > 0 ? "+" : "−"}
                        {money(Math.abs(option.priceDelta))}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
        <Field label="Note for the kitchen" hint="Optional, e.g. less spicy, no onion.">
          {(props) => (
            <Input {...props} maxLength={200} value={notes} onChange={(event) => setNotes(event.target.value)} />
          )}
        </Field>
        {tried && error && (
          <p role="alert" className="text-sm text-chili-600">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
