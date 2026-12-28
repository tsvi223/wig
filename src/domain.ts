import type {
  Activity,
  Appointment,
  AppState,
  Customer,
  GiftCard,
  GiftCardDesign,
  GiftCardType,
  Payment,
  SavedCard,
  ServiceKey,
  Wig,
  WorkOrder,
} from "./types";
import {
  addMonths,
  detectBrand,
  formatILS,
  generateGiftCode,
  giftCardStatus,
  nowISO,
  todayISO,
  uid,
} from "./lib/format";

/* ------------------------------------------------------------------ */
/* Input types                                                         */
/* ------------------------------------------------------------------ */

export type CustomerInput = Omit<Customer, "id" | "joinedAt" | "avatarTone"> & {
  id?: string;
  joinedAt?: string;
  avatarTone?: number;
};

export type WigInput = Omit<Wig, "id" | "code" | "receivedAt"> & {
  id?: string;
  code?: string;
  receivedAt?: string;
};

export type OrderInput = Omit<WorkOrder, "id" | "number" | "createdAt" | "deliveredAt"> & {
  id?: string;
  createdAt?: string;
};

export type PaymentInput = Omit<Payment, "id" | "status"> & {
  id?: string;
  status?: Payment["status"];
};

export type AppointmentInput = Omit<Appointment, "id"> & { id?: string };

export interface GiftCardInput {
  id?: string;
  type: GiftCardType;
  design: GiftCardDesign;
  recipientName: string;
  customerId?: string;
  title?: string;
  initialValue?: number;
  unitPrice?: number;
  treatmentsTotal?: number;
  serviceName?: string;
  message?: string;
  expiresAt?: string;
  code?: string;
}

export interface RedeemInput {
  amount?: number;
  units?: number;
  description: string;
  orderId?: string;
}

export interface SavedCardInput {
  id?: string;
  customerId: string;
  cardNumber: string;
  expiry: string;
  holderName: string;
  isDefault?: boolean;
}

/* ------------------------------------------------------------------ */
/* Result types                                                        */
/* ------------------------------------------------------------------ */

export interface Mutated<T> {
  state: AppState;
  data: T;
}

export type Ok<T> = { ok: true; state: AppState; data: T };
export type Fail = { ok: false; error: string };
export type Outcome<T> = Ok<T> | Fail;

