// Every backend endpoint the frontend uses, in one place. Paths and bodies
// match the NestJS controllers in be/src/modules exactly; nothing here exists
// only on the frontend.
import { api, downloadFile } from "./api-client";
import type {
  AuditEntry,
  Catalog,
  Category,
  DayCloseResult,
  GuestBootstrap,
  Invoice,
  InvoiceDetail,
  IssueInput,
  Item,
  ItemInput,
  KitchenTicket,
  LiveCounts,
  LoginResult,
  LoyaltyAccount,
  Me,
  NotificationJob,
  Offer,
  OfferInput,
  OrderLineInput,
  Outlet,
  Overview,
  Payment,
  PaymentMethod,
  PlatformOutlet,
  RequestType,
  Role,
  Section,
  ServiceRequest,
  Shift,
  StaffMember,
  Table,
  TableQr,
  TableSession,
} from "./types";

export const authApi = {
  login: (email: string, password: string) =>
    api<LoginResult>("/auth/login", { method: "POST", body: { email, password } }),
  signup: (body: { outletName: string; ownerName: string; email: string; password: string }) =>
    api<{ role: Role; outletId: string | null }>("/auth/signup", { method: "POST", body }),
  select: (membershipId: string) =>
    api<{ role: Role; outletId: string | null }>("/auth/select", { method: "POST", body: { membershipId } }),
  logout: () => api<{ ok: true }>("/auth/logout", { method: "POST" }),
  // `me` refreshes on 401 like any other call: it is how a returning visitor's
  // 15-minute access cookie gets renewed from the 7-day refresh cookie.
  me: () => api<Me>("/auth/me", { refresh: true }),
};

export const platformApi = {
  outlets: () => api<PlatformOutlet[]>("/platform/outlets"),
  outlet: (id: string) => api<PlatformOutlet>(`/platform/outlets/${id}`),
  createOutlet: (body: { outletName: string; ownerName: string; ownerEmail: string; ownerPassword: string }) =>
    api<Outlet>("/platform/outlets", { method: "POST", body }),
  updateOutlet: (id: string, body: { name?: string; ownerName?: string; gstin?: string; fssai?: string }) =>
    api<PlatformOutlet>(`/platform/outlets/${id}`, { method: "PATCH", body }),
  setStatus: (id: string, status: Outlet["status"]) =>
    api<Outlet>(`/platform/outlets/${id}/status`, { method: "PATCH", body: { status } }),
  deleteOutlet: (id: string) => api<{ ok: true }>(`/platform/outlets/${id}`, { method: "DELETE" }),
};

export const outletApi = {
  current: () => api<Outlet>("/outlets/current"),
  update: (body: Partial<Omit<Outlet, "id" | "slug" | "status">>) =>
    api<Outlet>("/outlets/current", { method: "PATCH", body }),
  staff: () => api<StaffMember[]>("/outlets/staff"),
  createStaff: (body: { name: string; email: string; password: string; role: "manager" | "waiter" | "chef" }) =>
    api<{ id: string; name: string; email: string; role: Role; membershipId: string }>("/outlets/staff", {
      method: "POST",
      body,
    }),
};

export const catalogApi = {
  list: () => api<Catalog>("/catalog"),
  createCategory: (body: { nameEn: string; nameHi?: string; sort?: number }) =>
    api<Category>("/catalog/categories", { method: "POST", body }),
  createItem: (body: ItemInput) => api<Item>("/catalog/items", { method: "POST", body }),
  updateItem: (id: string, body: ItemInput) => api<Item>(`/catalog/items/${id}`, { method: "PATCH", body }),
  setSoldOut: (id: string, soldOut: boolean) =>
    api<Item>(`/catalog/items/${id}/availability`, { method: "PATCH", body: { soldOut } }),
  remove: (id: string) => api<Item>(`/catalog/items/${id}`, { method: "DELETE" }),
};

