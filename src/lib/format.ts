import type { GiftCard } from "../types";

export function formatILS(value: number): string {
  const abs = Math.abs(Math.round(value));
  const formatted = abs.toLocaleString("en-US");
  // LRM before the currency sign keeps "₪1,250" as one left-to-right unit inside Hebrew sentences
  return `\u200E${value < 0 ? "-" : ""}₪${formatted}`;
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function addMonths(iso: string, months: number): string {
  const d = parseISODate(iso);
  d.setMonth(d.getMonth() + months);
  return toISODate(d);
}

export function diffDays(fromISO: string, toISO: string): number {
  const from = parseISODate(fromISO).getTime();
  const to = parseISODate(toISO).getTime();
  return Math.round((to - from) / 86400000);
}

export function weekStartISO(iso: string): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() - d.getDay());
  return toISODate(d);
}

export function formatDateHe(iso: string, opts?: { year?: boolean; shortMonth?: boolean }): string {
  const d = parseISODate(iso);
  return new Intl.DateTimeFormat("he-IL", {
    day: "numeric",
    month: opts?.shortMonth ? "short" : "long",
    year: opts?.year === false ? undefined : "numeric",
  }).format(d);
}

export function formatDateNumeric(iso: string): string {
  const d = parseISODate(iso);
  return new Intl.DateTimeFormat("he-IL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDayMonth(iso: string): string {
  const d = parseISODate(iso);
  return new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short" }).format(d);
}

export function hebrewFullDate(date = new Date()): string {
  try {
    const weekday = new Intl.DateTimeFormat("he-IL", { weekday: "long" }).format(date);
    const heb = new Intl.DateTimeFormat("he-IL-u-ca-hebrew", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
    return `${weekday}, ${heb}`;
  } catch {
    return formatDateHe(toISODate(date));
  }
}

export function hebrewShortDate(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("he-IL-u-ca-hebrew", {
      day: "numeric",
      month: "long",
    }).format(date);
  } catch {
    return "";
  }
}

export function weekdayName(iso: string, style: "long" | "short" = "long"): string {
  const d = parseISODate(iso);
  return new Intl.DateTimeFormat("he-IL", { weekday: style }).format(d);
}

export function weekdayLetters(iso: string): string {
  return new Intl.DateTimeFormat("he-IL", { weekday: "narrow" }).format(parseISODate(iso));
}

export function relativeDay(iso: string): string {
  const delta = diffDays(todayISO(), iso);
  if (delta === 0) return "היום";
  if (delta === 1) return "מחר";
  if (delta === -1) return "אתמול";
  if (delta > 1 && delta < 7) return `בעוד ${delta} ימים`;
  if (delta < -1 && delta > -7) return `לפני ${Math.abs(delta)} ימים`;
  return formatDayMonth(iso);
}

export function relativeTime(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "עכשיו";
  if (mins < 60) return `לפני ${mins} דק׳`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `לפני ${hours} שע׳`;
  const days = Math.round(hours / 24);
  if (days === 1) return "אתמול";
  if (days < 7) return `לפני ${days} ימים`;
  return formatDayMonth(toISODate(date));
}

export function nowISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${toISODate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function initials(first: string, last: string): string {
  return `${(first || "").trim().charAt(0)}${(last || "").trim().charAt(0)}`;
}

export function fullName(c: { firstName: string; lastName: string }): string {
  return `${c.firstName} ${c.lastName}`.trim();
}

export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  return phone;
}

export function whatsappLink(phone: string, text: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `972${digits.slice(1)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function startOfMonthISO(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const mix = (c: number) =>
    Math.max(0, Math.min(255, Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount))));
  return `#${[mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function giftCardStatus(card: GiftCard): "פעיל" | "מומש חלקית" | "מומש" | "פג תוקף" | "בוטל" {
  if (card.cancelled) return "בוטל";
  const expired = diffDays(todayISO(), card.expiresAt) < 0;
  const remaining = card.type === "gift" ? card.balance : card.treatmentsLeft ?? 0;
  const initial = card.type === "gift" ? card.initialValue : card.treatmentsTotal ?? 0;
  if (remaining <= 0) return "מומש";
  if (expired) return "פג תוקף";
  if (remaining < initial) return "מומש חלקית";
  return "פעיל";
}

export function giftCardRemainingValue(card: GiftCard): number {
  if (card.cancelled) return 0;
  if (card.type === "gift") return card.balance;
  return (card.treatmentsLeft ?? 0) * (card.unitPrice ?? 0);
}

export function giftCardLabel(card: GiftCard): string {
  if (card.type === "gift") return formatILS(card.balance);
  return `${card.treatmentsLeft ?? 0} מתוך ${card.treatmentsTotal ?? 0} טיפולים`;
}

export function detectBrand(cardNumber: string): "Visa" | "Mastercard" | "Amex" | "Diners" | "ישראכרט" {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.startsWith("4")) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^3(0[0-5]|[68])/.test(digits)) return "Diners";
  return "ישראכרט";
}

export function generateGiftCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `SH-${block()}-${block()}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
