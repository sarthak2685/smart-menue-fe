"use client";

import { forwardRef, useId, useState } from "react";

/*
 * Form pieces for /login and /signup in the v2 theme (tokens from landing.css).
 * Same accessibility wiring as components/ui/field.tsx: label, hint and error
 * are linked to the control for screen readers.
 */

type ControlProps = { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string };

export function AuthField({
  label,
  hint,
  error,
  aside,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  /** Shown at the end of the label row, e.g. a "Forgot?" link. */
  aside?: React.ReactNode;
  children: (props: ControlProps) => React.ReactNode;
}) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-semibold">
          {label}
        </label>
        {aside}
      </div>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[13px] font-semibold text-(--danger)">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] text-(--muted)">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const AuthInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function AuthInput(
  { className = "", ...rest },
  ref,
) {
  return <input ref={ref} className={`field ${className}`} {...rest} />;
});

/** Password input with a show/hide button. */
export const PasswordInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function PasswordInput(props, ref) {
    const [shown, setShown] = useState(false);
    return (
      <div className="relative">
        <input ref={ref} {...props} type={shown ? "text" : "password"} className="field pr-[64px]" />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? "Hide password" : "Show password"}
          className="absolute top-1/2 right-1.5 h-10 min-w-11 -translate-y-1/2 cursor-pointer rounded-[9px] px-2 text-[13px] font-semibold text-(--muted) hover:bg-(--surface2) hover:text-(--fg)"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
    );
  },
);

export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex gap-2.5 rounded-[14px] border border-(--danger)/30 bg-(--dangerBg) px-4 py-3 text-[14px] font-semibold text-(--danger)">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px flex-none">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

export function SubmitButton({ loading, children }: { loading?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading}
      aria-busy={loading || undefined}
      className="btn cta inline-flex h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[12px] bg-(--accent) px-7 text-[16px] font-bold text-[#14121C] disabled:cursor-wait disabled:opacity-80"
    >
      {loading ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="spinner">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : null}
      {children}
      {!loading && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      )}
    </button>
  );
}
