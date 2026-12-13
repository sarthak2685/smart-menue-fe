"use client";

import clsx from "clsx";
import { useId, useState } from "react";

export interface BarDatum {
  key: string;
  label: string;
  value: number;
}

/**
 * Single-series column chart: one validated hue (--color-chart), 4px rounded
 * data ends on the baseline, 2px gaps, recessive axis, hover/focus tooltip and
 * a table view. The title (rendered by the caller) names the series, so there
 * is no legend.
 */
export function ColumnChart({
  data,
  format,
  caption,
  height = 180,
  tickEvery = 3,
}: {
  data: BarDatum[];
  format: (value: number) => string;
  caption: string;
  height?: number;
  tickEvery?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const id = useId();
  const max = Math.max(...data.map((row) => row.value), 0);
  const top = niceMax(max);
  const hasData = max > 0;

  return (
    <figure className="relative">
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          onClick={() => setAsTable((value) => !value)}
          className="text-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          aria-controls={id}
        >
          {asTable ? "Show chart" : "Show table"}
        </button>
      </div>
      {asTable ? (
        <div id={id} className="max-h-72 overflow-y-auto rounded-md border border-line">
          <table className="w-full text-sm">
            <caption className="sr-only">{caption}</caption>
            <tbody className="divide-y divide-line">
              {data.map((row) => (
                <tr key={row.key}>
                  <th scope="row" className="px-3 py-1.5 text-left font-normal text-ink-muted">
                    {row.label}
                  </th>
                  <td className="tabular px-3 py-1.5 text-right">{format(row.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div id={id} className="flex gap-2" role="img" aria-label={`${caption}. Use “Show table” for exact values.`}>
          <div className="tabular flex w-12 shrink-0 flex-col justify-between pb-5 text-right text-2xs text-ink-subtle" style={{ height }}>
            <span>{hasData ? format(top) : ""}</span>
            <span>{hasData ? format(top / 2) : ""}</span>
            <span>0</span>
          </div>
          <div className="relative min-w-0 flex-1">
            <div className="relative" style={{ height: height - 20 }}>
              {/* Recessive gridlines */}
              {[0, 0.5, 1].map((fraction) => (
                <div
                  key={fraction}
                  className={clsx("absolute inset-x-0 border-t", fraction === 0 ? "border-line-strong" : "border-line/70 border-dashed")}
                  style={{ bottom: `${fraction * 100}%` }}
                />
              ))}
              <div className="absolute inset-0 flex items-end gap-[2px]">
                {data.map((row, index) => {
                  const pct = top ? (row.value / top) * 100 : 0;
                  return (
                    <div
                      key={row.key}
                      className="group relative flex h-full flex-1 items-end"
                      onMouseEnter={() => setActive(index)}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(index)}
                      onBlur={() => setActive(null)}
                      tabIndex={row.value > 0 ? 0 : -1}
                      aria-label={`${row.label}: ${format(row.value)}`}
                    >
                      <div
                        className={clsx(
                          "w-full rounded-t-[4px] transition-opacity",
                          active !== null && active !== index ? "opacity-45" : "opacity-100",
                        )}
                        style={{
                          height: row.value > 0 ? `max(${pct}%, 2px)` : 0,
                          background: "var(--color-chart)",
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              {active !== null && data[active] && (
                <div
                  className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs text-paper shadow-float"
                  style={{ left: `${((active + 0.5) / data.length) * 100}%` }}
                  role="status"
                >
                  <span className="text-leaf-200">{data[active].label}</span>{" "}
                  <span className="tabular font-semibold">{format(data[active].value)}</span>
                </div>
              )}
            </div>
            <div className="mt-1.5 flex h-[14px] gap-[2px]">
              {data.map((row, index) => (
                <span key={row.key} className="flex-1 text-center text-2xs text-ink-subtle">
                  {index % tickEvery === 0 ? row.label : ""}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      {!hasData && !asTable && (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-ink-subtle">No sales in this period yet</p>
      )}
    </figure>
  );
}

/** Horizontal bars with the value written at the end, for ranked lists. */
export function RankBars({
  rows,
  format,
  caption,
}: {
  rows: { label: string; value: number; detail?: string }[];
  format: (value: number) => string;
  caption: string;
}) {
  const max = Math.max(...rows.map((row) => row.value), 0);
  return (
    <ol className="space-y-3" aria-label={caption}>
      {rows.map((row) => (
        <li key={row.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{row.label}</span>
            <span className="tabular shrink-0 text-ink-muted">
              {format(row.value)}
              {row.detail && <span className="ml-2 text-xs text-ink-subtle">{row.detail}</span>}
            </span>
          </div>
          <div className="h-2 rounded-full bg-paper">
            <div
              className="h-2 rounded-full"
              style={{ width: `${max ? Math.max(2, (row.value / max) * 100) : 0}%`, background: "var(--color-chart)" }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

function niceMax(value: number) {
  if (value <= 0) return 0;
  const exponent = Math.pow(10, Math.floor(Math.log10(value)));
  const fraction = value / exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * exponent;
}
