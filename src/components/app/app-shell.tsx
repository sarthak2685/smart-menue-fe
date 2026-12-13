"use client";

import clsx from "clsx";
import {
  BarChart3,
  BellRing,
  Building2,
  ChefHat,
  ClipboardList,
  Clock4,
  CreditCard,
  Gift,
  History,
  LayoutGrid,
  LogOut,
  Menu as MenuIcon,
  QrCode,
  ReceiptText,
  Settings,
  Soup,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { BrandMark } from "@/components/brand";
import { ThemeIcon, useTheme } from "@/components/theme/theme";
import { initials } from "@/lib/format";
import { navFor, ROLE_LABEL, routeFor, type NavIcon } from "@/lib/permissions";
import { useLiveState } from "./live-provider";
import { useOnChange } from "@/lib/hooks";

const ICONS: Record<NavIcon, React.ComponentType<{ className?: string }>> = {
  overview: LayoutGrid,
  floor: UtensilsCrossed,
  kitchen: ChefHat,
  calls: BellRing,
  menu: Soup,
  tables: QrCode,
  shift: Clock4,
  invoices: ReceiptText,
  payments: CreditCard,
  offers: Gift,
  guests: Users,
  reports: BarChart3,
  staff: ClipboardList,
  activity: History,
  settings: Settings,
  outlets: Building2,
};

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { role } = useAuth();
  const pathname = usePathname();
  const items = navFor(role);
  const active = routeFor(pathname)?.href;
  const groups = [...new Set(items.map((item) => item.group))];
  return (
    <nav aria-label="Main" className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group}>
          {groups.length > 1 && (
            <p className="px-3 pb-1.5 text-[11px] font-bold tracking-[0.12em] text-ink-muted uppercase">{group}</p>
          )}
          <ul className="flex flex-col gap-0.5">
            {items
              .filter((item) => item.group === group)
              .map((item) => {
                const Icon = ICONS[item.icon];
                const isActive = active === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      className={clsx(
                        "relative flex min-h-[42px] items-center gap-3 rounded-[11px] px-3 text-[15px] font-medium transition-colors",
                        isActive ? "bg-surface-2 text-ink" : "text-ink-muted hover:bg-surface-2 hover:text-ink",
                      )}
                    >
                      {isActive && <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-leaf-900" aria-hidden />}
                      <Icon className={clsx("size-[18px] shrink-0", isActive && "text-leaf-700")} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function LiveDot() {
  const state = useLiveState();
  const { role } = useAuth();
  if (role === "superadmin") return null;
  const label = state === "live" ? "Live" : state === "connecting" ? "Connecting" : "Offline";
  return (
    <span
      className="hidden h-11 items-center gap-2 rounded-[12px] border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink-muted sm:inline-flex"
      title={
        state === "live"
          ? "Receiving live tickets and calls"
          : role === "waiter"
            ? "Not connected. Guest calls go to the manager until you reconnect."
            : "Not connected. Pages refresh every few seconds instead."
      }
    >
      <span
        className={clsx(
          "size-2 rounded-full",
          state === "live" ? "bg-ok shadow-[0_0_8px_var(--color-ok)]" : state === "connecting" ? "bg-amber-500" : "bg-chili-600",
        )}
      />
      {label}
    </span>
  );
}

function UserMenu() {
  const { me, role, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  if (!me || !role) return null;
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-surface-2"
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-leaf-900 text-[14px] font-bold text-on-brand">
          {initials(me.user.name)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-[14px] leading-tight font-bold">{me.user.name}</span>
          <span className="block text-[12px] leading-tight text-ink-muted">{ROLE_LABEL[role]}</span>
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-[16px] border border-line bg-surface shadow-float"
          >
            <div className="border-b border-line px-4 py-3">
              <p className="text-sm font-medium">{me.user.name}</p>
              <p className="truncate text-xs text-ink-subtle">{me.user.email}</p>
              <p className="mt-1.5 text-xs text-ink-muted">
                {ROLE_LABEL[role]}
                {me.outlet ? ` at ${me.outlet.name}` : ""}
              </p>
            </div>
            <button
              role="menuitem"
              type="button"
              onClick={() => void logout()}
              className="flex w-full items-center gap-2 px-4 py-3 text-sm text-ink hover:bg-surface-2"
            >
              <LogOut className="size-4 text-ink-subtle" /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme("dark");
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="grid size-11 cursor-pointer place-items-center rounded-[12px] border border-line bg-surface text-ink transition-colors hover:bg-surface-2"
    >
      <ThemeIcon theme={theme} />
    </button>
  );
}

function OutletCard({ place, sub }: { place: string; sub: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-line bg-paper p-3">
      <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-surface-2 font-display font-extrabold text-leaf-700">
        {initials(place)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-bold">{place}</span>
        <span className="block truncate text-[12px] text-ink-muted">{sub}</span>
      </span>
    </div>
  );
}

function StatusCard() {
  const state = useLiveState();
  const { role } = useAuth();
  const label =
    role === "superadmin"
      ? "Platform console"
      : state === "live"
        ? "Live · updating now"
        : state === "connecting"
          ? "Connecting…"
          : "Offline · refreshing";
  return (
    <div className="mt-auto rounded-[16px] bg-[#17181c] p-4 text-[#f3f0ea]">
      <div className="flex items-center gap-2 text-[13px] text-[#b4b3ba]">
        <span
          className={clsx(
            "size-2 rounded-full",
            role === "superadmin" || state === "live" ? "bg-[#2f9e63] shadow-[0_0_8px_#2f9e63]" : state === "connecting" ? "bg-[#e0a100]" : "bg-[#f2624f]",
          )}
        />
        {label}
      </div>
      <p className="mt-1.5 font-display text-[17px] font-bold">{role ? ROLE_LABEL[role] : "Staff"} view</p>
      <p className="mt-0.5 text-[13px] text-[#b4b3ba]">You see only the parts your role needs.</p>
    </div>
  );
}

function Sidebar({ place, sub, onNavigate, onClose }: { place: string; sub: string; onNavigate?: () => void; onClose?: () => void }) {
  return (
    <>
      <div className="flex items-center justify-between px-2">
        <Link href="/" aria-label="Smart Menu home" className="flex items-center gap-2.5 font-display text-[19px] font-extrabold tracking-[-0.02em]">
          <BrandMark size={30} />
          <span>
            Smart Menu<span className="text-[#ff7a2f]">.</span>
          </span>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 place-items-center rounded-[10px] text-ink-muted hover:bg-surface-2 hover:text-ink"
            aria-label="Close navigation"
          >
            <X className="size-5" />
          </button>
        )}
      </div>
      <OutletCard place={place} sub={sub} />
      <div className="-mx-1 flex-1 overflow-y-auto px-1 scrollbar-none">
        <NavList onNavigate={onNavigate} />
      </div>
      <StatusCard />
    </>
  );
}

function today() {
  return new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { me, role } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  useOnChange(pathname, () => setMobileOpen(false));
  const place = me?.outlet?.name ?? "Smart Menu";
  const sub = role === "superadmin" ? "Platform admin" : role ? `${ROLE_LABEL[role]} · outlet` : "Outlet";
  const section = routeFor(pathname)?.label;
  const reduce = useReducedMotion();

  return (
    <div className="sm-staff min-h-dvh bg-paper text-ink lg:pl-[264px]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col gap-[22px] border-r border-line bg-surface px-4 py-[22px] lg:flex">
        <Sidebar place={place} sub={sub} />
      </aside>

      {/* Mobile nav drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-leaf-950/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={reduce ? false : { x: "-100%" }}
              animate={{ x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: "-100%" }}
              transition={{ type: "spring", stiffness: 400, damping: 40 }}
              className="absolute inset-y-0 left-0 flex w-[288px] max-w-[85vw] flex-col gap-[22px] border-r border-line bg-surface px-4 py-[22px]"
              aria-label="Navigation"
            >
              <Sidebar place={place} sub={sub} onNavigate={() => setMobileOpen(false)} onClose={() => setMobileOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <header className="sticky top-0 z-20 flex min-h-[76px] items-center gap-3 border-b border-line bg-paper/85 px-4 py-3 backdrop-blur-md sm:px-8">
        <button
          type="button"
          className="-ml-1 grid size-11 place-items-center rounded-[12px] border border-line bg-surface text-ink hover:bg-surface-2 lg:hidden"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
        >
          <MenuIcon className="size-5" />
        </button>
        <div className="mr-auto min-w-0">
          <p className="truncate font-display text-[18px] leading-tight font-extrabold tracking-[-0.02em]">{section ?? place}</p>
          <p className="truncate text-[13px] text-ink-muted" suppressHydrationWarning>
            {today()} · {place}
          </p>
        </div>
        <LiveDot />
        <ThemeToggle />
        <UserMenu />
      </header>

      <main id="main" className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-8 sm:py-8">
        {children}
      </main>
    </div>
  );
}
