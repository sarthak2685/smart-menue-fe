"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, ErrorState, ListSkeleton, PageHeader } from "@/components/ui/data";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { outletApi, qk } from "@/lib/endpoints";
import { MANAGER_SETTING_KEYS } from "@/lib/permissions";
import { useAction, useOutlet } from "@/lib/queries";
import type { Outlet } from "@/lib/types";
import { useOnChange } from "@/lib/hooks";

export default function SettingsPage() {
  return (
    <RequirePermission capability="settings.view">
      <Settings />
    </RequirePermission>
  );
}

type Editable = Omit<Outlet, "id" | "slug" | "status">;

const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const UPI = /^[\w.-]{2,}@[a-zA-Z]{2,}$/;

function Settings() {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const outlet = useOutlet();
  const business = can("settings.business");
  const [form, setForm] = useState<Editable | null>(null);
  const [tried, setTried] = useState(false);

  // Load the form from the server copy whenever it changes (first load, save).
  useOnChange(outlet.data, (data) => {
    if (data) {
      const { id: _id, slug: _slug, status: _status, ...rest } = data;
      void _id;
      void _slug;
      void _status;
      setForm(rest);
    }
  });

  const save = useAction((patch: Partial<Editable>) => outletApi.update(patch), {
    success: "Settings saved",
    invalidate: [qk.outlet, qk.me],
    onSuccess: (updated) => queryClient.setQueryData(qk.outlet, updated),
  });

  if (outlet.isPending || !form) {
    return outlet.isError ? (
      <Card>
        <ErrorState error={outlet.error} onRetry={() => void outlet.refetch()} />
      </Card>
    ) : (
      <Card>
        <ListSkeleton rows={6} />
      </Card>
    );
  }

  const set = <K extends keyof Editable>(key: K, value: Editable[K]) => setForm((current) => (current ? { ...current, [key]: value } : current));
  const errors = {
    name: business && !form.name.trim() ? "Enter the outlet name" : undefined,
    gstin: business && form.gstin && !GSTIN.test(form.gstin.toUpperCase()) ? "That doesn’t look like a 15-character GSTIN" : undefined,
    fssai: business && form.fssai && !/^\d{14}$/.test(form.fssai) ? "FSSAI licence numbers have 14 digits" : undefined,
    upiId: business && form.upiId && !UPI.test(form.upiId) ? "Use a UPI ID like name@bank" : undefined,
    invoicePrefix: business && !/^[A-Za-z0-9-]{1,12}$/.test(form.invoicePrefix) ? "1–12 letters, numbers or dashes" : undefined,
    googleReviewUrl: business && form.googleReviewUrl && !/^https:\/\//i.test(form.googleReviewUrl) ? "Use an https:// link" : undefined,
    loyaltyRupeesPerPoint: business && !(form.loyaltyRupeesPerPoint >= 1) ? "At least ₹1" : undefined,
    pointValue: business && !(form.pointValue >= 0.01) ? "At least ₹0.01" : undefined,
  };

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setTried(true);
    if (!form || Object.values(errors).some(Boolean)) return;
    // Managers may only send the service keys; the API rejects anything else.
    const patch: Partial<Editable> = business
      ? { ...form, gstin: form.gstin.toUpperCase().trim(), name: form.name.trim() }
      : Object.fromEntries(MANAGER_SETTING_KEYS.map((key) => [key, form[key]]));
    save.mutate(patch);
  }

  const err = (key: keyof typeof errors) => (tried ? errors[key] : undefined);

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        title="Settings"
        description={business ? "Outlet details, billing and loyalty rules." : "You can change how service runs. The owner manages business, billing and loyalty details."}
        actions={
          <Button type="submit" loading={save.isPending}>
            Save changes
          </Button>
        }
      />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Service" description="How guests order at the table" />
          <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
            <Field label="Who places orders" hint="Mixed lets each section choose, under Tables & QR.">
              {(props) => (
                <Select {...props} value={form.serviceStyle} onChange={(e) => set("serviceStyle", e.target.value as Editable["serviceStyle"])}>
                  <option value="modern">Guests order from the QR menu</option>
                  <option value="traditional">Waiters take orders; QR is menu and calls only</option>
                  <option value="mixed">Mixed, set per section</option>
                </Select>
              )}
            </Field>
            <Field label="Menu style for guests" hint="Traditional leads with Hindi names where you’ve added them.">
              {(props) => (
                <Select {...props} value={form.menuSkin} onChange={(e) => set("menuSkin", e.target.value as Editable["menuSkin"])}>
                  <option value="modern">Modern</option>
                  <option value="traditional">Traditional</option>
                </Select>
              )}
            </Field>
            <div className="sm:col-span-2">
              <Switch
                label="Ask guests for a phone code before ordering"
                description="Stops orders from people not at the table. Needs an SMS provider connected, otherwise guests can’t receive the code."
                checked={form.requireOrderOtp}
                onChange={(value) => set("requireOrderOtp", value)}
              />
            </div>
          </div>
        </Card>

        <fieldset disabled={!business} className="space-y-6">
          {!business && (
            <p className="flex items-center gap-2 text-sm text-ink-muted">
              <Lock className="size-4" /> Only the owner can change the settings below.
            </p>
          )}
          <Card>
            <CardHeader title="Business details" description="Printed on every invoice" />
            <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
              <Field label="Outlet name" required error={err("name")}>
                {(props) => <Input {...props} maxLength={80} value={form.name} onChange={(e) => set("name", e.target.value)} />}
              </Field>
              <Field label="GSTIN" error={err("gstin")}>
                {(props) => <Input {...props} maxLength={20} value={form.gstin} onChange={(e) => set("gstin", e.target.value)} className="uppercase" />}
              </Field>
              <Field label="FSSAI licence" error={err("fssai")}>
                {(props) => <Input {...props} maxLength={20} inputMode="numeric" value={form.fssai} onChange={(e) => set("fssai", e.target.value)} />}
              </Field>
              <Field label="Invoice prefix" required error={err("invoicePrefix")} hint="Invoices read PREFIX-2025-26-0001.">
                {(props) => <Input {...props} maxLength={12} value={form.invoicePrefix} onChange={(e) => set("invoicePrefix", e.target.value)} />}
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Payments and reviews" />
            <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
              <Field label="UPI ID" error={err("upiId")} hint="Guests pay this ID from their table. Changes are logged.">
                {(props) => <Input {...props} maxLength={80} value={form.upiId} onChange={(e) => set("upiId", e.target.value)} placeholder="outlet@okbank" />}
              </Field>
              <Field label="Google review link" error={err("googleReviewUrl")} hint="Shown to guests who rate 4 or 5 stars.">
                {(props) => <Input {...props} type="url" maxLength={300} value={form.googleReviewUrl} onChange={(e) => set("googleReviewUrl", e.target.value)} placeholder="https://g.page/r/…" />}
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Loyalty" />
            <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
              <Field label="Rupees spent per point" required error={err("loyaltyRupeesPerPoint")} hint="E.g. 100 means ₹100 paid earns 1 point.">
                {(props) => (
                  <Input {...props} type="number" min={1} step="1" value={form.loyaltyRupeesPerPoint} onChange={(e) => set("loyaltyRupeesPerPoint", Number(e.target.value))} />
                )}
              </Field>
              <Field label="Value of one point (₹)" required error={err("pointValue")}>
                {(props) => <Input {...props} type="number" min={0.01} step="0.01" value={form.pointValue} onChange={(e) => set("pointValue", Number(e.target.value))} />}
              </Field>
            </div>
          </Card>
        </fieldset>
      </div>
    </form>
  );
}
