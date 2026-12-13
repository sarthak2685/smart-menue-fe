"use client";

import clsx from "clsx";
import { AlertTriangle, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { errorMessage } from "@/lib/api-client";
import { Button } from "./button";
import { Skeleton } from "./spinner";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h1 className="font-display text-[28px] leading-[1.1] font-extrabold tracking-[-0.03em] sm:text-[32px]">{title}</h1>
        {description && <p className="mt-2 text-[14px] text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  className,
  children,
  as: Tag = "section",
  ...rest
}: React.HTMLAttributes<HTMLElement> & { as?: "section" | "div" | "article" | "li" }) {
  return (
    <Tag className={clsx("rounded-[20px] border border-line bg-surface", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHeader({ title, action, description }: { title: string; action?: React.ReactNode; description?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
      <div>
        <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

type Tone = "neutral" | "leaf" | "amber" | "chili" | "ink";
const tones: Record<Tone, string> = {
  neutral: "bg-surface-2 text-ink-muted ring-line",
  // "leaf" is the success tone (Ready, Paid, Seated): green, as in the design.
  leaf: "bg-ok-bg text-ok-text ring-ok/30",
  amber: "bg-amber-100 text-amber-800 ring-amber-400/50",
  chili: "bg-chili-50 text-chili-700 ring-chili-100",
  ink: "bg-ink text-paper ring-ink",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "alert";
}) {
  return (
    <div className="flex flex-col gap-1 px-4 py-4 sm:px-5">
      <span className="text-[13px] text-ink-muted">{label}</span>
      <span className={clsx("font-display tabular text-[28px] leading-tight font-extrabold tracking-[-0.02em]", tone === "alert" && "text-chili-600")}>{value}</span>
      {hint && <span className="text-[13px] text-ink-subtle">{hint}</span>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon && <div className="mb-4 flex size-12 items-center justify-center rounded-[14px] bg-leaf-50 text-leaf-700">{icon}</div>}
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <div className={clsx("flex flex-col items-center px-6 py-12 text-center", className)} role="alert">
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-chili-50 text-chili-600">
        <AlertTriangle className="size-5" />
      </div>
      <p className="text-sm font-medium text-ink">Couldn’t load this</p>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-line" aria-busy aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="h-6 w-16" />
        </div>
      ))}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={clsx("relative block", className)}>
      <span className="sr-only">{placeholder}</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-md border border-line-strong bg-surface pl-9 pr-3 text-sm placeholder:text-ink-subtle focus:border-leaf-700 focus:outline-none focus:ring-2 focus:ring-leaf-700/25"
      />
    </label>
  );
}

/** Client-side paging for list endpoints that return whole arrays. */
export function usePaged<T>(rows: T[], pageSize = 20) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const slice = useMemo(() => rows.slice((current - 1) * pageSize, current * pageSize), [rows, current, pageSize]);
  return { page: current, pages, setPage, slice, total: rows.length, pageSize };
}

export function Pagination({
  page,
  pages,
  total,
  pageSize,
  setPage,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  setPage: (page: number) => void;
}) {
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav className="flex items-center justify-between border-t border-line px-4 py-3 text-sm sm:px-5" aria-label="Pagination">
      <span className="tabular text-ink-muted">
        {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft className="size-4" />
        </Button>
        <span className="tabular px-2 text-ink-muted">
          {page} / {pages}
        </span>
        <Button variant="ghost" size="sm" onClick={() => setPage(page + 1)} disabled={page >= pages} aria-label="Next page">
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}

/** A responsive table: a real <table> from sm up, stacked rows on phones. */
export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  align?: "left" | "right";
  className?: string;
  /** Hide on the phone layout (secondary detail). */
  hideOnMobile?: boolean;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  caption,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  caption: string;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line text-[11px] font-bold tracking-[0.08em] text-ink-muted uppercase">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={clsx("px-5 py-2.5 font-medium", column.align === "right" && "text-right", column.className)}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={clsx(onRowClick && "cursor-pointer transition-colors hover:bg-surface-2")}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={clsx("px-5 py-3 align-middle", column.align === "right" && "tabular text-right", column.className)}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-line sm:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)}>
            <div
              role={onRowClick ? "button" : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (event) => event.key === "Enter" && onRowClick(row) : undefined}
              className="grid grid-cols-2 gap-x-4 gap-y-1.5 px-4 py-3 text-sm"
            >
              {columns
                .filter((column) => !column.hideOnMobile)
                .map((column, index) => (
                  <div key={column.key} className={clsx(index % 2 === 1 && "text-right", column.align === "right" && "tabular")}>
                    {index > 1 && <span className="block text-2xs text-ink-subtle">{column.header}</span>}
                    {column.cell(row)}
                  </div>
                ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
