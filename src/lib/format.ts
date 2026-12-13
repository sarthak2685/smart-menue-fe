import type { RequestStatus, RequestType, Station, TicketStatus } from "./types";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const inrExact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const money = (value: number) => inr.format(value ?? 0);
export const moneyExact = (value: number) => inrExact.format(value ?? 0);
export const number = (value: number) => new Intl.NumberFormat("en-IN").format(value ?? 0);

const IST = "Asia/Kolkata";

export function dateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function dateOnly(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: IST, day: "numeric", month: "short", year: "numeric" }).format(
    new Date(value),
  );
}

export function clock(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit" }).format(
    new Date(value),
  );
}

/** "4 min", "1 h 5 min" since a timestamp. */
export function elapsed(from: string | Date | null | undefined, now = Date.now()) {
  if (!from) return "—";
  const minutes = Math.max(0, Math.floor((now - new Date(from).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${minutes % 60} min`;
}

export function minutesSince(from: string | null | undefined, now = Date.now()) {
  if (!from) return 0;
  return Math.max(0, (now - new Date(from).getTime()) / 60000);
}

export function seconds(value: number | null) {
  if (value === null || value === undefined) return "—";
  if (value < 90) return `${Math.round(value)} s`;
  return `${(value / 60).toFixed(1)} min`;
}

export function minutes(value: number | null) {
  if (value === null || value === undefined) return "—";
  if (value < 90) return `${Math.round(value)} min`;
  return `${(value / 60).toFixed(1)} h`;
}

export const REQUEST_LABEL: Record<RequestType, string> = {
  call_waiter: "Call waiter",
  water: "Water",
  cutlery: "Cutlery",
  cleanup: "Clean table",
  bill: "Bill please",
  call_manager: "Call manager",
};

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  pending: "Waiting for waiter",
  accepted: "On the way",
  escalated_manager: "Escalated to manager",
  escalated_owner: "Escalated to owner",
  done: "Done",
};

export const STATION_LABEL: Record<Station, string> = {
  kitchen: "Kitchen",
  tandoor: "Tandoor",
  grill: "Grill",
  bar: "Bar",
  dessert: "Dessert",
};

export const TICKET_LABEL: Record<TicketStatus, string> = {
  new: "New",
  preparing: "Cooking",
  ready: "Ready",
  served: "Served",
  void: "Void",
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

/** Start/end of a local (IST) day as ISO strings, for report ranges. */
export function istDay(date: string) {
  const start = new Date(`${date}T00:00:00+05:30`);
  const end = new Date(start.getTime() + 86_400_000);
  return { from: start.toISOString(), to: end.toISOString() };
}

export function todayIst() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(new Date());
}

export function shiftDate(date: string, days: number) {
  const d = new Date(`${date}T12:00:00+05:30`);
  d.setUTCDate(d.getUTCDate() + days);
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(d);
}