export const floorApi = {
  sections: () => api<Section[]>("/floor/sections"),
  createSection: (body: { name: string; serviceStyle?: "traditional" | "modern" }) =>
    api<Section>("/floor/sections", { method: "POST", body }),
  tables: () => api<Table[]>("/floor/tables"),
  createTable: (body: { sectionId: string; name: string }) => api<TableQr>("/floor/tables", { method: "POST", body }),
  rotateQr: (id: string) => api<TableQr>(`/floor/tables/${id}/qr`, { method: "POST" }),
  shift: () => api<Shift>("/floor/shift"),
  startShift: () => api<Shift>("/floor/shift/start", { method: "POST" }),
  endShift: () => api<Shift>("/floor/shift/end", { method: "POST" }),
  assign: (body: { sectionId: string; waiterId: string }) =>
    api<{ id: string; sectionId: string; waiterId: string }>("/floor/assignments", { method: "POST", body }),
};

export const sessionsApi = {
  list: () => api<TableSession[]>("/sessions"),
  get: (id: string) => api<TableSession>(`/sessions/${id}`),
  order: (body: { tableId: string; guestLabel?: string; lines: OrderLineInput[] }) =>
    api<{ session: TableSession; tickets: { id: string; station: string; status: string }[] }>("/sessions/orders", {
      method: "POST",
      body,
    }),
  voidLine: (id: string, lineId: string, reason: string) =>
    api<TableSession>(`/sessions/${id}/lines/${lineId}/void`, { method: "PATCH", body: { reason } }),
  served: (id: string, lineId: string) =>
    api<TableSession>(`/sessions/${id}/lines/${lineId}/served`, { method: "PATCH" }),
  reopen: (id: string) => api<TableSession>(`/sessions/${id}/reopen`, { method: "POST" }),
};

export const kitchenApi = {
  list: () => api<KitchenTicket[]>("/kitchen/tickets"),
  setStatus: (id: string, status: "preparing" | "ready" | "served") =>
    api<KitchenTicket>(`/kitchen/tickets/${id}`, { method: "PATCH", body: { status } }),
};

export const requestsApi = {
  list: () => api<ServiceRequest[]>("/service-requests"),
  accept: (id: string) => api<ServiceRequest>(`/service-requests/${id}/accept`, { method: "POST" }),
  done: (id: string) => api<ServiceRequest>(`/service-requests/${id}/done`, { method: "POST" }),
};

export const billingApi = {
  invoices: () => api<Invoice[]>("/billing/invoices"),
  invoice: (id: string) => api<InvoiceDetail>(`/billing/invoices/${id}`),
  issue: (body: IssueInput) => api<Invoice>("/billing/invoices", { method: "POST", body }),
  void: (id: string, reason: string) =>
    api<Invoice>(`/billing/invoices/${id}/void`, { method: "POST", body: { reason } }),
  downloadPdf: (id: string, number: string) => downloadFile(`/billing/invoices/${id}/pdf`, `${number}.pdf`),
  exportCsv: (from?: string, to?: string) =>
    downloadFile("/billing/invoices/export", `invoices-${new Date().toISOString().slice(0, 10)}.csv`, { from, to }),
  payments: () => api<Payment[]>("/billing/payments"),
  pay: (body: { invoiceId: string; method: PaymentMethod; amount: number; reference?: string; idempotencyKey: string }) =>
    api<Payment>("/billing/payments", { method: "POST", body }),
  confirm: (id: string) => api<Payment>(`/billing/payments/${id}/confirm`, { method: "POST" }),
  refund: (id: string, reason: string, amount?: number) =>
    api<Payment>(`/billing/payments/${id}/refund`, { method: "POST", body: { reason, amount } }),
};

export const offersApi = {
  list: () => api<Offer[]>("/offers"),
  create: (body: OfferInput) => api<Offer>("/offers", { method: "POST", body }),
  setActive: (id: string, active: boolean) => api<Offer>(`/offers/${id}`, { method: "PATCH", body: { active } }),
};

