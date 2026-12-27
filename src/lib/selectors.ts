import type { AppState, Customer, Payment, WorkOrder } from "../types";
import { monthKey } from "./format";

export function getCustomer(state: AppState, id?: string): Customer | undefined {
  return state.customers.find((c) => c.id === id);
}

export function customerOrders(state: AppState, customerId: string): WorkOrder[] {
  return state.orders
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function customerPayments(state: AppState, customerId: string): Payment[] {
  return state.payments
    .filter((p) => p.customerId === customerId && p.status !== "בוטל")
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function orderPaid(state: AppState, orderId: string): number {
  return state.payments
    .filter((p) => p.orderId === orderId && p.status === "שולם")
    .reduce((sum, p) => sum + p.amount, 0);
}

export function orderBalance(state: AppState, order: WorkOrder): number {
  if (order.status === "בוטלה") return 0;
  return Math.max(0, order.price - orderPaid(state, order.id));
}

export function customerTotal(state: AppState, customerId: string): number {
  return state.orders
    .filter((o) => o.customerId === customerId && o.status !== "בוטלה")
    .reduce((sum, o) => sum + o.price, 0);
}

export function customerPaid(state: AppState, customerId: string): number {
  return state.payments
    .filter((p) => p.customerId === customerId && p.status === "שולם")
    .reduce((sum, p) => sum + p.amount, 0);
}

export function customerBalance(state: AppState, customerId: string): number {
  return Math.max(0, customerTotal(state, customerId) - customerPaid(state, customerId));
}

export function orderOpenBalance(state: AppState, customerId: string): number {
  return state.orders
    .filter((o) => o.customerId === customerId && o.status !== "בוטלה")
    .reduce((sum, o) => sum + orderBalance(state, o), 0);
}

/** הכנסה במזומן/אשראי/העברה — ללא מימוש שוברי מתנה */
export function isCashLike(p: Payment): boolean {
  return p.status === "שולם" && p.method !== "שובר מתנה";
}

export function revenueForMonth(state: AppState, date = new Date()): number {
  const key = monthKey(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`);
  return state.payments
    .filter((p) => isCashLike(p) && p.date.startsWith(key))
    .reduce((sum, p) => sum + p.amount, 0);
}

export function totalReceivables(state: AppState): number {
  return state.customers.reduce((sum, c) => sum + Math.max(0, customerBalance(state, c.id)), 0);
}

export function debtors(state: AppState): { customer: Customer; balance: number }[] {
  return state.customers
    .map((customer) => ({ customer, balance: customerBalance(state, customer.id) }))
    .filter((x) => x.balance > 0)
    .sort((a, b) => b.balance - a.balance);
}

export function lastSevenDaysRevenue(state: AppState, endISO: string, addDaysFn: (iso: string, n: number) => string): { date: string; total: number }[] {
  const days: { date: string; total: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDaysFn(endISO, -i);
    const total = state.payments
      .filter((p) => isCashLike(p) && p.date === d)
      .reduce((sum, p) => sum + p.amount, 0);
    days.push({ date: d, total });
  }
  return days;
}

export function monthlyPaymentsTotal(state: AppState, monthKeyStr: string): number {
  return state.payments
    .filter((p) => isCashLike(p) && p.date.startsWith(monthKeyStr))
    .reduce((sum, p) => sum + p.amount, 0);
}

export function customerNextAppointment(state: AppState, customerId: string, today: string) {
  return state.appointments
    .filter((a) => a.customerId === customerId && a.date >= today && a.status !== "בוטל")
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
}

export function lowStockWigs(state: AppState) {
  return state.wigs.filter((w) => w.status === "במלאי");
}

export function customerWigs(state: AppState, customerId: string) {
  return state.wigs.filter((w) => w.customerId === customerId);
}
