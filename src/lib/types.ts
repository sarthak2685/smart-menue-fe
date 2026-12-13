// Shapes returned by the Smart Menu API. Each one mirrors a `present()`
// function in be/src/modules — keep them in step with the backend.

export const ROLES = ["superadmin", "owner", "manager", "waiter", "chef"] as const;
export type Role = (typeof ROLES)[number];
export type OutletRole = Exclude<Role, "superadmin">;

export interface MembershipChoice {
  id: string;
  role: Role;
  outletId: string | null;
  outletName: string;
}

export type LoginResult =
  | { needsSelection: true; memberships: MembershipChoice[] }
  | { needsSelection: false; role: Role; outletId: string | null; memberships: MembershipChoice[] };

export interface Outlet {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended";
  gstin: string;
  fssai: string;
  upiId: string;
  invoicePrefix: string;
  serviceStyle: "traditional" | "modern" | "mixed";
  menuSkin: "modern" | "traditional";
  requireOrderOtp: boolean;
  googleReviewUrl: string;
  loyaltyRupeesPerPoint: number;
  pointValue: number;
}

export interface PlatformOutlet extends Outlet {
  ownerEmail: string;
  ownerName: string;
}

export interface Me {
  user: { id: string; name: string; email: string };
  membership: { id: string; role: Role; outletId: string | null };
  outlet: Outlet | null;
}

export interface StaffMember {
  membershipId: string;
  userId: string;
  name: string;
  email: string;
  role: Role;
}

export type Station = "kitchen" | "tandoor" | "grill" | "bar" | "dessert";
export type Veg = "veg" | "nonveg" | "egg";
export type TaxMode = "inclusive" | "exclusive";

export interface Category {
  id: string;
  nameEn: string;
  nameHi: string;
  sort: number;
  active: boolean;
}

export interface PricedOption {
  id: string;
  name: string;
  priceDelta: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  required: boolean;
  max: number;
  options: PricedOption[];
}

export interface Item {
  id: string;
  categoryId: string;
  nameEn: string;
  nameHi: string;
  descriptionEn: string;
  descriptionHi: string;
  price: number;
  taxRate: number;
  taxMode: TaxMode;
  veg: Veg;
  spice: number;
  allergens: string[];
  station: Station;
  imageUrl: string;
  soldOut: boolean;
  active: boolean;
  sort: number;
  variants: PricedOption[];
  modifierGroups: ModifierGroup[];
}

export interface Catalog {
  categories: Category[];
  items: Item[];
}

export interface ItemInput {
  categoryId: string;
  nameEn: string;
  nameHi?: string;
  descriptionEn?: string;
  descriptionHi?: string;
  price: number;
  taxRate: number;
  taxMode: TaxMode;
  veg: Veg;
  spice?: number;
  allergens?: string[];
  station: Station;
  imageUrl?: string;
  sort?: number;
  variants?: { name: string; priceDelta: number }[];
  modifierGroups?: {
    name: string;
    required?: boolean;
    max?: number;
    options: { name: string; priceDelta: number }[];
  }[];
}

export interface Section {
  id: string;
  name: string;
  serviceStyle: "traditional" | "modern" | null;
  sort: number;
}

export interface Table {
  id: string;
  sectionId: string;
  name: string;
  active: boolean;
}

export interface TableQr {
  id: string;
  name: string;
  sectionId?: string;
  url: string;
  qrDataUrl: string;
}

export interface Shift {
  id: string | null;
  startedBy?: string;
  endedAt?: string | null;
  startedAt?: string | null;
  assignments: { id: string; sectionId: string; waiterId: string }[];
}

export type LineStatus = "fired" | "served" | "void";

export interface SessionLine {
  id: string;
  itemId: string;
  name: string;
  variantName: string;
  modifierNames: string[];
  qty: number;
  unitPrice: number;
  taxRate: number;
  taxMode: TaxMode;
  notes: string;
  guestLabel: string;
  status: LineStatus;
  voidReason: string;
  station: string;
  invoiceId: string | null;
}

export interface TableSession {
  id: string;
  outletId: string;
  tableId: string;
  sectionId: string;
  tableName: string;
  status: "open" | "billing" | "closed";
  phoneMasked: string;
  loyaltyAccountId: string | null;
  openedAt: string | null;
  closedAt: string | null;
  lines: SessionLine[];
}

export interface OrderLineInput {
  itemId: string;
  variantId?: string;
  modifierIds?: string[];
  qty: number;
  notes?: string;
  guestLabel?: string;
}

