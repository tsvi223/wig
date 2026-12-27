import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  Activity,
  Appointment,
  AppState,
  Customer,
  GiftCard,
  GiftCardDesign,
  GiftCardType,
  ModalState,
  Payment,
  SavedCard,
  ServiceKey,
  Wig,
  WorkOrder,
} from "../types";
import { createSeedState, loadState, saveState } from "../data/seed";
import {
  addDays,
  addMonths,
  detectBrand,
  formatILS,
  generateGiftCode,
  giftCardStatus,
  nowISO,
  todayISO,
  uid,
} from "../lib/format";
import { orderBalance, orderPaid } from "../lib/selectors";

export type ToastTone = "success" | "info" | "error";
export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export type CustomerInput = Omit<Customer, "id" | "joinedAt" | "avatarTone"> & {
  joinedAt?: string;
  avatarTone?: number;
};

export type WigInput = Omit<Wig, "id" | "code" | "receivedAt"> & {
  code?: string;
  receivedAt?: string;
};

export type OrderInput = Omit<WorkOrder, "id" | "number" | "createdAt" | "deliveredAt"> & {
  createdAt?: string;
};

export type PaymentInput = Omit<Payment, "id" | "status"> & {
  status?: Payment["status"];
};

export interface GiftCardInput {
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
  customerId: string;
  cardNumber: string;
  expiry: string;
  holderName: string;
  isDefault?: boolean;
}

interface AppContextValue {
  state: AppState;
  modal: ModalState;
  openModal: (modal: NonNullable<ModalState>) => void;
  closeModal: () => void;
  toasts: ToastItem[];
  toast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  resetDemo: () => void;