export const EMPTY_STATE: AppState = {
  customers: [],
  wigs: [],
  orders: [],
  payments: [],
  appointments: [],
  giftCards: [],
  savedCards: [],
  activity: [],
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function makeActivity(entry: Omit<Activity, "id" | "date"> & { date?: string }): Activity {
  return {
    id: uid("act"),
    date: entry.date ?? nowISO(),
    type: entry.type,
    title: entry.title,
    description: entry.description,
    customerId: entry.customerId,
  };
}

function payLabel(method: Payment["method"]): string {
  switch (method) {
    case "כרטיס אשראי":
      return "בכרטיס אשראי";
    case "צ׳ק":
      return "בצ׳ק";
    case "העברה בנקאית":
      return "בהעברה בנקאית";
    case "ביט":
      return "בביט";
    case "שובר מתנה":
      return "בשובר מתנה";
    default:
      return "במזומן";
  }
}

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

export function createCustomer(state: AppState, input: CustomerInput): Mutated<Customer> {
  const customer: Customer = {
    ...input,
    id: input.id ?? uid("c"),
    joinedAt: input.joinedAt ?? todayISO(),
    avatarTone: input.avatarTone ?? state.customers.length % 6,
  };
  const next: AppState = {
    ...state,
    customers: [customer, ...state.customers],
    activity: [
      makeActivity({
        customerId: customer.id,
        type: "customer",
        title: "כרטיס לקוחה חדש",
        description: `נפתח כרטיס ל${customer.firstName} ${customer.lastName}`,
      }),
      ...state.activity,
    ],
  };
  return { state: next, data: customer };
}

export function patchCustomer(
  state: AppState,
  id: string,
  patch: Partial<Customer>,
): Mutated<Customer | null> {
  let updated: Customer | null = null;
  const customers = state.customers.map((c) => {
    if (c.id !== id) return c;
    updated = { ...c, ...patch, id: c.id };
    return updated;
  });
  return { state: { ...state, customers }, data: updated };
}

/* ------------------------------------------------------------------ */
/* Wigs                                                                */
/* ------------------------------------------------------------------ */

export function createWig(state: AppState, input: WigInput): Mutated<Wig> {
  const maxCode = state.wigs.reduce((max, w) => {
    const n = Number(w.code.replace(/\D/g, ""));
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 1053);
  const wig: Wig = {
    ...input,
    id: input.id ?? uid("w"),
    code: input.code?.trim() || `SH-${maxCode + 1}`,
    receivedAt: input.receivedAt ?? todayISO(),
  };
  const customer = state.customers.find((c) => c.id === wig.customerId);
  const next: AppState = {
    ...state,
    wigs: [wig, ...state.wigs],
    activity: [
      makeActivity({
        customerId: wig.customerId,
        type: "wig",
        title: customer ? "פאה נוספה לכרטיס הלקוחה" : "פאה חדשה במלאי",
        description: `${wig.model} · ${wig.code}${customer ? ` · ${customer.firstName} ${customer.lastName}` : ""}`,
      }),
      ...state.activity,
    ],
  };
  return { state: next, data: wig };
}

export function patchWig(state: AppState, id: string, patch: Partial<Wig>): Mutated<Wig | null> {
  let updated: Wig | null = null;
  const wigs = state.wigs.map((w) => {
    if (w.id !== id) return w;
    updated = { ...w, ...patch, id: w.id };
    return updated;
  });
  return { state: { ...state, wigs }, data: updated };
}

/* ------------------------------------------------------------------ */
/* Work orders                                                         */
/* ------------------------------------------------------------------ */

export function createOrder(state: AppState, input: OrderInput): Mutated<WorkOrder> {
  const maxNumber = state.orders.reduce((max, o) => {
    const n = Number(o.number);
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 1073);
  const order: WorkOrder = {
    ...input,
    id: input.id ?? uid("o"),
    number: String(maxNumber + 1),
    createdAt: input.createdAt ?? todayISO(),
    deliveredAt: input.status === "נמסרה" ? todayISO() : undefined,
  };
  let wigs = state.wigs;
  if (order.wigId) {
    wigs = state.wigs.map((w) => {
      if (w.id !== order.wigId) return w;
      if (order.status === "נמסרה") return { ...w, customerId: order.customerId, status: "אצל הלקוחה" as const };
      if (order.service === "newWig")
        return {
          ...w,
          customerId: order.customerId,
          status: w.status === "במלאי" ? ("שמורה" as const) : w.status,
        };
      return { ...w, customerId: order.customerId, status: "בטיפול" as const };
    });
  }
  const customer = state.customers.find((c) => c.id === order.customerId);
  const next: AppState = {
    ...state,
    orders: [order, ...state.orders],
    wigs,
    activity: [
      makeActivity({
        customerId: order.customerId,
        type: "order",
        title: "הזמנה חדשה נפתחה",
        description: `${customer?.firstName ?? ""} ${customer?.lastName ?? ""} · ${order.title}`.trim(),
      }),
      ...state.activity,
    ],
  };
  return { state: next, data: order };
}

export function patchOrder(
  state: AppState,
  id: string,
  patch: Partial<WorkOrder>,
): Mutated<{ order: WorkOrder; statusChanged: boolean } | null> {
  const prev = state.orders.find((o) => o.id === id);
  if (!prev) return { state, data: null };
  const updated: WorkOrder = {
    ...prev,
    ...patch,
    id: prev.id,
    deliveredAt:
      patch.status === "נמסרה"
        ? (prev.deliveredAt ?? todayISO())
        : (patch.deliveredAt ?? prev.deliveredAt),
  };
  let wigs = state.wigs;
  if (patch.status && patch.status !== prev.status) {
    if (updated.wigId) {
      wigs = state.wigs.map((w) => {
        if (w.id !== updated.wigId) return w;
        if (updated.status === "נמסרה")
          return { ...w, status: "אצל הלקוחה" as const, customerId: updated.customerId };
        if (updated.status === "בוטלה") {
          return w.status === "שמורה" || w.status === "בטיפול"
            ? { ...w, status: "במלאי" as const, customerId: undefined }
            : w;
        }
        if (
          updated.status === "בטיפול" ||
          updated.status === "ממתינה לחלקים" ||
          updated.status === "התקבלה"
        ) {
          return { ...w, status: "בטיפול" as const, customerId: updated.customerId };
        }
        return w;
      });
    }
  }
  const statusChanged = Boolean(patch.status && patch.status !== prev.status);
  const next: AppState = {
    ...state,
    wigs,
    orders: state.orders.map((o) => (o.id === id ? updated : o)),
    activity: statusChanged
      ? [
          makeActivity({
            customerId: updated.customerId,
            type: "order",
            title: updated.status === "נמסרה" ? "הזמנה נמסרה ללקוחה" : "סטטוס הזמנה עודכן",
            description: `#${updated.number} · ${updated.title} → ${updated.status}`,
          }),
          ...state.activity,
        ]
      : state.activity,
  };
  return { state: next, data: { order: updated, statusChanged } };
}

/* ------------------------------------------------------------------ */
/* Payments                                                            */
/* ------------------------------------------------------------------ */

export function createPayment(state: AppState, input: PaymentInput): Mutated<Payment> {
  let cardId = input.cardId;
  let cardLast4 = input.cardLast4;
  if (cardId) {
    const card = state.savedCards.find((c) => c.id === cardId);
    if (card) cardLast4 = card.last4;
  }
  const payment: Payment = {
    ...input,
    cardId,
    cardLast4,
    id: input.id ?? uid("p"),
    status: input.status ?? "שולם",
  };
  const customer = state.customers.find((c) => c.id === payment.customerId);
  const next: AppState = {
    ...state,
    payments: [payment, ...state.payments],
    activity: [
      makeActivity({
        customerId: payment.customerId,
        type: "payment",
        title: payment.status === "ממתין" ? "תשלום ממתין" : "התקבל תשלום",
        description: `${customer?.firstName ?? ""} ${customer?.lastName ?? ""} שילמה ${formatILS(payment.amount)} ${payLabel(payment.method)}${payment.installments && payment.installments > 1 ? ` · ${payment.installments} תשלומים` : ""}`.trim(),
        date: payment.date < todayISO() ? `${payment.date}T12:00:00` : undefined,
      }),
      ...state.activity,
    ],
  };
  return { state: next, data: payment };
}

/* ------------------------------------------------------------------ */
/* Appointments                                                        */
/* ------------------------------------------------------------------ */

export function createAppointment(state: AppState, input: AppointmentInput): Mutated<Appointment> {
  const appointment: Appointment = { ...input, id: input.id ?? uid("a") };
  const customer = state.customers.find((c) => c.id === appointment.customerId);
  const next: AppState = {
    ...state,
    appointments: [...state.appointments, appointment],
    activity: [
      makeActivity({
        customerId: appointment.customerId,
        type: "appointment",
        title: "נקבע תור חדש",
        description: `${customer?.firstName ?? ""} ${customer?.lastName ?? ""} · ${appointment.date} בשעה ${appointment.time}`,
      }),
      ...state.activity,
    ],
  };
  return { state: next, data: appointment };
}

export function patchAppointment(
  state: AppState,
  id: string,
  patch: Partial<Appointment>,
): Mutated<{ appointment: Appointment; statusChanged: boolean } | null> {
  const prev = state.appointments.find((a) => a.id === id);
  if (!prev) return { state, data: null };
  const updated = { ...prev, ...patch, id: prev.id };
  const statusChanged = Boolean(patch.status && patch.status !== prev.status);
  const next: AppState = {
    ...state,
    appointments: state.appointments.map((a) => (a.id === id ? updated : a)),
    activity: statusChanged
      ? [
          makeActivity({
            customerId: updated.customerId,
            type: "appointment",
            title:
              patch.status === "בוטל"
                ? "תור בוטל"
                : patch.status === "הגיעה"
                  ? "לקוחה הגיעה לתור"
                  : "סטטוס תור עודכן",
            description: `${updated.date} בשעה ${updated.time}`,
          }),
          ...state.activity,
        ]
      : state.activity,
  };
  return { state: next, data: { appointment: updated, statusChanged } };
}

/* ------------------------------------------------------------------ */
/* Gift cards                                                          */
/* ------------------------------------------------------------------ */

export function createGiftCard(state: AppState, input: GiftCardInput): Mutated<GiftCard> {
  const now = todayISO();
  const isGift = input.type === "gift";
  const value = isGift ? Math.max(0, Math.round(input.initialValue ?? 0)) : 0;
  const totalUnits = !isGift ? Math.max(1, Math.round(input.treatmentsTotal ?? 1)) : undefined;
  const title =
    input.title?.trim() || (isGift ? "שובר מתנה" : `כרטיסיית ${input.serviceName || "טיפולים"}`);
  const card: GiftCard = {
    id: input.id ?? uid("g"),
    code: input.code?.trim().toUpperCase() || generateGiftCode(),
    type: input.type,
    title,
    design: input.design,
    recipientName: input.recipientName.trim(),
    customerId: input.customerId || undefined,
    issuedAt: now,
    expiresAt: input.expiresAt || addMonths(now, 12),
    initialValue: value,
    balance: value,
    unitPrice: !isGift ? input.unitPrice : undefined,
    treatmentsTotal: totalUnits,
    treatmentsLeft: totalUnits,
    serviceName: !isGift ? input.serviceName : undefined,
    message: input.message?.trim() || undefined,
    transactions: [
      {
        id: uid("gt"),
        date: now,
        kind: "issue",
        amount: isGift ? value : undefined,
        units: totalUnits,
        description: isGift ? "הנפקת שובר מתנה" : `הנפקת כרטיסייה — ${totalUnits} טיפולים`,
      },
    ],
  };
  const next: AppState = {
    ...state,
    giftCards: [card, ...state.giftCards],
    activity: [
      makeActivity({
        customerId: card.customerId,
        type: "card",
        title: isGift ? "שובר מתנה הונפק" : "כרטיסיית טיפולים הונפקה",
        description: `${card.title} · ${card.recipientName} · ${card.code}`,
      }),
      ...state.activity,
    ],
  };
  return { state: next, data: card };
}

export function patchGiftCard(
  state: AppState,
  id: string,
  patch: Partial<GiftCard>,
): Mutated<GiftCard | null> {
  let updated: GiftCard | null = null;
  const giftCards = state.giftCards.map((g) => {
    if (g.id !== id) return g;
    updated = { ...g, ...patch, id: g.id };
    return updated;
  });
  return { state: { ...state, giftCards }, data: updated };
}

export function redeemGiftCard(
  state: AppState,
  id: string,
  input: RedeemInput,
): Outcome<{ card: GiftCard; payment?: Payment; amount?: number; units?: number }> {
  const card = state.giftCards.find((g) => g.id === id);
  if (!card) return { ok: false, error: "הכרטיס לא נמצא" };
  const status = giftCardStatus(card);
  if (status === "בוטל") return { ok: false, error: "לא ניתן לממש כרטיס מבוטל" };
  if (status === "פג תוקף") return { ok: false, error: "תוקף הכרטיס פג" };
  if (status === "מומש") return { ok: false, error: "ליתרה בכרטיס אין יתרה" };

  let amount: number | undefined;
  let units: number | undefined;
  const now = todayISO();

  if (card.type === "gift") {
    amount = Math.max(1, Math.round(input.amount ?? 0));
    if (amount > card.balance)
      return { ok: false, error: `היתרה בכרטיס היא ${formatILS(card.balance)} בלבד` };
  } else {
    units = Math.max(1, Math.round(input.units ?? 1));
    if (units > (card.treatmentsLeft ?? 0))
      return { ok: false, error: `נותרו ${card.treatmentsLeft} טיפולים בכרטיס` };
    amount = units * (card.unitPrice ?? 0);
  }

  const updatedCard: GiftCard = {
    ...card,
    balance: card.type === "gift" ? card.balance - amount! : card.balance,
    treatmentsLeft:
      card.type === "service" ? (card.treatmentsLeft ?? 0) - units! : card.treatmentsLeft,
    transactions: [
      ...card.transactions,
      {
        id: uid("gt"),
        date: now,
        kind: "redeem",
        amount: card.type === "gift" ? amount : undefined,
        units,
        description: input.description || "מימוש בכרטיס",
      },
    ],
  };

  const customer = state.customers.find((c) => c.id === card.customerId);
  let payments = state.payments;
  let payment: Payment | undefined;
  let activity: Activity[] = [
    makeActivity({
      customerId: card.customerId,
      type: "card",
      title: "מימוש בכרטיס",
      description: `${card.title} · ${card.recipientName} · ${input.description}`,
      date: card.expiresAt < now ? `${now}T12:00:00` : undefined,
    }),
    ...state.activity,
  ];

  if (input.orderId && amount && amount > 0) {
    const order = state.orders.find((o) => o.id === input.orderId);
    if (order) {
      payment = {
        id: uid("p"),
        customerId: order.customerId,
        orderId: order.id,
        date: now,
        amount,
        method: "שובר מתנה",
        reference: card.code,
        note: `מימוש ${card.title} · ${card.code}`,
        status: "שולם",
      };
      payments = [payment, ...state.payments];
      activity = [
        makeActivity({
          customerId: order.customerId,
          type: "payment",
          title: "תשלום בשובר מתנה",
          description: `${customer?.firstName ?? ""} ${customer?.lastName ?? ""} · ${formatILS(amount)} עבור הזמנה #${order.number}`,
        }),
        ...activity,
      ];
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      giftCards: state.giftCards.map((g) => (g.id === id ? updatedCard : g)),
      payments,
      activity,
    },
    data: { card: updatedCard, payment, amount, units },
  };
}

export function topUpGiftCard(
  state: AppState,
  id: string,
  amountInput: number,
): Outcome<{ card: GiftCard; amount: number }> {
  const card = state.giftCards.find((g) => g.id === id);
  if (!card) return { ok: false, error: "הכרטיס לא נמצא" };
  if (card.type !== "gift") return { ok: false, error: "ניתן לטעון רק שוברי מתנה" };
  const status = giftCardStatus(card);
  if (status === "בוטל") return { ok: false, error: "לא ניתן לטעון כרטיס מבוטל" };
  if (status === "פג תוקף") return { ok: false, error: "תוקף הכרטיס פג — יש להנפיק כרטיס חדש" };
  const value = Math.max(1, Math.round(amountInput));
  const updated: GiftCard = {
    ...card,
    balance: card.balance + value,
    transactions: [
      ...card.transactions,
      { id: uid("gt"), date: todayISO(), kind: "topup", amount: value, description: "טעינת יתרה" },
    ],
  };
  return {
    ok: true,
    state: {
      ...state,
      giftCards: state.giftCards.map((g) => (g.id === id ? updated : g)),
      activity: [
        makeActivity({
          customerId: card.customerId,
          type: "card",
          title: "טעינה לשובר מתנה",
          description: `${card.recipientName} · ${formatILS(value)} · יתרה חדשה ${formatILS(updated.balance)}`,
        }),
        ...state.activity,
      ],
    },
    data: { card: updated, amount: value },
  };
}

export function cancelGiftCard(state: AppState, id: string): Mutated<GiftCard | null> {
  const card = state.giftCards.find((g) => g.id === id);
  if (!card) return { state, data: null };
  const updated: GiftCard = {
    ...card,
    cancelled: true,
    balance: 0,
    treatmentsLeft: 0,
    transactions: [
      ...card.transactions,
      { id: uid("gt"), date: todayISO(), kind: "cancel", description: "הכרטיס בוטל" },
    ],
  };
  return {
    state: {
      ...state,
      giftCards: state.giftCards.map((g) => (g.id === id ? updated : g)),
      activity: [
        makeActivity({
          customerId: card.customerId,
          type: "card",
          title: "כרטיס בוטל",
          description: `${card.title} · ${card.code}`,
        }),
        ...state.activity,
      ],
    },
    data: updated,
  };
}

/* ------------------------------------------------------------------ */
/* Saved cards (only brand + last 4 digits are ever stored)            */
/* ------------------------------------------------------------------ */

export function createSavedCard(state: AppState, input: SavedCardInput): Mutated<SavedCard> {
  const digits = input.cardNumber.replace(/\D/g, "");
  const card: SavedCard = {
    id: input.id ?? uid("sc"),
    customerId: input.customerId,
    brand: detectBrand(digits),
    last4: digits.slice(-4),
    expiry: input.expiry,
    holderName: input.holderName.trim(),
    isDefault:
      Boolean(input.isDefault) ||
      !state.savedCards.some((c) => c.customerId === input.customerId),
    addedAt: todayISO(),
  };
  const customer = state.customers.find((c) => c.id === input.customerId);
  const next: AppState = {
    ...state,
    savedCards: [
      card,
      ...state.savedCards.map((c) =>
        c.customerId === input.customerId && card.isDefault ? { ...c, isDefault: false } : c,
      ),
    ],
    activity: [
      makeActivity({
        customerId: input.customerId,
        type: "card",
        title: "כרטיס אשראי נשמר",
        description: `${customer?.firstName ?? ""} ${customer?.lastName ?? ""} · ${card.brand} •••• ${card.last4}`,
      }),
      ...state.activity,
    ],
  };
  return { state: next, data: card };
}

export function removeSavedCard(state: AppState, id: string): Mutated<{ id: string } | null> {
  const card = state.savedCards.find((c) => c.id === id);
  if (!card) return { state, data: null };
  const rest = state.savedCards.filter((c) => c.id !== id);
  if (card.isDefault) {
    const nextDefault = rest.find((c) => c.customerId === card.customerId);
    if (nextDefault) {
      const idx = rest.findIndex((c) => c.id === nextDefault.id);
      rest[idx] = { ...rest[idx], isDefault: true };
    }
  }
  return { state: { ...state, savedCards: rest }, data: { id } };
}

export function setDefaultSavedCard(state: AppState, id: string): Mutated<{ id: string } | null> {
  const card = state.savedCards.find((c) => c.id === id);
  if (!card) return { state, data: null };
  return {
    state: {
      ...state,
      savedCards: state.savedCards.map((c) =>
        c.customerId === card.customerId ? { ...c, isDefault: c.id === id } : c,
      ),
    },
    data: { id },
  };
}

export type { ServiceKey };