export type TicketStatus = "new" | "preparing" | "ready" | "served" | "void";

export interface KitchenTicket {
  id: string;
  sessionId: string;
  tableId: string;
  tableName: string;
  station: string;
  status: TicketStatus;
  waiterId: string | null;
  readyAt: string | null;
  createdAt: string | null;
  lines: { lineId: string; name: string; qty: number; notes: string; voided: boolean }[];
}

export type RequestType = "call_waiter" | "water" | "cutlery" | "cleanup" | "bill" | "call_manager";
export type RequestStatus = "pending" | "accepted" | "escalated_manager" | "escalated_owner" | "done";

export interface ServiceRequest {
  id: string;
  tableId: string;
  tableName: string;
  type: RequestType;
  status: RequestStatus;
  assignedWaiterId: string | null;
  acceptedByName: string;
  createdAt: string | null;
  acceptedAt: string | null;
}

export interface InvoiceLine {
  lineId: string;
  name: string;
  qty: number;
  net: number;
  tax: number;
  gross: number;
}

export type InvoiceStatus = "issued" | "paid" | "void" | "refunded";

export interface Invoice {
  id: string;
  sessionId: string;
  tableName: string;
  number: string;
  fy: string;
  lines: InvoiceLine[];
  net: number;
  tax: number;
  discount: number;
  discountReason: string;
  loyalty: number;
  loyaltyPoints: number;
  total: number;
  splitPeople: number;
  status: InvoiceStatus;
  issuedBy?: string;
  voidReason: string;
  createdAt: string | null;
}

export type PaymentMethod = "cash" | "upi" | "card";

export interface Payment {
  id: string;
  invoiceId: string;
  method: PaymentMethod;
  amount: number;
  refundedAmount: number;
  status: "pending" | "recorded" | "refunded";
  reference: string;
  createdAt: string | null;
}

export interface InvoiceDetail extends Invoice {
  payments: Payment[];
  shares: number[];
}

export interface IssueInput {
  sessionId: string;
  lineIds?: string[];
  discount?: number;
  discountReason?: string;
  offerId?: string;
  loyaltyPoints?: number;
  splitPeople?: number;
}

export interface Offer {
  id: string;
  name: string;
  type: "percent" | "flat" | "item";
  value: number;
  itemId: string;
  minBill: number;
  happyHour: { days: number[]; start: string; end: string } | null;
  perGuest: number;
  active: boolean;
}

export interface OfferInput {
  name: string;
  type: Offer["type"];
  value: number;
  itemId?: string;
  minBill?: number;
  days?: number[];
  start?: string;
  end?: string;
  perGuest?: number;
  active?: boolean;
}

export interface LoyaltyAccount {
  id: string;
  phone: string;
  points: number;
  lastVisitAt: string | null;
  birthday: string;
}

export interface Overview {
  range: { from: string; to: string };
  sales: number;
  bills: number;
  tax: number;
  discounts: number;
  voids: number;
  refunds: number;
  avgCallSeconds: number | null;
  avgKitchenSeconds: number | null;
  avgTurnMinutes: number | null;
  loyalty: { accounts: number; earned: number; redeemed: number };
  offers: { id: string; uses: number }[];
  topItems: { name: string; qty: number; amount: number }[];
  hourly: { hour: number; total: number }[];
}

export interface LiveCounts {
  openSessions: number;
  pendingCalls: number;
  kitchenQueue: number;
}

export interface DayCloseResult {
  day: string;
  snapshot: Overview;
  alreadyClosed: boolean;
}

export interface AuditEntry {
  id: string;
  actorId: string;
  action: string;
  entity: string;
  entityId: string;
  reason: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationJob {
  id: string;
  type: string;
  to: string;
  payload: Record<string, unknown>;
  status: "pending" | "sent" | "failed";
  createdAt: string;
  sentAt: string | null;
}

// Guest (QR table) page.
export interface GuestOutlet {
  id: string;
  name: string;
  serviceStyle: Outlet["serviceStyle"];
  menuSkin: Outlet["menuSkin"];
  requireOrderOtp: boolean;
  upiId: string;
  gstin: string;
  fssai: string;
  googleReviewUrl: string;
  loyaltyRupeesPerPoint: number;
  pointValue: number;
}

export interface GuestBootstrap {
  outlet: GuestOutlet;
  table: { id: string; name: string; sectionName: string };
  serviceStyle: "traditional" | "modern";
  menu: Catalog;
  session: TableSession | null;
  requests: ServiceRequest[];
  offers: Offer[];
  invoices: Invoice[];
}