  addCustomer: (input: CustomerInput) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  addWig: (input: WigInput) => Wig;
  updateWig: (id: string, patch: Partial<Wig>) => void;
  addOrder: (input: OrderInput) => WorkOrder;
  updateOrder: (id: string, patch: Partial<WorkOrder>) => void;
  addPayment: (input: PaymentInput) => Payment;
  addAppointment: (input: Omit<Appointment, "id">) => Appointment;
  updateAppointment: (id: string, patch: Partial<Appointment>) => void;
  addGiftCard: (input: GiftCardInput) => GiftCard;
  updateGiftCard: (id: string, patch: Partial<GiftCard>) => void;
  redeemGiftCard: (id: string, input: RedeemInput) => { ok: boolean; error?: string };
  topUpGiftCard: (id: string, amount: number) => { ok: boolean; error?: string };
  cancelGiftCard: (id: string) => void;
  addSavedCard: (input: SavedCardInput) => SavedCard;
  removeSavedCard: (id: string) => void;
  setDefaultSavedCard: (id: string) => void;
  markNotificationRead: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeActivity(entry: Omit<Activity, "id" | "date"> & { date?: string }): Activity {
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

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const stateRef = useRef(state);
  stateRef.current = state;

  const [modal, setModal] = useState<ModalState>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  function commit(next: AppState) {
    stateRef.current = next;
    setState(next);
  }

  function toast(message: string, tone: ToastTone = "success") {
    const id = uid("toast");
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }

  function dismissToast(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function openModal(next: NonNullable<ModalState>) {
    setModal(next);
  }

  function closeModal() {
    setModal(null);
  }

  const value: AppContextValue = {
    state,
    modal,
    openModal,
    closeModal,
    toasts,
    toast,
    dismissToast,
    resetDemo() {
      commit(createSeedState());
      toast("נתוני הדמו אופסו בהצלחה", "info");
    },

    addCustomer(input) {
      const s = stateRef.current;
      const customer: Customer = {
        ...input,
        id: uid("c"),
        joinedAt: input.joinedAt ?? todayISO(),
        avatarTone: input.avatarTone ?? s.customers.length % 6,
      };
      const next: AppState = {
        ...s,
        customers: [customer, ...s.customers],
        activity: [
          makeActivity({
            customerId: customer.id,
            type: "customer",
            title: "כרטיס לקוחה חדש",
            description: `נפתח כרטיס ל${customer.firstName} ${customer.lastName}`,
          }),
          ...s.activity,
        ],
      };
      commit(next);
      toast(`כרטיס הלקוחה של ${customer.firstName} ${customer.lastName} נוצר בהצלחה`);
      return customer;
    },

    updateCustomer(id, patch) {
      const s = stateRef.current;
      const prev = s.customers.find((c) => c.id === id);
      const next = {
        ...s,
        customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      };
      commit(next);
      if (prev && patch.status && patch.status !== prev.status) {
        toast(`סטטוס הלקוחה עודכן ל״${patch.status}״`, "info");
      } else {
        toast("כרטיס הלקוחה עודכן");
      }
    },

    addWig(input) {
      const s = stateRef.current;
      const maxCode = s.wigs.reduce((max, w) => {
        const n = Number(w.code.replace(/\D/g, ""));
        return Number.isFinite(n) ? Math.max(max, n) : max;
      }, 1053);
      const wig: Wig = {
        ...input,
        id: uid("w"),
        code: input.code?.trim() || `SH-${maxCode + 1}`,
        receivedAt: input.receivedAt ?? todayISO(),
      };
      const customer = s.customers.find((c) => c.id === wig.customerId);
      const next = {
        ...s,
        wigs: [wig, ...s.wigs],
        activity: [
          makeActivity({
            customerId: wig.customerId,
            type: "wig",
            title: customer ? "פאה נוספה לכרטיס הלקוחה" : "פאה חדשה במלאי",
            description: `${wig.model} · ${wig.code}${customer ? ` · ${customer.firstName} ${customer.lastName}` : ""}`,
          }),
          ...s.activity,
        ],
      };
      commit(next);
      toast(`הפאה ${wig.code} נוספה בהצלחה`);
      return wig;
    },

    updateWig(id, patch) {
      const s = stateRef.current;
      commit({ ...s, wigs: s.wigs.map((w) => (w.id === id ? { ...w, ...patch } : w)) });
      toast("פרטי הפאה עודכנו");
    },

    addOrder(input) {
      const s = stateRef.current;
      const maxNumber = s.orders.reduce((max, o) => {
        const n = Number(o.number);
        return Number.isFinite(n) ? Math.max(max, n) : max;
      }, 1073);
      const order: WorkOrder = {
        ...input,
        id: uid("o"),
        number: String(maxNumber + 1),
        createdAt: input.createdAt ?? todayISO(),
        deliveredAt: input.status === "נמסרה" ? todayISO() : undefined,
      };
      let wigs = s.wigs;
      if (order.wigId) {
        wigs = s.wigs.map((w) => {
          if (w.id !== order.wigId) return w;
          if (order.status === "נמסרה") return { ...w, customerId: order.customerId, status: "אצל הלקוחה" as const };
          if (order.service === "newWig") return { ...w, customerId: order.customerId, status: w.status === "במלאי" ? ("שמורה" as const) : w.status };
          return { ...w, customerId: order.customerId, status: "בטיפול" as const };
        });
      }
      const customer = s.customers.find((c) => c.id === order.customerId);
      const next: AppState = {
        ...s,
        orders: [order, ...s.orders],
        wigs,
        activity: [
          makeActivity({
            customerId: order.customerId,
            type: "order",
            title: "הזמנה חדשה נפתחה",
            description: `${customer?.firstName ?? ""} ${customer?.lastName ?? ""} · ${order.title}`.trim(),
          }),
          ...s.activity,
        ],
      };
      commit(next);
      toast(`הזמנה #${order.number} נפתחה בהצלחה`);
      return order;
    },

    updateOrder(id, patch) {
      const s = stateRef.current;
      const prev = s.orders.find((o) => o.id === id);
      if (!prev) return;
      const updated: WorkOrder = {
        ...prev,
        ...patch,
        deliveredAt:
          patch.status === "נמסרה"
            ? prev.deliveredAt ?? todayISO()
            : patch.deliveredAt ?? prev.deliveredAt,
      };
      let wigs = s.wigs;
      if (patch.status && patch.status !== prev.status) {
        if (updated.wigId) {
          wigs = s.wigs.map((w) => {
            if (w.id !== updated.wigId) return w;
            if (updated.status === "נמסרה") return { ...w, status: "אצל הלקוחה" as const, customerId: updated.customerId };
            if (updated.status === "בוטלה") {
              return w.status === "שמורה" || w.status === "בטיפול" ? { ...w, status: "במלאי" as const, customerId: undefined } : w;
            }
            if (updated.status === "בטיפול" || updated.status === "ממתינה לחלקים" || updated.status === "התקבלה") {
              return { ...w, status: "בטיפול" as const, customerId: updated.customerId };
            }
            return w;
          });
        }
      }
      const statusChanged = patch.status && patch.status !== prev.status;
      const next: AppState = {
        ...s,
        wigs,
        orders: s.orders.map((o) => (o.id === id ? updated : o)),
        activity: statusChanged
          ? [
              makeActivity({
                customerId: updated.customerId,
                type: "order",
                title: updated.status === "נמסרה" ? "הזמנה נמסרה ללקוחה" : "סטטוס הזמנה עודכן",
                description: `#${updated.number} · ${updated.title} → ${updated.status}`,
              }),
              ...s.activity,
            ]
          : s.activity,
      };
      commit(next);
      if (!statusChanged) toast("ההזמנה עודכנה");
    },

    addPayment(input) {
      const s = stateRef.current;
      let cardId = input.cardId;
      let cardLast4 = input.cardLast4;
      if (cardId) {
        const card = s.savedCards.find((c) => c.id === cardId);
        if (card) cardLast4 = card.last4;
      }
      const payment: Payment = {
        ...input,
        cardId,
        cardLast4,
        id: uid("p"),
        status: input.status ?? "שולם",
      };
      const customer = s.customers.find((c) => c.id === payment.customerId);
      const next: AppState = {
        ...s,
        payments: [payment, ...s.payments],
        activity: [
          makeActivity({
            customerId: payment.customerId,
            type: "payment",
            title: payment.status === "ממתין" ? "תשלום ממתין" : "התקבל תשלום",
            description: `${customer?.firstName ?? ""} ${customer?.lastName ?? ""} שילמה ${formatILS(payment.amount)} ${payLabel(payment.method)}${payment.installments && payment.installments > 1 ? ` · ${payment.installments} תשלומים` : ""}`.trim(),
            date: payment.date < todayISO() ? `${payment.date}T12:00:00` : undefined,
          }),
          ...s.activity,
        ],
      };
      commit(next);
      toast(`תשלום של ${formatILS(payment.amount)} נרשם בהצלחה`);
      return payment;
    },

    addAppointment(input) {
      const s = stateRef.current;
      const appointment: Appointment = { ...input, id: uid("a") };
      const customer = s.customers.find((c) => c.id === appointment.customerId);
      const next: AppState = {
        ...s,
        appointments: [...s.appointments, appointment],
        activity: [
          makeActivity({
            customerId: appointment.customerId,
            type: "appointment",
            title: "נקבע תור חדש",
            description: `${customer?.firstName ?? ""} ${customer?.lastName ?? ""} · ${appointment.date} בשעה ${appointment.time}`,
          }),
          ...s.activity,
        ],
      };
      commit(next);
      toast("התור נקבע ביומן בהצלחה");
      return appointment;
    },

    updateAppointment(id, patch) {
      const s = stateRef.current;
      const prev = s.appointments.find((a) => a.id === id);
      if (!prev) return;
      const updated = { ...prev, ...patch };
      const next: AppState = {
        ...s,
        appointments: s.appointments.map((a) => (a.id === id ? updated : a)),
        activity:
          patch.status && patch.status !== prev.status
            ? [
                makeActivity({
                  customerId: updated.customerId,
                  type: "appointment",
                  title: patch.status === "בוטל" ? "תור בוטל" : patch.status === "הגיעה" ? "לקוחה הגיעה לתור" : "סטטוס תור עודכן",
                  description: `${updated.date} בשעה ${updated.time}`,
                }),
                ...s.activity,
              ]
            : s.activity,
      };
      commit(next);
      if (!patch.status) toast("התור עודכן");
    },

    addGiftCard(input) {
      const s = stateRef.current;
      const now = todayISO();
      const isGift = input.type === "gift";
      const value = isGift ? Math.max(0, Math.round(input.initialValue ?? 0)) : 0;
      const totalUnits = !isGift ? Math.max(1, Math.round(input.treatmentsTotal ?? 1)) : undefined;
      const title =
        input.title?.trim() ||
        (isGift ? "שובר מתנה" : `כרטיסיית ${input.serviceName || "טיפולים"}`);
      const card: GiftCard = {
        id: uid("g"),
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
        ...s,
        giftCards: [card, ...s.giftCards],
        activity: [
          makeActivity({
            customerId: card.customerId,
            type: "card",
            title: isGift ? "שובר מתנה הונפק" : "כרטיסיית טיפולים הונפקה",
            description: `${card.title} · ${card.recipientName} · ${card.code}`,
          }),
          ...s.activity,
        ],
      };
      commit(next);
      toast(`${isGift ? "השובר" : "הכרטיסייה"} הונפקו בהצלחה · ${card.code}`);
      return card;
    },

    updateGiftCard(id, patch) {
      const s = stateRef.current;
      commit({ ...s, giftCards: s.giftCards.map((g) => (g.id === id ? { ...g, ...patch } : g)) });
      toast("הכרטיס עודכן");
    },

    redeemGiftCard(id, input) {
      const s = stateRef.current;
      const card = s.giftCards.find((g) => g.id === id);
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
        if (amount > card.balance) return { ok: false, error: `היתרה בכרטיס היא ${formatILS(card.balance)} בלבד` };
      } else {
        units = Math.max(1, Math.round(input.units ?? 1));
        if (units > (card.treatmentsLeft ?? 0)) return { ok: false, error: `נותרו ${card.treatmentsLeft} טיפולים בכרטיס` };
        amount = units * (card.unitPrice ?? 0);
      }

      const updatedCard: GiftCard = {
        ...card,
        balance: card.type === "gift" ? card.balance - amount! : card.balance,
        treatmentsLeft: card.type === "service" ? (card.treatmentsLeft ?? 0) - units! : card.treatmentsLeft,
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

      const customer = s.customers.find((c) => c.id === card.customerId);
      let payments = s.payments;
      let activity: Activity[] = [
        makeActivity({
          customerId: card.customerId,
          type: "card",
          title: "מימוש בכרטיס",
          description: `${card.title} · ${card.recipientName} · ${input.description}`,
          date: card.expiresAt < now ? `${now}T12:00:00` : undefined,
        }),
        ...s.activity,
      ];

      if (input.orderId && amount && amount > 0) {
        const order = s.orders.find((o) => o.id === input.orderId);
        if (order) {
          const payment: Payment = {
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
          payments = [payment, ...s.payments];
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

      commit({
        ...s,
        giftCards: s.giftCards.map((g) => (g.id === id ? updatedCard : g)),
        payments,
        activity,
      });
      toast(
        card.type === "gift"
          ? `מימוש של ${formatILS(amount!)} בוצע · יתרה חדשה ${formatILS(updatedCard.balance)}`
          : `מימוש של ${units} טיפולים בוצע · נותרו ${updatedCard.treatmentsLeft}`,
      );
      return { ok: true };
    },

    topUpGiftCard(id, amount) {
      const s = stateRef.current;
      const card = s.giftCards.find((g) => g.id === id);
      if (!card) return { ok: false, error: "הכרטיס לא נמצא" };
      if (card.type !== "gift") return { ok: false, error: "ניתן לטעון רק שוברי מתנה" };
      const status = giftCardStatus(card);
      if (status === "בוטל") return { ok: false, error: "לא ניתן לטעון כרטיס מבוטל" };
      if (status === "פג תוקף") return { ok: false, error: "תוקף הכרטיס פג — יש להנפיק כרטיס חדש" };
      const value = Math.max(1, Math.round(amount));
      const updated: GiftCard = {
        ...card,
        balance: card.balance + value,
        transactions: [
          ...card.transactions,
          { id: uid("gt"), date: todayISO(), kind: "topup", amount: value, description: "טעינת יתרה" },
        ],
      };
      commit({
        ...s,
        giftCards: s.giftCards.map((g) => (g.id === id ? updated : g)),
        activity: [
          makeActivity({
            customerId: card.customerId,
            type: "card",
            title: "טעינה לשובר מתנה",
            description: `${card.recipientName} · ${formatILS(value)} · יתרה חדשה ${formatILS(updated.balance)}`,
          }),
          ...s.activity,
        ],
      });
      toast(`טעינה של ${formatILS(value)} בוצעה · יתרה חדשה ${formatILS(updated.balance)}`);
      return { ok: true };
    },

    cancelGiftCard(id) {
      const s = stateRef.current;
      const card = s.giftCards.find((g) => g.id === id);
      if (!card) return;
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
      commit({
        ...s,
        giftCards: s.giftCards.map((g) => (g.id === id ? updated : g)),
        activity: [
          makeActivity({
            customerId: card.customerId,
            type: "card",
            title: "כרטיס בוטל",
            description: `${card.title} · ${card.code}`,
          }),
          ...s.activity,
        ],
      });
      toast("הכרטיס בוטל", "info");
    },

    addSavedCard(input) {
      const s = stateRef.current;
      const digits = input.cardNumber.replace(/\D/g, "");
      const card: SavedCard = {
        id: uid("sc"),
        customerId: input.customerId,
        brand: detectBrand(digits),
        last4: digits.slice(-4),
        expiry: input.expiry,
        holderName: input.holderName.trim(),
        isDefault: Boolean(input.isDefault) || !s.savedCards.some((c) => c.customerId === input.customerId),
        addedAt: todayISO(),
      };
      const customer = s.customers.find((c) => c.id === input.customerId);
      commit({
        ...s,
        savedCards: [
          card,
          ...s.savedCards.map((c) =>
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
          ...s.activity,
        ],
      });
      toast(`הכרטיס ${card.brand} •••• ${card.last4} נשמר בהצלחה`);
      return card;
    },

    removeSavedCard(id) {
      const s = stateRef.current;
      const card = s.savedCards.find((c) => c.id === id);
      if (!card) return;
      const rest = s.savedCards.filter((c) => c.id !== id);
      if (card.isDefault) {
        const nextDefault = rest.find((c) => c.customerId === card.customerId);
        if (nextDefault) {
          const idx = rest.findIndex((c) => c.id === nextDefault.id);
          rest[idx] = { ...rest[idx], isDefault: true };
        }
      }
      commit({ ...s, savedCards: rest });
      toast("כרטיס האשראי הוסר", "info");
    },

    setDefaultSavedCard(id) {
      const s = stateRef.current;
      const card = s.savedCards.find((c) => c.id === id);
      if (!card) return;
      commit({
        ...s,
        savedCards: s.savedCards.map((c) =>
          c.customerId === card.customerId ? { ...c, isDefault: c.id === id } : c,
        ),
      });
      toast("כרטיס ברירת המחדל עודכן");
    },

    markNotificationRead() {
      // מקום להרחבה עתידית
    },
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

// Helper לשימוש במודאלים
export function remainingForOrder(state: AppState, order: WorkOrder): number {
  return Math.max(0, order.price - orderPaid(state, order.id)) || orderBalance(state, order);
}

export function quickDate(days = 0): string {
  return addDays(todayISO(), days);
}

export type { ServiceKey };
