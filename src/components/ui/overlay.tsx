"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "./button";
import { Field, Textarea } from "./field";
import { useIsClient, useOnChange } from "@/lib/hooks";

// Open overlays, topmost last. Only the top one handles Escape and Tab, so a
// dialog opened from a drawer closes on its own.
const stack: symbol[] = [];

function useOverlayBehaviour(open: boolean, onClose: () => void, panel: React.RefObject<HTMLDivElement | null>) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const me = Symbol("overlay");
    stack.push(me);
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    // Focus the first field, else the panel itself.
    const frame = requestAnimationFrame(() => {
      const target = panel.current?.querySelector<HTMLElement>(
        "[data-autofocus], input:not([type=hidden]), select, textarea, button:not([data-close])",
      );
      (target ?? panel.current)?.focus();
    });
    const onKey = (event: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        close.current();
      }
      if (event.key === "Tab" && panel.current) {
        const nodes = panel.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      stack.splice(stack.indexOf(me), 1);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, panel]);
}

function Portal({ children }: { children: React.ReactNode }) {
  const mounted = useIsClient();
  return mounted ? createPortal(children, document.body) : null;
}

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}

export function Dialog({ open, onClose, title, description, children, footer, size = "md" }: OverlayProps) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const reduce = useReducedMotion();
  useOverlayBehaviour(open, onClose, panel);
  const width = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }[size];
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
            <motion.div
              className="absolute inset-0 bg-leaf-950/45 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              className={clsx(
                "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-xl bg-surface shadow-float focus:outline-none sm:rounded-lg",
                width,
              )}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            >
              <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                <div>
                  <h2 id={titleId} className="display text-lg font-semibold">
                    {title}
                  </h2>
                  {description && <div className="mt-1 text-sm text-ink-muted">{description}</div>}
                </div>
                <button
                  type="button"
                  data-close
                  onClick={onClose}
                  aria-label="Close"
                  className="-mr-1 rounded-md p-1.5 text-ink-subtle hover:bg-surface-2 hover:text-ink"
                >
                  <X className="size-5" />
                </button>
              </header>
              {children && <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>}
              {footer && (
                <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-paper/60 px-5 py-3">
                  {footer}
                </footer>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

export function Drawer({ open, onClose, title, description, children, footer, size = "md" }: OverlayProps) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const reduce = useReducedMotion();
  useOverlayBehaviour(open, onClose, panel);
  const width = { sm: "sm:max-w-sm", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-3xl" }[size];
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              className="absolute inset-0 bg-leaf-950/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              className={clsx("relative flex h-full w-full flex-col bg-surface shadow-float focus:outline-none", width)}
              initial={reduce ? { opacity: 0 } : { x: "100%" }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 40 }}
            >
              <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                <div>
                  <h2 id={titleId} className="display text-lg font-semibold">
                    {title}
                  </h2>
                  {description && <div className="mt-1 text-sm text-ink-muted">{description}</div>}
                </div>
                <button
                  type="button"
                  data-close
                  onClick={onClose}
                  aria-label="Close"
                  className="-mr-1 rounded-md p-1.5 text-ink-subtle hover:bg-surface-2 hover:text-ink"
                >
                  <X className="size-5" />
                </button>
              </header>
              <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
              {footer && (
                <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-paper/60 px-5 py-3">
                  {footer}
                </footer>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

/**
 * Confirmation for destructive or irreversible actions. When `reasonLabel` is
 * set, a reason is required — the API rejects voids and refunds without one.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  tone = "danger",
  reasonLabel,
  pending,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  tone?: "danger" | "primary";
  reasonLabel?: string;
  pending?: boolean;
  children?: React.ReactNode;
}) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  useOnChange(open, (isOpen) => {
    if (isOpen) {
      setReason("");
      setTouched(false);
    }
  });
  const missing = Boolean(reasonLabel) && !reason.trim();
  return (
    <Dialog
      open={open}
      onClose={pending ? () => undefined : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            variant={tone}
            loading={pending}
            onClick={() => {
              setTouched(true);
              if (!missing) onConfirm(reason.trim());
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {(reasonLabel || children) && (
        <div className="space-y-4">
          {children}
          {reasonLabel && (
            <Field label={reasonLabel} required error={touched && missing ? "Add a reason. It is kept in the activity log." : undefined}>
              {(props) => (
                <Textarea
                  {...props}
                  rows={2}
                  maxLength={200}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Visible to owners and managers in the activity log"
                />
              )}
            </Field>
          )}
        </div>
      )}
    </Dialog>
  );
}
