import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  AppState,
  Appointment,
  Customer,
  GiftCard,
  ModalState,
  Payment,
  SavedCard,
  Wig,
  WorkOrder,
} from "../types";
import * as domain from "../domain";
import {
  EMPTY_STATE,
  type AppointmentInput,
  type CustomerInput,
  type GiftCardInput,
  type OrderInput,
  type PaymentInput,
  type RedeemInput,
  type SavedCardInput,
  type WigInput,
} from "../domain";
import { createSeedState, loadState, saveState } from "../data/seed";
import { BRAND } from "../lib/constants";
import {
  addDays,
  formatILS,
  todayISO,
  uid,
} from "../lib/format";
import { orderBalance, orderPaid } from "../lib/selectors";
import * as api from "../lib/api";
import {
  ApiError,
  apiConfigured,
  getStoredToken,
  storeToken,
  type AuthPayload,
  type UserRole,
} from "../lib/api";

export type ToastTone = "success" | "info" | "error";
export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export type AuthMode = "api" | "demo";
export type AppPhase = "boot" | "auth" | "ready";

export interface AuthSession {
  mode: AuthMode;
  user: {
    id?: string;
    name: string;
    email?: string;
    role?: UserRole;
  };
  salonName: string;
}

export type {
  AppointmentInput,
  CustomerInput,
  GiftCardInput,
  OrderInput,
  PaymentInput,
  RedeemInput,
  SavedCardInput,
  WigInput,
};

interface AppContextValue {
  state: AppState;
  phase: AppPhase;
  auth: AuthSession | null;
  authNotice: string | null;
  dismissAuthNotice: () => void;
  apiConfigured: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: api.RegisterInput) => Promise<void>;
  enterDemo: () => void;
  logout: () => void;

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
  addAppointment: (input: AppointmentInput) => Appointment;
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

const DEMO_SESSION_KEY = "sheitel-demo-session-v1";

