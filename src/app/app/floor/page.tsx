"use client";

import { Download, LayoutPanelTop, Plus, Printer, QrCode, RefreshCw } from "lucide-react";
import { useState } from "react";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, ErrorState, ListSkeleton, PageHeader } from "@/components/ui/data";
import { Field, Input, Select } from "@/components/ui/field";
import { ConfirmDialog, Dialog } from "@/components/ui/overlay";
import { floorApi, qk } from "@/lib/endpoints";
import { useAction, useOutlet, useSections, useTables } from "@/lib/queries";
import type { Section, Table, TableQr } from "@/lib/types";

export default function FloorPage() {
  return (
    <RequirePermission capability="floor.manage">
      <Floor />
    </RequirePermission>
  );
}

const STYLE_LABEL = { traditional: "Waiter takes orders", modern: "Guests order from QR" } as const;

function Floor() {
  const sections = useSections();
  const tables = useTables();
  const outlet = useOutlet();
  const [qr, setQr] = useState<TableQr | null>(null);
  const [rotating, setRotating] = useState<Table | null>(null);
  const [addingSection, setAddingSection] = useState(false);
  const [addingTableIn, setAddingTableIn] = useState<string | null>(null);

  const rotate = useAction((id: string) => floorApi.rotateQr(id), {
    success: (row) => `New QR code for ${row.name}`,
    onSuccess: (row) => {
      setRotating(null);
      setQr(row);
    },
  });

  const mixed = outlet.data?.serviceStyle === "mixed";

  return (
    <>
      <PageHeader
        title="Tables & QR"
        description="Each table has its own QR code. Guests scan it to see the menu, order, call a waiter and pay."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setAddingSection(true)}>
            Section
          </Button>
        }
      />

      {sections.isPending || tables.isPending ? (
        <Card>
          <ListSkeleton rows={5} />
        </Card>
      ) : sections.isError || tables.isError ? (
        <Card>
          <ErrorState error={sections.error ?? tables.error} onRetry={() => void sections.refetch()} />
        </Card>
      ) : sections.data.length === 0 ? (
        <Card>
          <EmptyState
            icon={<LayoutPanelTop className="size-5" />}
            title="Add your first section"
            description="Sections are areas of the floor, like Ground floor, Terrace or AC hall. Waiters are assigned to sections each shift."
            action={
              <Button icon={<Plus className="size-4" />} onClick={() => setAddingSection(true)}>
                Add section
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {sections.data.map((section) => {
            const rows = tables.data.filter((table) => table.sectionId === section.id);
            return (
              <Card key={section.id}>
                <CardHeader
                  title={section.name}
                  description={
                    `${rows.length} ${rows.length === 1 ? "table" : "tables"}` +
                    (mixed ? ` · ${STYLE_LABEL[section.serviceStyle ?? "modern"]}` : "")
                  }
                  action={
                    <Button size="sm" variant="secondary" icon={<Plus className="size-3.5" />} onClick={() => setAddingTableIn(section.id)}>
                      Table
                    </Button>
                  }
                />
                {rows.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-ink-subtle">No tables in this section yet.</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 lg:grid-cols-5">
                    {rows.map((table) => (
                      <li key={table.id} className="flex items-center justify-between gap-2 bg-surface px-4 py-3">
                        <span className="display text-lg font-semibold">{table.name}</span>
                        <Button size="sm" variant="ghost" icon={<QrCode className="size-3.5" />} onClick={() => setRotating(table)}>
                          QR
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <SectionDialog open={addingSection} onClose={() => setAddingSection(false)} showStyle={mixed} />
      <TableDialog
        sectionId={addingTableIn}
        sections={sections.data ?? []}
        onClose={() => setAddingTableIn(null)}
        onCreated={(row) => setQr(row)}
      />
      <QrDialog qr={qr} outletName={outlet.data?.name ?? ""} onClose={() => setQr(null)} />
      <ConfirmDialog
        open={Boolean(rotating)}
        onClose={() => setRotating(null)}
        title={`New QR code for ${rotating?.name ?? ""}?`}
        description="For security, Smart Menu doesn’t store QR codes, so the only way to get one again is to issue a new one. The code currently printed on this table will stop working straight away."
        confirmLabel="Issue new QR code"
        pending={rotate.isPending}
        onConfirm={() => rotating && rotate.mutate(rotating.id)}
      />
    </>
  );
}

function SectionDialog({ open, onClose, showStyle }: { open: boolean; onClose: () => void; showStyle: boolean }) {
  const [name, setName] = useState("");
  const [style, setStyle] = useState<"" | "traditional" | "modern">("");
  const [tried, setTried] = useState(false);
  const create = useAction(floorApi.createSection, {
    success: (row) => `${row.name} added`,
    invalidate: [qk.sections],
    onSuccess: () => {
      setName("");
      setStyle("");
      setTried(false);
      onClose();
    },
  });
  const error = !name.trim() ? "Name the section" : undefined;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add a section"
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
              if (!error) create.mutate({ name: name.trim(), serviceStyle: style || undefined });
            }}
          >
            Add section
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Section name" required error={tried ? error : undefined}>
          {(props) => <Input {...props} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Terrace" />}
        </Field>
        {showStyle && (
          <Field label="How this section is served" hint="Your outlet uses mixed service, so each section chooses.">
            {(props) => (
              <Select {...props} value={style} onChange={(e) => setStyle(e.target.value as typeof style)}>
                <option value="">Guests order from QR (default)</option>
                <option value="modern">Guests order from QR</option>
                <option value="traditional">Waiter takes orders; QR is menu and calls only</option>
              </Select>
            )}
          </Field>
        )}
      </div>
    </Dialog>
  );
}

function TableDialog({
  sectionId,
  sections,
  onClose,
  onCreated,
}: {
  sectionId: string | null;
  sections: Section[];
  onClose: () => void;
  onCreated: (row: TableQr) => void;
}) {
  const [name, setName] = useState("");
  const [tried, setTried] = useState(false);
  const create = useAction(floorApi.createTable, {
    success: (row) => `${row.name} added`,
    invalidate: [qk.tables],
    onSuccess: (row) => {
      setName("");
      setTried(false);
      onClose();
      onCreated(row);
    },
  });
  const section = sections.find((row) => row.id === sectionId);
  const error = !name.trim() ? "Name the table" : undefined;
  return (
    <Dialog
      open={Boolean(sectionId)}
      onClose={onClose}
      title={`Add a table to ${section?.name ?? "section"}`}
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
              if (!error && sectionId) create.mutate({ sectionId, name: name.trim() });
            }}
          >
            Add table
          </Button>
        </>
      }
    >
      <Field label="Table name" required error={tried ? error : undefined} hint="Short and visible on the table, e.g. T4 or Terrace 2.">
        {(props) => <Input {...props} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />}
      </Field>
    </Dialog>
  );
}

function QrDialog({ qr, outletName, onClose }: { qr: TableQr | null; outletName: string; onClose: () => void }) {
  function print() {
    if (!qr) return;
    const win = window.open("", "_blank", "width=480,height=640");
    if (!win) return;
    const doc = win.document;
    doc.title = `QR ${qr.name}`;
    const style = doc.createElement("style");
    style.textContent =
      "body{font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;gap:12px}img{width:280px;height:280px}h1{margin:0;font-size:40px}p{margin:0;color:#4f5b55}";
    doc.head.appendChild(style);
    const heading = doc.createElement("h1");
    heading.textContent = qr.name;
    const image = doc.createElement("img");
    image.src = qr.qrDataUrl;
    image.alt = `QR code for ${qr.name}`;
    const caption = doc.createElement("p");
    caption.textContent = `${outletName} · Scan to see the menu and order`;
    doc.body.append(heading, image, caption);
    image.onload = () => win.print();
  }

  return (
    <Dialog
      open={Boolean(qr)}
      onClose={onClose}
      title={`QR code for ${qr?.name ?? ""}`}
      description="Print it or save it now. You won’t be able to view this exact code again."
      size="sm"
      footer={
        <>
          <a
            href={qr?.qrDataUrl}
            download={`table-${qr?.name ?? "qr"}.png`}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-sm font-medium hover:bg-surface-2"
          >
            <Download className="size-4" /> Save image
          </a>
          <Button icon={<Printer className="size-4" />} onClick={print}>
            Print
          </Button>
        </>
      }
    >
      {qr && (
        <div className="flex flex-col items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL from the API */}
          <img src={qr.qrDataUrl} alt={`QR code for ${qr.name}`} className="size-64 rounded-md ring-1 ring-line" />
          <p className="w-full break-all rounded-md bg-paper px-3 py-2 text-center text-xs text-ink-muted">{qr.url}</p>
          <p className="flex items-center gap-1.5 text-xs text-ink-subtle">
            <RefreshCw className="size-3.5" /> If a code is copied or misused, issue a new one from the table.
          </p>
        </div>
      )}
    </Dialog>
  );
}