export const loyaltyApi = {
  accounts: () => api<LoyaltyAccount[]>("/loyalty/accounts"),
  setBirthday: (id: string, birthday: string) =>
    api<{ id: string; birthday: string }>(`/loyalty/accounts/${id}`, { method: "PATCH", body: { birthday } }),
  winback: (inactiveDays: number) =>
    api<{ queued: number }>("/loyalty/winback", { method: "POST", body: { inactiveDays } }),
};

export const reportsApi = {
  overview: (from?: string, to?: string) => api<Overview>("/reports/overview", { query: { from, to } }),
  live: () => api<LiveCounts>("/reports/live"),
  closeDay: () => api<DayCloseResult>("/reports/day-close", { method: "POST" }),
};

export const activityApi = {
  audit: () => api<AuditEntry[]>("/audit"),
  notifications: () => api<NotificationJob[]>("/notifications"),
};

// Guest endpoints are authorised by the table's QR token, not by cookies.
const guest = (token: string) => `/guest/${encodeURIComponent(token)}`;
export const guestApi = {
  bootstrap: (token: string) => api<GuestBootstrap>(guest(token), { refresh: false }),
  order: (
    token: string,
    body: { lines: OrderLineInput[]; guestLabel?: string; phone?: string; otp?: string },
  ) =>
    api<{ session: TableSession }>(`${guest(token)}/orders`, { method: "POST", body, refresh: false }),
  call: (token: string, type: RequestType) =>
    api<ServiceRequest>(`${guest(token)}/calls`, { method: "POST", body: { type }, refresh: false }),
  otp: (token: string, phone: string, purpose: "loyalty" | "order") =>
    api<{ sent: boolean; phone: string; devOtp?: string }>(`${guest(token)}/otp`, {
      method: "POST",
      body: { phone, purpose },
      refresh: false,
    }),
  loyalty: (token: string, phone: string, code: string) =>
    api<{ verified: boolean; accountId: string; points: number; phone: string }>(`${guest(token)}/loyalty`, {
      method: "POST",
      body: { phone, code },
      refresh: false,
    }),
  pay: (token: string, body: { invoiceId: string; amount: number; reference?: string; idempotencyKey: string }) =>
    api<Payment>(`${guest(token)}/payments`, { method: "POST", body, refresh: false }),
  rate: (token: string, score: number, comment?: string) =>
    api<{ id: string; score: number; googleReviewUrl: string }>(`${guest(token)}/rating`, {
      method: "POST",
      body: { score, comment },
      refresh: false,
    }),
  downloadPdf: (token: string, id: string, number: string) =>
    downloadFile(`${guest(token)}/invoices/${id}/pdf`, `${number}.pdf`),
};

export const qk = {
  me: ["me"] as const,
  outlet: ["outlet"] as const,
  staff: ["staff"] as const,
  platformOutlets: ["platform", "outlets"] as const,
  catalog: ["catalog"] as const,
  sections: ["floor", "sections"] as const,
  tables: ["floor", "tables"] as const,
  shift: ["floor", "shift"] as const,
  sessions: ["sessions"] as const,
  session: (id: string) => ["sessions", id] as const,
  tickets: ["kitchen", "tickets"] as const,
  requests: ["service-requests"] as const,
  invoices: ["billing", "invoices"] as const,
  invoice: (id: string) => ["billing", "invoices", id] as const,
  payments: ["billing", "payments"] as const,
  offers: ["offers"] as const,
  loyalty: ["loyalty"] as const,
  overview: (from?: string, to?: string) => ["reports", "overview", from ?? "", to ?? ""] as const,
  live: ["reports", "live"] as const,
  audit: ["audit"] as const,
  notifications: ["notifications"] as const,
  guest: (token: string) => ["guest", token] as const,
};