function hasDemoSession(): boolean {
  if (apiConfigured) return false;
  try {
    return sessionStorage.getItem(DEMO_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function setDemoSession(on: boolean): void {
  try {
    if (on) sessionStorage.setItem(DEMO_SESSION_KEY, "1");
    else sessionStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // sessionStorage unavailable — demo session lasts for this page only
  }
}

function demoAuthSession(): AuthSession {
  return {
    mode: "demo",
    user: { name: BRAND.owner, role: "owner" },
    salonName: BRAND.salon,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const demoAtBoot = hasDemoSession();
  const [state, setState] = useState<AppState>(() => (demoAtBoot ? loadState() : EMPTY_STATE));
  const stateRef = useRef(state);
  stateRef.current = state;

  const [auth, setAuth] = useState<AuthSession | null>(() => (demoAtBoot ? demoAuthSession() : null));
  const authRef = useRef<AuthSession | null>(auth);
  authRef.current = auth;

  const [phase, setPhase] = useState<AppPhase>(demoAtBoot ? "ready" : apiConfigured ? "boot" : "auth");
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [modal, setModal] = useState<ModalState>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  /* server sync bookkeeping */
  const pendingRef = useRef(0);
  const seqRef = useRef(0);
  const appliedRevRef = useRef(0);
  const batchBestRef = useRef<{ rev: number; state: AppState } | null>(null);
  const batchFailedRef = useRef(false);

  function pushState(next: AppState) {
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

  function resetSyncRefs() {
    pendingRef.current = 0;
    appliedRevRef.current = 0;
    batchBestRef.current = null;
    batchFailedRef.current = false;
  }

  function handleUnauthorized() {
    if (authRef.current === null) return;
    storeToken(null);
    authRef.current = null;
    setAuth(null);
    pushState(EMPTY_STATE);
    setModal(null);
    resetSyncRefs();
    setAuthNotice("פג תוקף ההתחברות — יש להתחבר מחדש");
    setPhase("auth");
  }

  async function completeApiAuth(payload: AuthPayload) {
    storeToken(payload.token);
    try {
      const snapshot = await api.getState();
      resetSyncRefs();
      appliedRevRef.current = snapshot.rev;
      pushState(snapshot.state);
      const session: AuthSession = {
        mode: "api",
        user: payload.user,
        salonName: payload.salon.name,
      };
      authRef.current = session;
      setAuth(session);
      setAuthNotice(null);
      setModal(null);
      setPhase("ready");
    } catch (err) {
      storeToken(null);
      throw err;
    }
  }

  async function login(email: string, password: string): Promise<void> {
    const payload = await api.login({ email, password });
    await completeApiAuth(payload);
  }

  async function register(input: api.RegisterInput): Promise<void> {
    const payload = await api.register(input);
    await completeApiAuth(payload);
  }

  function enterDemo(): void {
    const demoState = loadState();
    resetSyncRefs();
    pushState(demoState);
    const session = demoAuthSession();
    setDemoSession(true);
    authRef.current = session;
    setAuth(session);
    setAuthNotice(null);
    setModal(null);
    setPhase("ready");
  }

  function logout(): void {
    storeToken(null);
    setDemoSession(false);
    authRef.current = null;
    setAuth(null);
    pushState(EMPTY_STATE);
    setModal(null);
    resetSyncRefs();
    setAuthNotice(null);
    setPhase("auth");
  }

  /* Restore an existing API session on page load. */
  useEffect(() => {
    if (!apiConfigured) return;
    let cancelled = false;
    (async () => {
      if (!getStoredToken()) {
        if (!cancelled) setPhase("auth");
        return;
      }
      try {
        const me = await api.getMe();
        const snapshot = await api.getState();
        if (cancelled) return;
        resetSyncRefs();
        appliedRevRef.current = snapshot.rev;
        pushState(snapshot.state);
        const session: AuthSession = { mode: "api", user: me.user, salonName: me.salon.name };
        authRef.current = session;
        setAuth(session);
        setPhase("ready");
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
          storeToken(null);
        } else {
          setAuthNotice("לא הצלחנו להתחבר לשרת — נסי שוב או היכנסי למצב דמו.");
        }
        setPhase("auth");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Demo mode keeps saving to localStorage, exactly like the original offline demo. */
  useEffect(() => {
    if (auth?.mode === "demo" && phase === "ready") {
      saveState(state);
    }
  }, [state, auth, phase]);

  async function drainSync() {
    if (authRef.current?.mode !== "api") return;
    const failed = batchFailedRef.current;
    batchFailedRef.current = false;
    const best = batchBestRef.current;
    batchBestRef.current = null;

    if (failed || !best) {
      const seqAtStart = seqRef.current;
      try {
        const snapshot = await api.getState();
        if (seqRef.current !== seqAtStart) return; // newer mutations are in flight; their drain applies a fresher snapshot
        appliedRevRef.current = snapshot.rev;
        pushState(snapshot.state);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) handleUnauthorized();
      }
      return;
    }
    if (best.rev > appliedRevRef.current) {
      appliedRevRef.current = best.rev;
      pushState(best.state);
    }
  }

  function syncApi<T>(call: () => Promise<api.MutationPayload<T>>): void {
    if (authRef.current?.mode !== "api") return;
    pendingRef.current += 1;
    seqRef.current += 1;
    call()
      .then((res) => {
        const best = batchBestRef.current;
        if (!best || res.rev > best.rev) batchBestRef.current = { rev: res.rev, state: res.state };
      })
      .catch((err: unknown) => {
        batchFailedRef.current = true;
        if (err instanceof ApiError) {
          if (err.status === 401) {
            handleUnauthorized();
            return;
          }
          toast(err.message || "הפעולה נכשלה", "error");
        } else {
          toast("שגיאת חיבור לשרת — הנתונים יסונכרנו מחדש", "error");
        }
      })
      .finally(() => {
        pendingRef.current -= 1;
        if (pendingRef.current === 0) void drainSync();
      });
  }

  const value: AppContextValue = {
    state,
    phase,
    auth,
    authNotice,
    dismissAuthNotice: () => setAuthNotice(null),
    apiConfigured,
    login,
    register,
    enterDemo,
    logout,

    modal,
    openModal,
    closeModal,
    toasts,
    toast,
    dismissToast,

    resetDemo() {
      if (authRef.current?.mode !== "api") {
        pushState(createSeedState());
        toast("נתוני הדמו אופסו בהצלחה", "info");
        return;
      }
      pendingRef.current += 1;
      seqRef.current += 1;
      api
        .resetState()
        .then((res) => {
          const best = batchBestRef.current;
          if (!best || res.rev > best.rev) batchBestRef.current = { rev: res.rev, state: res.state };
          toast("נתוני הדמו אופסו בהצלחה", "info");
        })
        .catch((err: unknown) => {
          batchFailedRef.current = true;
          if (err instanceof ApiError) {
            if (err.status === 401) {
              handleUnauthorized();
              return;
            }
            toast(err.message || "האיפוס נכשל", "error");
          } else {
            toast("שגיאת חיבור לשרת", "error");
          }
        })
        .finally(() => {
          pendingRef.current -= 1;
          if (pendingRef.current === 0) void drainSync();
        });
    },

    addCustomer(input) {
      const res = domain.createCustomer(stateRef.current, input);
      pushState(res.state);
      syncApi(() => api.createCustomer({ ...input, id: res.data.id }));
      toast(`כרטיס הלקוחה של ${res.data.firstName} ${res.data.lastName} נוצר בהצלחה`);
      return res.data;
    },

    updateCustomer(id, patch) {
      const s = stateRef.current;
      const prev = s.customers.find((c) => c.id === id);
      const res = domain.patchCustomer(s, id, patch);
      pushState(res.state);
      syncApi(() => api.updateCustomer(id, patch));
      if (prev && patch.status && patch.status !== prev.status) {
        toast(`סטטוס הלקוחה עודכן ל״${patch.status}״`, "info");
      } else {
        toast("כרטיס הלקוחה עודכן");
      }
    },

    addWig(input) {
      const res = domain.createWig(stateRef.current, input);
      pushState(res.state);
      syncApi(() => api.createWig({ ...input, id: res.data.id, code: res.data.code }));
      toast(`הפאה ${res.data.code} נוספה בהצלחה`);
      return res.data;
    },

    updateWig(id, patch) {
      const s = stateRef.current;
      const res = domain.patchWig(s, id, patch);
      pushState(res.state);
      syncApi(() => api.updateWig(id, patch));
      toast("פרטי הפאה עודכנו");
    },

    addOrder(input) {
      const res = domain.createOrder(stateRef.current, input);
      pushState(res.state);
      syncApi(() => api.createOrder({ ...input, id: res.data.id }));
      toast(`הזמנה #${res.data.number} נפתחה בהצלחה`);
      return res.data;
    },

    updateOrder(id, patch) {
      const s = stateRef.current;
      const res = domain.patchOrder(s, id, patch);
      if (!res.data) return;
      pushState(res.state);
      syncApi(() => api.updateOrder(id, patch));
      if (!res.data.statusChanged) toast("ההזמנה עודכנה");
    },

    addPayment(input) {
      const res = domain.createPayment(stateRef.current, input);
      pushState(res.state);
      syncApi(() => api.createPayment({ ...input, id: res.data.id }));
      toast(`תשלום של ${formatILS(res.data.amount)} נרשם בהצלחה`);
      return res.data;
    },

    addAppointment(input) {
      const res = domain.createAppointment(stateRef.current, input);
      pushState(res.state);
      syncApi(() => api.createAppointment({ ...input, id: res.data.id }));
      toast("התור נקבע ביומן בהצלחה");
      return res.data;
    },

    updateAppointment(id, patch) {
      const s = stateRef.current;
      const res = domain.patchAppointment(s, id, patch);
      if (!res.data) return;
      pushState(res.state);
      syncApi(() => api.updateAppointment(id, patch));
      if (!res.data.statusChanged) toast("התור עודכן");
    },

    addGiftCard(input) {
      const res = domain.createGiftCard(stateRef.current, input);
      pushState(res.state);
      syncApi(() =>
        api.createGiftCard({ ...input, id: res.data.id, code: res.data.code }),
      );
      const isGift = res.data.type === "gift";
      toast(`${isGift ? "השובר" : "הכרטיסייה"} הונפקו בהצלחה · ${res.data.code}`);
      return res.data;
    },

    updateGiftCard(id, patch) {
      const s = stateRef.current;
      const res = domain.patchGiftCard(s, id, patch);
      if (!res.data) return;
      pushState(res.state);
      syncApi(() => api.updateGiftCard(id, patch));
      toast("הכרטיס עודכן");
    },

    redeemGiftCard(id, input) {
      const res = domain.redeemGiftCard(stateRef.current, id, input);
      if (!res.ok) return { ok: false, error: res.error };
      pushState(res.state);
      syncApi(() => api.redeemGiftCard(id, input));
      const card = res.data.card;
      if (card.type === "gift") {
        toast(
          `מימוש של ${formatILS(res.data.amount!)} בוצע · יתרה חדשה ${formatILS(card.balance)}`,
        );
      } else {
        toast(`מימוש של ${res.data.units} טיפולים בוצע · נותרו ${card.treatmentsLeft}`);
      }
      return { ok: true };
    },

    topUpGiftCard(id, amount) {
      const res = domain.topUpGiftCard(stateRef.current, id, amount);
      if (!res.ok) return { ok: false, error: res.error };
      pushState(res.state);
      syncApi(() => api.topUpGiftCard(id, amount));
      toast(
        `טעינה של ${formatILS(res.data.amount)} בוצעה · יתרה חדשה ${formatILS(res.data.card.balance)}`,
      );
      return { ok: true };
    },

    cancelGiftCard(id) {
      const res = domain.cancelGiftCard(stateRef.current, id);
      if (!res.data) return;
      pushState(res.state);
      syncApi(() => api.cancelGiftCard(id));
      toast("הכרטיס בוטל", "info");
    },

    addSavedCard(input) {
      const res = domain.createSavedCard(stateRef.current, input);
      pushState(res.state);
      syncApi(() => api.createSavedCard({ ...input, id: res.data.id }));
      toast(`הכרטיס ${res.data.brand} •••• ${res.data.last4} נשמר בהצלחה`);
      return res.data;
    },

    removeSavedCard(id) {
      const res = domain.removeSavedCard(stateRef.current, id);
      if (!res.data) return;
      pushState(res.state);
      syncApi(() => api.removeSavedCard(id));
      toast("כרטיס האשראי הוסר", "info");
    },

    setDefaultSavedCard(id) {
      const res = domain.setDefaultSavedCard(stateRef.current, id);
      if (!res.data) return;
      pushState(res.state);
      syncApi(() => api.setDefaultSavedCard(id));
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
