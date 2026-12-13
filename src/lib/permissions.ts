// The single source of truth for what each role may see and do in the UI.
// Every capability below maps to the @Roles(...) decorators on the NestJS
// controllers; the API enforces the same rules independently, so this file
// only decides what to show — it never grants anything.
import type { Role } from "./types";

export const CAPABILITIES = {
  // Platform
  "platform.outlets": ["superadmin"],

  // Outlet overview & reports
  "dashboard.outlet": ["owner", "manager"],
  "reports.view": ["owner", "manager"],
  "reports.dayClose": ["owner", "manager"],

  // Menu
  "menu.view": ["owner", "manager", "waiter", "chef"],
  "menu.manage": ["owner", "manager"],
  "menu.availability": ["owner", "manager", "chef"],

  // Floor, tables & QR
  "floor.view": ["owner", "manager", "waiter"],
  "floor.manage": ["owner", "manager"],
  "shift.view": ["owner", "manager", "waiter"],
  "shift.manage": ["owner", "manager"],

  // Table service
  "orders.view": ["owner", "manager", "waiter"],
  "orders.create": ["owner", "manager", "waiter"],
  "orders.serve": ["owner", "manager", "waiter"],
  "orders.void": ["owner", "manager"],
  "orders.reopen": ["owner", "manager"],
  "requests.handle": ["owner", "manager", "waiter"],

  // Kitchen
  "kitchen.view": ["owner", "manager", "waiter", "chef"],
  "kitchen.cook": ["owner", "manager", "chef"], // move tickets to preparing / ready
  "kitchen.serve": ["owner", "manager", "waiter"], // mark ready tickets served

  // Money
  "billing.view": ["owner", "manager"],
  "billing.issue": ["owner", "manager"],
  "billing.void": ["owner", "manager"],
  "payments.record": ["owner", "manager"],
  "payments.refund": ["owner", "manager"],
  "offers.manage": ["owner", "manager"],
  "loyalty.manage": ["owner", "manager"],

  // People & settings
  "staff.view": ["owner", "manager"],
  "staff.create": ["owner", "manager"],
  "activity.view": ["owner", "manager"],
  "settings.view": ["owner", "manager"],
  "settings.business": ["owner"], // legal, UPI, invoice and loyalty settings
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof CAPABILITIES;

export function can(role: Role | null | undefined, capability: Capability): boolean {
  if (!role) return false;
  return (CAPABILITIES[capability] as readonly Role[]).includes(role);
}

/** Outlet settings a manager may change (be/src/modules/outlets MANAGER_KEYS). */
export const MANAGER_SETTING_KEYS = ["serviceStyle", "menuSkin", "requireOrderOtp"] as const;

/** Roles each role may create as staff (OutletsService.createStaff). */
export function creatableStaffRoles(role: Role | null | undefined): ("manager" | "waiter" | "chef")[] {
  if (role === "owner") return ["manager", "waiter", "chef"];
  if (role === "manager") return ["waiter", "chef"];
  return [];
}

export type NavIcon =
  | "overview"
  | "floor"
  | "kitchen"
  | "calls"
  | "menu"
  | "tables"
  | "shift"
  | "invoices"
  | "payments"
  | "offers"
  | "guests"
  | "reports"
  | "staff"
  | "activity"
  | "settings"
  | "outlets";

export interface AppRoute {
  href: string;
  label: string;
  icon: NavIcon;
  capability: Capability;
  group: "Service" | "Menu & floor" | "Money" | "Outlet" | "Platform";
  /** Label override per role, when the same page means something else to them. */
  labelFor?: Partial<Record<Role, string>>;
}

// Order here is sidebar order. Every protected page under /app or /admin must
// be listed; the shell denies any path that is not matched here.
export const APP_ROUTES: AppRoute[] = [
  { href: "/admin", label: "Outlets", icon: "outlets", capability: "platform.outlets", group: "Platform" },

  { href: "/app", label: "Overview", icon: "overview", capability: "kitchen.view", group: "Service", labelFor: { waiter: "My floor", chef: "Today" } },
  { href: "/app/orders", label: "Tables & orders", icon: "floor", capability: "orders.view", group: "Service", labelFor: { waiter: "My tables" } },
  { href: "/app/kitchen", label: "Kitchen", icon: "kitchen", capability: "kitchen.view", group: "Service", labelFor: { chef: "Ticket board", waiter: "Pickups" } },
  { href: "/app/calls", label: "Guest calls", icon: "calls", capability: "requests.handle", group: "Service" },

  { href: "/app/menu", label: "Menu", icon: "menu", capability: "menu.view", group: "Menu & floor", labelFor: { chef: "Availability" } },
  { href: "/app/floor", label: "Tables & QR", icon: "tables", capability: "floor.manage", group: "Menu & floor" },
  { href: "/app/shift", label: "Shift", icon: "shift", capability: "shift.manage", group: "Menu & floor" },

  { href: "/app/invoices", label: "Invoices", icon: "invoices", capability: "billing.view", group: "Money" },
  { href: "/app/payments", label: "Payments", icon: "payments", capability: "payments.record", group: "Money" },
  { href: "/app/offers", label: "Offers", icon: "offers", capability: "offers.manage", group: "Money" },
  { href: "/app/guests", label: "Loyalty guests", icon: "guests", capability: "loyalty.manage", group: "Money" },
  { href: "/app/reports", label: "Reports", icon: "reports", capability: "reports.view", group: "Money" },

  { href: "/app/staff", label: "Staff", icon: "staff", capability: "staff.view", group: "Outlet" },
  { href: "/app/activity", label: "Activity", icon: "activity", capability: "activity.view", group: "Outlet" },
  { href: "/app/settings", label: "Settings", icon: "settings", capability: "settings.view", group: "Outlet" },
];

/** The route config that governs a pathname (longest matching prefix). */
export function routeFor(pathname: string): AppRoute | undefined {
  return [...APP_ROUTES]
    .sort((a, b) => b.href.length - a.href.length)
    .find((route) => pathname === route.href || pathname.startsWith(`${route.href}/`));
}

export function canVisit(role: Role | null | undefined, pathname: string): boolean {
  const route = routeFor(pathname);
  return Boolean(route && can(role, route.capability));
}

export function navFor(role: Role | null | undefined) {
  return APP_ROUTES.filter((route) => can(role, route.capability)).map((route) => ({
    ...route,
    label: (role && route.labelFor?.[role]) ?? route.label,
  }));
}

/** Where a role lands after signing in. */
export function homeFor(role: Role | null | undefined): string {
  if (role === "superadmin") return "/admin";
  if (role === "chef") return "/app/kitchen";
  if (role) return "/app";
  return "/login";
}

export const ROLE_LABEL: Record<Role, string> = {
  superadmin: "Platform admin",
  owner: "Owner",
  manager: "Manager",
  waiter: "Waiter",
  chef: "Chef",
};

/** Only send someone to a same-site path after sign-in (no open redirects). */
export function safeNext(next: string | null | undefined, role: Role): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return homeFor(role);
  return canVisit(role, next) ? next : homeFor(role);
}
