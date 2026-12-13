"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { useFieldArray, useForm, type Control, type UseFormRegister, type FieldErrors } from "react-hook-form";
import { z } from "zod";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Drawer } from "@/components/ui/overlay";
import { catalogApi, qk } from "@/lib/endpoints";
import { STATION_LABEL } from "@/lib/format";
import { useAction } from "@/lib/queries";
import type { Category, Item, ItemInput } from "@/lib/types";

// Mirrors ItemDto in be/src/modules/catalog/catalog.controller.ts.
const money = z.coerce.number({ message: "Enter a number" });
const option = z.object({
  name: z.string().trim().min(1, "Name it").max(40, "Up to 40 characters"),
  priceDelta: money,
});
const schema = z.object({
  categoryId: z.string().min(1, "Choose a category"),
  nameEn: z.string().trim().min(1, "Enter the dish name").max(80, "Up to 80 characters"),
  nameHi: z.string().trim().max(80, "Up to 80 characters"),
  descriptionEn: z.string().trim().max(400, "Up to 400 characters"),
  descriptionHi: z.string().trim().max(400, "Up to 400 characters"),
  price: money.min(0, "Price can’t be negative"),
  taxRate: money.min(0, "0–100").max(100, "0–100"),
  taxMode: z.enum(["inclusive", "exclusive"]),
  veg: z.enum(["veg", "nonveg", "egg"]),
  spice: z.coerce.number().int().min(0).max(3),
  allergens: z
    .string()
    .trim()
    .refine((value) => value.split(",").filter((part) => part.trim()).length <= 8, "Up to 8 allergens"),
  station: z.enum(["kitchen", "tandoor", "grill", "bar", "dessert"]),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine((value) => !value || /^https?:\/\//i.test(value), "Use a link starting with https://"),
  sort: z.coerce.number().int("Whole number"),
  variants: z.array(option),
  modifierGroups: z.array(
    z.object({
      name: z.string().trim().min(1, "Name the group").max(40),
      required: z.boolean(),
      max: z.coerce.number().int().min(1, "1–8").max(8, "1–8"),
      options: z.array(option).min(1, "Add at least one option"),
    }),
  ),
});
type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

function toValues(item: Item | null, categoryId: string): FormIn {
  return {
    categoryId: item?.categoryId ?? categoryId,
    nameEn: item?.nameEn ?? "",
    nameHi: item?.nameHi ?? "",
    descriptionEn: item?.descriptionEn ?? "",
    descriptionHi: item?.descriptionHi ?? "",
    price: item?.price ?? "",
    taxRate: item?.taxRate ?? 5,
    taxMode: item?.taxMode ?? "exclusive",
    veg: item?.veg ?? "veg",
    spice: item?.spice ?? 0,
    allergens: item?.allergens.join(", ") ?? "",
    station: item?.station ?? "kitchen",
    imageUrl: item?.imageUrl ?? "",
    sort: item?.sort ?? 0,
    variants: item?.variants.map(({ name, priceDelta }) => ({ name, priceDelta })) ?? [],
    modifierGroups:
      item?.modifierGroups.map((group) => ({
        name: group.name,
        required: group.required,
        max: group.max,
        options: group.options.map(({ name, priceDelta }) => ({ name, priceDelta })),
      })) ?? [],
  };
}

function toInput(values: FormOut): ItemInput {
  return {
    ...values,
    allergens: values.allergens
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
    imageUrl: values.imageUrl || undefined,
  };
}

export function ItemFormDrawer({
  open,
  onClose,
  item,
  categories,
  defaultCategoryId,
}: {
  open: boolean;
  onClose: () => void;
  item: Item | null;
  categories: Category[];
  defaultCategoryId: string;
}) {
  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: toValues(item, defaultCategoryId),
  });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = form;
  const variants = useFieldArray({ control, name: "variants" });
  const groups = useFieldArray({ control, name: "modifierGroups" });

  useEffect(() => {
    if (open) reset(toValues(item, defaultCategoryId));
  }, [open, item, defaultCategoryId, reset]);

  const save = useAction(
    (input: ItemInput) => (item ? catalogApi.updateItem(item.id, input) : catalogApi.createItem(input)),
    {
      success: (saved) => (item ? `Saved ${saved.nameEn}` : `${saved.nameEn} added to the menu`),
      invalidate: [qk.catalog],
      onSuccess: onClose,
    },
  );

  const submit = handleSubmit((values) => save.mutate(toInput(values)));

  return (
    <Drawer
      open={open}
      onClose={save.isPending ? () => undefined : onClose}
      title={item ? `Edit ${item.nameEn}` : "Add a dish"}
      description={item ? "Changes apply to new orders. Existing orders keep the price they were placed at." : undefined}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} loading={save.isPending}>
            {item ? "Save changes" : "Add dish"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-6" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name (English)" required error={errors.nameEn?.message}>
            {(props) => <Input {...props} {...register("nameEn")} />}
          </Field>
          <Field label="Name (Hindi)" error={errors.nameHi?.message} hint="Shown on the traditional menu style.">
            {(props) => <Input {...props} lang="hi" {...register("nameHi")} />}
          </Field>
          <Field label="Category" required error={errors.categoryId?.message}>
            {(props) => (
              <Select {...props} {...register("categoryId")}>
                <option value="">Choose a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nameEn}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Kitchen station" required error={errors.station?.message} hint="Its ticket goes to this station.">
            {(props) => (
              <Select {...props} {...register("station")}>
                {Object.entries(STATION_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Price (₹)" required error={errors.price?.message}>
            {(props) => <Input {...props} type="number" min={0} step="0.01" inputMode="decimal" {...register("price")} />}
          </Field>
          <Field label="GST rate (%)" required error={errors.taxRate?.message}>
            {(props) => <Input {...props} type="number" min={0} max={100} step="0.01" inputMode="decimal" {...register("taxRate")} />}
          </Field>
          <Field label="Price includes GST?" required>
            {(props) => (
              <Select {...props} {...register("taxMode")}>
                <option value="exclusive">No, add GST on top</option>
                <option value="inclusive">Yes, GST included</option>
              </Select>
            )}
          </Field>
          <Field label="Diet" required>
            {(props) => (
              <Select {...props} {...register("veg")}>
                <option value="veg">Vegetarian</option>
                <option value="egg">Contains egg</option>
                <option value="nonveg">Non-vegetarian</option>
              </Select>
            )}
          </Field>
          <Field label="Spice level">
            {(props) => (
              <Select {...props} {...register("spice")}>
                <option value={0}>Not spicy</option>
                <option value={1}>Mild</option>
                <option value={2}>Medium</option>
                <option value={3}>Hot</option>
              </Select>
            )}
          </Field>
          <Field label="Menu order" error={errors.sort?.message} hint="Lower numbers show first.">
            {(props) => <Input {...props} type="number" step={1} {...register("sort")} />}
          </Field>
        </div>

        <Field label="Description (English)" error={errors.descriptionEn?.message}>
          {(props) => <Textarea {...props} rows={2} maxLength={400} {...register("descriptionEn")} />}
        </Field>
        <Field label="Description (Hindi)" error={errors.descriptionHi?.message}>
          {(props) => <Textarea {...props} rows={2} maxLength={400} lang="hi" {...register("descriptionHi")} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Allergens" error={errors.allergens?.message} hint="Comma-separated, e.g. nuts, dairy, gluten.">
            {(props) => <Input {...props} {...register("allergens")} />}
          </Field>
          <Field label="Photo link" error={errors.imageUrl?.message} hint="An https:// image URL. Uploads aren’t supported yet.">
            {(props) => <Input {...props} type="url" inputMode="url" placeholder="https://" {...register("imageUrl")} />}
          </Field>
        </div>

        <section className="rounded-md border border-line p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Sizes</h3>
              <p className="text-xs text-ink-subtle">If added, guests must pick one. Price change is relative to the base price.</p>
            </div>
            <Button size="sm" variant="secondary" icon={<Plus className="size-3.5" />} onClick={() => variants.append({ name: "", priceDelta: 0 })}>
              Size
            </Button>
          </div>
          <OptionRows
            fields={variants.fields}
            remove={variants.remove}
            register={register}
            prefix="variants"
            errors={errors.variants as FieldErrors<{ name: string; priceDelta: number }>[] | undefined}
          />
        </section>

        <section className="rounded-md border border-line p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Add-on groups</h3>
              <p className="text-xs text-ink-subtle">For choices like “Extra toppings” or “Bread”.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              icon={<Plus className="size-3.5" />}
              onClick={() => groups.append({ name: "", required: false, max: 1, options: [{ name: "", priceDelta: 0 }] })}
            >
              Group
            </Button>
          </div>
          <div className="space-y-4">
            {groups.fields.map((group, index) => (
              <GroupEditor key={group.id} index={index} control={control} register={register} errors={errors} onRemove={() => groups.remove(index)} />
            ))}
            {groups.fields.length === 0 && <p className="text-xs text-ink-subtle">No add-ons.</p>}
          </div>
        </section>
        <button type="submit" hidden />
      </form>
    </Drawer>
  );
}

function OptionRows({
  fields,
  remove,
  register,
  prefix,
  errors,
}: {
  fields: { id: string }[];
  remove: (index: number) => void;
  register: UseFormRegister<FormIn>;
  prefix: "variants" | `modifierGroups.${number}.options`;
  errors?: FieldErrors<{ name: string; priceDelta: number }>[];
}) {
  if (!fields.length) return <p className="text-xs text-ink-subtle">None.</p>;
  return (
    <ul className="space-y-2">
      {fields.map((field, index) => (
        <li key={field.id} className="grid grid-cols-[1fr_7rem_auto] items-start gap-2">
          <div>
            <Input aria-label="Option name" placeholder="Name" aria-invalid={errors?.[index]?.name ? true : undefined} {...register(`${prefix}.${index}.name` as const)} />
            {errors?.[index]?.name && <p className="mt-1 text-xs text-chili-600">{errors[index]?.name?.message}</p>}
          </div>
          <Input aria-label="Price change in rupees" type="number" step="0.01" placeholder="+₹" {...register(`${prefix}.${index}.priceDelta` as const)} />
          <IconButton label="Remove option" onClick={() => remove(index)}>
            <Trash2 className="size-4" />
          </IconButton>
        </li>
      ))}
    </ul>
  );
}

function GroupEditor({
  index,
  control,
  register,
  errors,
  onRemove,
}: {
  index: number;
  control: Control<FormIn, unknown, FormOut>;
  register: UseFormRegister<FormIn>;
  errors: FieldErrors<FormIn>;
  onRemove: () => void;
}) {
  const options = useFieldArray({ control, name: `modifierGroups.${index}.options` });
  const groupErrors = errors.modifierGroups?.[index];
  return (
    <div className="rounded-md bg-paper p-3">
      <div className="grid grid-cols-[1fr_5.5rem_auto] items-end gap-2">
        <Field label="Group name" required error={groupErrors?.name?.message}>
          {(props) => <Input {...props} placeholder="e.g. Extra toppings" {...register(`modifierGroups.${index}.name`)} />}
        </Field>
        <Field label="Max picks" error={groupErrors?.max?.message}>
          {(props) => <Input {...props} type="number" min={1} max={8} {...register(`modifierGroups.${index}.max`)} />}
        </Field>
        <IconButton label="Remove group" onClick={onRemove} className="mb-0.5">
          <Trash2 className="size-4" />
        </IconButton>
      </div>
      <label className="mt-2 flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-leaf-700" {...register(`modifierGroups.${index}.required`)} /> Guests must choose
      </label>
      <div className="mt-3">
        <OptionRows
          fields={options.fields}
          remove={options.remove}
          register={register}
          prefix={`modifierGroups.${index}.options`}
          errors={groupErrors?.options as FieldErrors<{ name: string; priceDelta: number }>[] | undefined}
        />
        {groupErrors?.options?.message && <p className="mt-1 text-xs text-chili-600">{groupErrors.options.message}</p>}
        <Button size="sm" variant="ghost" className="mt-2" icon={<Plus className="size-3.5" />} onClick={() => options.append({ name: "", priceDelta: 0 })}>
          Option
        </Button>
      </div>
    </div>
  );
}
