import type {
  Appointment,
  AppState,
  Customer,
  GiftCard,
  Payment,
  SavedCard,
  Wig,
  WorkOrder,
} from "../types";
import type {
  AppointmentInput,
  CustomerInput,
  GiftCardInput,
  OrderInput,
  PaymentInput,
  RedeemInput,
  SavedCardInput,
  WigInput,
} from "../domain";

const envBase = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
const devFallback = import.meta.env.DEV ? "http://localhost:4000" : "";

/** Base URL of the MongoDB API (empty string = local demo mode without a server). */
export const API_BASE = (envBase || devFallback).replace(/\/+$/, "");
export const apiConfigured = API_BASE.length > 0;

const TOKEN_KEY = "sheitel-auth-token-v1";

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function storeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // localStorage unavailable — session stays in memory only
  }
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export type UserRole = "owner" | "stylist" | "cashier";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface AuthSalon {
  id: string;
  name: string;
}

export interface AuthPayload {
  token: string;
  user: AuthUser;
  salon: AuthSalon;
}

export interface TeamUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface StatePayload {
  state: AppState;
  rev: number;
}

export interface MutationPayload<T> {
  data: T;
  state: AppState;
  rev: number;
}

export interface RegisterInput {
  name: string;
  salonName: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CreateTeamUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!API_BASE) {
    throw new ApiError(0, "השרת אינו מוגדר בגרסה הזו");
  }
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const token = "token" in options ? options.token : getStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let signal: AbortSignal | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (options.timeoutMs) {
    const controller = new AbortController();
    signal = controller.signal;
    timer = setTimeout(() => controller.abort(), options.timeoutMs);
  }

  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(0, "השרת אינו מגיב כרגע");
    }
    throw new ApiError(0, "אין חיבור לשרת — בדקי את החיבור ונסי שוב");
  } finally {
    if (timer) clearTimeout(timer);
  }

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
        ? payload.error
        : `שגיאת שרת (${res.status})`;
    throw new ApiError(res.status, message);
  }
  return payload as T;
}

/** Send `null` for explicitly undefined patch fields so the server can clear them. */
function serializePatch<T extends object>(patch: T): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    body[key] = value === undefined ? null : value;
  }
  return body;
}

function mutate<T>(method: string, path: string, body?: unknown): Promise<MutationPayload<T>> {
  return request<MutationPayload<T>>(path, { method, body });
}

/* ---------------- health ---------------- */

export async function checkHealth(): Promise<boolean> {
  if (!API_BASE) return false;
  try {
    const res = await request<{ ok: boolean }>("/api/health", { timeoutMs: 4000, token: null });
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

/* ---------------- auth ---------------- */

export function register(input: RegisterInput): Promise<AuthPayload> {
  return request<AuthPayload>("/api/auth/register", { method: "POST", body: input, token: null });
}

export function login(input: LoginInput): Promise<AuthPayload> {
  return request<AuthPayload>("/api/auth/login", { method: "POST", body: input, token: null });
}

export function getMe(): Promise<{ user: AuthUser; salon: AuthSalon }> {
  return request<{ user: AuthUser; salon: AuthSalon }>("/api/auth/me");
}

/* ---------------- team ---------------- */

export function listUsers(): Promise<{ users: TeamUser[] }> {
  return request<{ users: TeamUser[] }>("/api/users");
}

export function createUser(input: CreateTeamUserInput): Promise<{ user: TeamUser }> {
  return request<{ user: TeamUser }>("/api/users", { method: "POST", body: input });
}

export function deleteUser(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/users/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/* ---------------- state ---------------- */

export function getState(): Promise<StatePayload> {
  return request<StatePayload>("/api/state");
}

export function resetState(): Promise<StatePayload> {
  return request<StatePayload>("/api/state/reset", { method: "POST" });
}

/* ---------------- customers ---------------- */

export function createCustomer(input: CustomerInput): Promise<MutationPayload<Customer>> {
  return mutate<Customer>("POST", "/api/customers", input);
}

export function updateCustomer(id: string, patch: Partial<Customer>): Promise<MutationPayload<Customer>> {
  return mutate<Customer>("PATCH", `/api/customers/${encodeURIComponent(id)}`, serializePatch(patch));
}

/* ---------------- wigs ---------------- */

export function createWig(input: WigInput): Promise<MutationPayload<Wig>> {
  return mutate<Wig>("POST", "/api/wigs", input);
}

export function updateWig(id: string, patch: Partial<Wig>): Promise<MutationPayload<Wig>> {
  return mutate<Wig>("PATCH", `/api/wigs/${encodeURIComponent(id)}`, serializePatch(patch));
}

/* ---------------- orders ---------------- */

export function createOrder(input: OrderInput): Promise<MutationPayload<WorkOrder>> {
  return mutate<WorkOrder>("POST", "/api/orders", input);
}

export function updateOrder(id: string, patch: Partial<WorkOrder>): Promise<MutationPayload<WorkOrder>> {
  return mutate<WorkOrder>("PATCH", `/api/orders/${encodeURIComponent(id)}`, serializePatch(patch));
}

/* ---------------- payments ---------------- */

export function createPayment(input: PaymentInput): Promise<MutationPayload<Payment>> {
  return mutate<Payment>("POST", "/api/payments", input);
}

/* ---------------- appointments ---------------- */

export function createAppointment(input: AppointmentInput): Promise<MutationPayload<Appointment>> {
  return mutate<Appointment>("POST", "/api/appointments", input);
}

export function updateAppointment(
  id: string,
  patch: Partial<Appointment>,
): Promise<MutationPayload<Appointment>> {
  return mutate<Appointment>(
    "PATCH",
    `/api/appointments/${encodeURIComponent(id)}`,
    serializePatch(patch),
  );
}

/* ---------------- gift cards ---------------- */

export interface RedeemResultData {
  card: GiftCard;
  payment?: Payment;
  amount?: number;
  units?: number;
}

export interface TopUpResultData {
  card: GiftCard;
  amount: number;
}

export function createGiftCard(input: GiftCardInput): Promise<MutationPayload<GiftCard>> {
  return mutate<GiftCard>("POST", "/api/gift-cards", input);
}

export function updateGiftCard(id: string, patch: Partial<GiftCard>): Promise<MutationPayload<GiftCard>> {
  return mutate<GiftCard>("PATCH", `/api/gift-cards/${encodeURIComponent(id)}`, serializePatch(patch));
}

export function redeemGiftCard(id: string, input: RedeemInput): Promise<MutationPayload<RedeemResultData>> {
  return mutate<RedeemResultData>("POST", `/api/gift-cards/${encodeURIComponent(id)}/redeem`, input);
}

export function topUpGiftCard(id: string, amount: number): Promise<MutationPayload<TopUpResultData>> {
  return mutate<TopUpResultData>("POST", `/api/gift-cards/${encodeURIComponent(id)}/topup`, { amount });
}

export function cancelGiftCard(id: string): Promise<MutationPayload<GiftCard>> {
  return mutate<GiftCard>("POST", `/api/gift-cards/${encodeURIComponent(id)}/cancel`);
}

/* ---------------- saved cards ---------------- */

export function createSavedCard(input: SavedCardInput): Promise<MutationPayload<SavedCard>> {
  return mutate<SavedCard>("POST", "/api/saved-cards", input);
}

export function removeSavedCard(id: string): Promise<MutationPayload<{ id: string }>> {
  return mutate<{ id: string }>("DELETE", `/api/saved-cards/${encodeURIComponent(id)}`);
}

export function setDefaultSavedCard(id: string): Promise<MutationPayload<{ id: string }>> {
  return mutate<{ id: string }>("POST", `/api/saved-cards/${encodeURIComponent(id)}/default`);
}
