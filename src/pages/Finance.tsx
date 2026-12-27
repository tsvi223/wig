import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Building2,
  CalendarDays,
  CreditCard,
  FileText,
  Gift,
  HandCoins,
  MessageCircle,
  Plus,
  ReceiptText,
  Search,
  Smartphone,
  Ticket,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import type { PaymentMethod } from "../types";
import { BRAND, PAYMENT_METHODS } from "../lib/constants";
import {
  cn,
  formatDateHe,
  formatDateNumeric,
  formatILS,
  fullName,
  giftCardLabel,
  giftCardRemainingValue,
  giftCardStatus,
  relativeDay,
  todayISO,
  whatsappLink,
} from "../lib/format";
import {
  debtors,
  monthlyPaymentsTotal,
  revenueForMonth,
  totalReceivables,
} from "../lib/selectors";
import { Avatar, Button, EmptyState, Input, Select } from "../components/ui";
import { DonutChart } from "../components/charts";

const METHOD_STYLE: Record<PaymentMethod, { color: string; soft: string; icon: typeof CreditCard }> = {
  "כרטיס אשראי": { color: "#5C7B98", soft: "#E8F0F6", icon: CreditCard },
  "מזומן": { color: "#5E7F6B", soft: "#E8F0EA", icon: Banknote },
  "צ׳ק": { color: "#B4863F", soft: "#F7EFE0", icon: FileText },
  "העברה בנקאית": { color: "#6C5B8E", soft: "#EFECF6", icon: Building2 },
  "ביט": { color: "#A9586C", soft: "#F7E7EA", icon: Smartphone },
  "שובר מתנה": { color: "#9A7434", soft: "#F5ECDC", icon: Ticket },
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function Finance() {
  const { state, openModal } = useApp();
  const today = todayISO();
  const [query, setQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState<"all" | PaymentMethod>("all");
  const [visibleCount, setVisibleCount] = useState(12);

  const finance = useMemo(() => {
    const now = new Date();
    const curKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevKey = `${prevDate.getFullYear()}-${pad2(prevDate.getMonth() + 1)}`;

    const revenue = revenueForMonth(state, now);
    const prevRevenue = monthlyPaymentsTotal(state, prevKey);
    const deltaPct = prevRevenue > 0 ? Math.round(((revenue - prevRevenue) / prevRevenue) * 100) : null;

    const paidThisMonth = state.payments.filter((p) => p.status === "שולם" && p.date.startsWith(curKey));
    const received = paidThisMonth.reduce((s, p) => s + p.amount, 0);

    const byMethod = PAYMENT_METHODS.map((method) => ({
      method,
      color: METHOD_STYLE[method].color,
      value: paidThisMonth.filter((p) => p.method === method).reduce((s, p) => s + p.amount, 0),
    }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value);

    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
      return {
        key,
        label: new Intl.DateTimeFormat("he-IL", { month: "short" }).format(d),
        total: monthlyPaymentsTotal(state, key),
        current: i === 5,
      };
    });

    const activeGiftCards = state.giftCards
      .filter((g) => {
        const st = giftCardStatus(g);
        return st === "פעיל" || st === "מומש חלקית";
      })
      .sort((a, b) => giftCardRemainingValue(b) - giftCardRemainingValue(a));
    const giftLiability = state.giftCards.reduce(
      (s, g) => s + (giftCardStatus(g) === "בוטל" ? 0 : giftCardRemainingValue(g)),
      0,
    );
    const pendingPayments = state.payments.filter((p) => p.status === "ממתין").reduce((s, p) => s + p.amount, 0);

    return {
      curKey,
      revenue,
      prevRevenue,
      deltaPct,
      received,
      byMethod,
      months,
      activeGiftCards,
      giftLiability,
      pendingPayments,
      pendingCount: state.payments.filter((p) => p.status === "ממתין").length,
    };
  }, [state]);

  const debtorList = useMemo(() => debtors(state), [state]);
  const receivables = useMemo(() => totalReceivables(state), [state]);

  const payments = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    return state.payments
      .filter((p) => p.status !== "בוטל")
      .filter((p) => methodFilter === "all" || p.method === methodFilter)
      .filter((p) => {
        if (!q) return true;
        const customer = state.customers.find((c) => c.id === p.customerId);
        const order = p.orderId ? state.orders.find((o) => o.id === p.orderId) : undefined;
        const hay = [
          customer ? fullName(customer) : "",
          customer?.phone ?? "",
          p.method,
          p.reference ?? "",
          p.note ?? "",
          order?.number ?? "",
          order?.title ?? "",
          String(p.amount),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q) || (qDigits.length >= 2 && String(p.amount).includes(qDigits));
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [state.payments, state.customers, state.orders, query, methodFilter]);

  useEffect(() => {
    setVisibleCount(12);
  }, [query, methodFilter]);

  const visiblePayments = payments.slice(0, visibleCount);
  const monthMax = Math.max(1000, ...finance.months.map((m) => m.total));
  const roundedMax = Math.ceil(monthMax / 1000) * 1000;
  const currentMonthName = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" }).format(new Date());

  return (
    <div className="space-y-6">
      {/* כותרת */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1 text-[11.5px] font-bold text-sage">
            <Wallet size={12} />
            הכספים של הסלון
          </div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]">
            כספים ותשלומים
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            הכנסות, תקבולים, יתרות פתוחות וגבייה — תמונה מלאה של התזרים ב{BRAND.salon}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/cards"
            className="inline-flex h-11 items-center gap-2 rounded-[14px] border border-line bg-paper px-5 text-[14px] font-semibold text-ink transition hover:border-[#d6c5bb] hover:bg-[#fbf7f3]"
          >
            <Gift size={16} />
            כרטיסים ושוברים
          </Link>
          <Button variant="primary" onClick={() => openModal({ type: "payment" })}>
            <Plus size={16} />
            רישום תשלום
          </Button>
        </div>
      </div>

      {/* מדדים */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* הכנסות החודש */}
        <div className="grain relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2e1e25] via-[#3d2731] to-[#573240] p-5 text-cream shadow-[0_22px_45px_-24px_rgba(46,30,37,0.8)]">
          <div className="pointer-events-none absolute -left-10 -top-14 h-44 w-44 rounded-full bg-[#b5687d]/30 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-10 h-44 w-44 rounded-full bg-[#b4863f]/20 blur-2xl" />
          <div className="pattern-dots pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative z-10">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[12px] font-medium text-[#d9c5c9]">הכנסות {currentMonthName}</div>
                <div className="mt-2 font-display text-[32px] font-bold leading-none tracking-tight">
                  {formatILS(finance.revenue)}
                </div>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/10 text-[#f3d7a8]">
                <TrendingUp size={18} />
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 text-[11.5px]">
              {finance.deltaPct !== null ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                    finance.deltaPct >= 0 ? "bg-[#7fc59a]/20 text-[#a8e0bd]" : "bg-[#e59a9a]/20 text-[#f3baba]",
                  )}
                >
                  {finance.deltaPct >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                  {finance.deltaPct >= 0 ? "+" : ""}
                  {finance.deltaPct}% מול החודש הקודם
                </span>
              ) : (
                <span className="text-[#d9c5c9]/80">אין נתוני השוואה לחודש קודם</span>
              )}
            </div>
            <div className="mt-1.5 text-[11px] text-[#d9c5c9]/70">לא כולל מימוש שוברי מתנה</div>
          </div>
        </div>

        {/* תקבולים בפועל */}
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[12px] font-medium text-ink-soft">תקבולים בפועל</div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{formatILS(finance.received)}</div>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-sage-soft text-sage">
              <HandCoins size={18} />
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 text-[11.5px] text-ink-soft">
            <span>מזומן, אשראי, צ׳קים, העברות, ביט ושוברים</span>
          </div>
          {finance.pendingPayments > 0 && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-1 text-[11px] font-semibold text-gold">
              {finance.pendingCount} תשלומים ממתינים · {formatILS(finance.pendingPayments)}
            </div>
          )}
        </div>

        {/* יתרות לגבייה */}
        <button
          type="button"
          onClick={() => document.getElementById("debtors-section")?.scrollIntoView({ behavior: "smooth", block: "start" })}
          className="card group p-5 text-right transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-20px_rgba(36,26,29,0.25)]"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[12px] font-medium text-ink-soft">יתרות לגבייה</div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{formatILS(receivables)}</div>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gold-soft text-gold">
              <Wallet size={18} />
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-[11.5px] text-ink-soft">
              {debtorList.length > 0 ? `${debtorList.length} לקוחות עם יתרה פתוחה` : "אין יתרות פתוחות"}
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cream text-ink-faint transition group-hover:bg-gold-soft group-hover:text-gold">
              <ArrowDownRight size={14} />
            </span>
          </div>
        </button>

        {/* התחייבות כרטיסים */}
        <Link
          to="/cards"
          className="card group block p-5 text-right transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-20px_rgba(36,26,29,0.25)]"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[12px] font-medium text-ink-soft">התחייבות כרטיסים ומתנות</div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{formatILS(finance.giftLiability)}</div>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-rose-soft text-rose-dark">
              <Gift size={18} />
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-[11.5px] text-ink-soft">
              {finance.activeGiftCards.length} כרטיסים פעילים · יתרה שטרם מומשה
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cream text-ink-faint transition group-hover:bg-rose-soft group-hover:text-rose-dark">
              <ArrowUpRight size={14} className="rotate-45" />
            </span>
          </div>
        </Link>
      </div>

      {/* גרפים */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[21px] font-bold text-ink">מגמת הכנסות — 6 חודשים אחרונים</h2>
              <p className="mt-0.5 text-[12.5px] text-ink-soft">
                סה״כ בתקופה {formatILS(finance.months.reduce((s, m) => s + m.total, 0))} · ממוצע חודשי{" "}
                {formatILS(finance.months.reduce((s, m) => s + m.total, 0) / 6)}
              </p>
            </div>
            <span className="chip bg-cream text-ink-soft">
              <CalendarDays size={12} />
              לא כולל שוברי מתנה
            </span>
          </div>

          <div className="flex gap-3" dir="ltr">
            {/* ציר Y */}
            <div className="flex h-[200px] w-11 shrink-0 flex-col justify-between pb-1 text-left text-[10.5px] font-medium text-ink-faint">
              {[roundedMax, Math.round(roundedMax * 0.66), Math.round(roundedMax * 0.33), 0].map((t, i) => (
                <span key={i} className="-translate-y-1/2 first:translate-y-0 last:-translate-y-full">
                  ₪{t >= 1000 ? `${Math.round(t / 1000)}k` : t}
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="relative flex h-[200px] items-end">
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-px w-full bg-line-soft" />
                  ))}
                </div>
                <div className="relative flex h-full w-full items-end justify-between gap-2 px-1 sm:gap-4">
                  {finance.months.map((m) => {
                    const h = Math.max(3, Math.round((m.total / roundedMax) * 100));
                    return (
                      <div key={m.key} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                        <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-[11px] font-semibold text-cream shadow-lg group-hover:block">
                          {formatILS(m.total)}
                        </div>
                        <div
                          className="w-full max-w-[44px] rounded-t-[10px] transition-all duration-500 ease-out"
                          style={{
                            height: `${h}%`,
                            background: m.current
                              ? "linear-gradient(180deg, #B56076 0%, #8C4355 100%)"
                              : "linear-gradient(180deg, #EAD2D7 0%, #F3E3E5 100%)",
                            boxShadow: m.current ? "0 10px 20px -10px rgba(140,67,85,0.55)" : undefined,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="mt-3 flex justify-between gap-2 px-1 sm:gap-4">
                {finance.months.map((m) => (
                  <div
                    key={m.key}
                    className={cn(
                      "flex-1 text-center text-[11px] font-semibold",
                      m.current ? "text-rose-dark" : "text-ink-faint",
                    )}
                  >
                    {m.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[21px] font-bold text-ink">אמצעי תשלום</h2>
              <p className="mt-0.5 text-[12.5px] text-ink-soft">התפלגות התקבולים ב{currentMonthName}</p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-ink-soft">
              <Wallet size={16} />
            </span>
          </div>
          {finance.received > 0 ? (
            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
              <DonutChart
                segments={finance.byMethod.map((m) => ({ label: m.method, value: m.value, color: m.color }))}
                centerValue={`₪${Math.round(finance.received / 1000)}k`}
                centerLabel="תקבולים"
                size={156}
                thickness={15}
              />
              <div className="w-full min-w-0 flex-1 space-y-2.5">
                {finance.byMethod.map((m) => {
                  const Icon = METHOD_STYLE[m.method].icon;
                  const pct = Math.round((m.value / finance.received) * 100);
                  return (
                    <div key={m.method} className="flex items-center gap-2.5 text-[12.5px]">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px]"
                        style={{ backgroundColor: METHOD_STYLE[m.method].soft, color: m.color }}
                      >
                        <Icon size={14} />
                      </span>
                      <span className="flex-1 truncate text-ink-soft">{m.method}</span>
                      <span className="font-semibold text-ink">{formatILS(m.value)}</span>
                      <span className="w-9 text-left text-[11.5px] text-ink-faint">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-ink-faint">
                <Wallet size={20} />
              </div>
              <p className="text-[13px] font-semibold text-ink">אין תקבולים בחודש זה</p>
              <p className="mt-1 text-[12px] text-ink-faint">תשלומים שתרשמי יופיעו כאן לפי אמצעי התשלום.</p>
            </div>
          )}
        </section>
      </div>

      {/* תשלומים + צד */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* טבלת תשלומים */}
        <section className="card overflow-hidden">
          <div className="flex flex-col gap-3 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] font-bold text-ink">תשלומים אחרונים</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">
                  {payments.length} תנועות{today ? ` · מעודכן ל־${formatDateHe(today, { year: true })}` : ""}
                </p>
              </div>
              <Button variant="primary" size="sm" onClick={() => openModal({ type: "payment" })}>
                <Plus size={15} />
                רישום תשלום
              </Button>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative w-full sm:max-w-[320px]">
                <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="חיפוש לפי לקוחה, הזמנה, אסמכתא או סכום…"
                  className="pr-10 !h-10 !text-[13px]"
                  aria-label="חיפוש תשלומים"
                />
              </div>
              <Select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as "all" | PaymentMethod)}
                className="!h-10 w-full !rounded-[14px] !text-[13px] sm:w-auto sm:min-w-[150px]"
                aria-label="סינון לפי אמצעי תשלום"
              >
                <option value="all">כל אמצעי התשלום</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
              {(query || methodFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setMethodFilter("all");
                  }}
                  className="shrink-0 text-right text-[12.5px] font-semibold text-rose-dark transition hover:text-rose sm:text-center"
                >
                  ניקוי סינון
                </button>
              )}
            </div>
          </div>

          {payments.length === 0 ? (
            <EmptyState
              icon={<ReceiptText size={26} />}
              title={state.payments.length === 0 ? "עדיין אין תשלומים" : "לא נמצאו תשלומים"}
              description={
                state.payments.length === 0
                  ? "כשתרשי תשלום ראשון הוא יופיע כאן עם כל הפרטים — לקוחה, הזמנה, אמצעי תשלום וסטטוס."
                  : "אפשר לשנות את החיפוש או את סינון אמצעי התשלום."
              }
              action={
                state.payments.length === 0 ? (
                  <Button variant="primary" onClick={() => openModal({ type: "payment" })}>
                    <Plus size={16} />
                    רישום תשלום
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery("");
                      setMethodFilter("all");
                    }}
                  >
                    ניקוי סינון
                  </Button>
                )
              }
            />
          ) : (
            <>
              {/* כותרת טבלה — דסקטופ */}
              <div className="hidden border-y border-line-soft bg-[#fcf9f6] px-6 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-faint lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.9fr)_90px_100px_74px] lg:items-center lg:gap-3">
                <span>לקוחה ופרטים</span>
                <span>הזמנה / אסמכתא</span>
                <span>תאריך</span>
                <span className="text-left">סכום</span>
                <span className="text-left">סטטוס</span>
              </div>
              <div className="divide-y divide-line-soft">
                {visiblePayments.map((p) => {
                  const customer = state.customers.find((c) => c.id === p.customerId);
                  const order = p.orderId ? state.orders.find((o) => o.id === p.orderId) : undefined;
                  const style = METHOD_STYLE[p.method];
                  const Icon = style.icon;
                  return (
                    <div
                      key={p.id}
                      className="table-row-hover flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3.5 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.9fr)_90px_100px_74px] lg:gap-3"
                    >
                      <div className="flex min-w-0 basis-full items-center gap-3 lg:flex-none lg:basis-auto">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]"
                          style={{ backgroundColor: style.soft, color: style.color }}
                        >
                          <Icon size={17} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="truncate text-[13.5px] font-semibold text-ink">
                              {customer ? fullName(customer) : "לקוחה"}
                            </span>
                            <span className="text-[11.5px] text-ink-faint">
                              {p.method}
                              {p.method === "כרטיס אשראי" && p.cardLast4 ? ` •••• ${p.cardLast4}` : ""}
                              {p.installments && p.installments > 1 ? ` · ${p.installments} תשלומים` : ""}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[11.5px] text-ink-faint">
                            {p.note || (order ? order.title : "תשלום כללי ללא הזמנה")}
                          </div>
                        </div>
                      </div>

                      <div className="min-w-0 text-[12px] lg:flex-none">
                        {order ? (
                          <button
                            type="button"
                            onClick={() => openModal({ type: "order", orderId: order.id })}
                            className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 font-semibold text-ink-soft transition hover:bg-cream-deep hover:text-ink"
                          >
                            #{order.number}
                          </button>
                        ) : (
                          <span className="text-ink-faint">ללא הזמנה</span>
                        )}
                        {p.reference && (
                          <span className="mt-1 block truncate text-[11px] text-ink-faint">אסמכתא: {p.reference}</span>
                        )}
                      </div>

                      <div className="text-[12px] text-ink-soft lg:flex-none">
                        <span className="block">{formatDateNumeric(p.date)}</span>
                        <span className="block text-[10.5px] text-ink-faint">{relativeDay(p.date)}</span>
                      </div>

                      <div className="mr-auto text-left lg:mr-0 lg:flex-none">
                        <span className="text-[14px] font-bold text-ink">{formatILS(p.amount)}</span>
                      </div>

                      <div className="text-left lg:flex-none">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                            p.status === "שולם" ? "bg-sage-soft text-sage" : "bg-gold-soft text-gold",
                          )}
                        >
                          {p.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              {payments.length > visiblePayments.length && (
                <div className="border-t border-line-soft p-4 text-center">
                  <Button variant="secondary" size="sm" onClick={() => setVisibleCount((v) => v + 12)}>
                    הצגת עוד {Math.min(12, payments.length - visiblePayments.length)} תשלומים
                  </Button>
                  <span className="mt-2 block text-[11.5px] text-ink-faint">
                    מציג {visiblePayments.length} מתוך {payments.length}
                  </span>
                </div>
              )}
            </>
          )}
        </section>

        {/* עמודת צד */}
        <div className="space-y-5">
          {/* יתרות לגבייה */}
          <section id="debtors-section" className="card overflow-hidden scroll-mt-24">
            <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
              <div>
                <h2 className="font-display text-[21px] font-bold text-ink">יתרות לגבייה</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">
                  {debtorList.length > 0
                    ? `${debtorList.length} לקוחות · סה״כ ${formatILS(receivables)}`
                    : "כל החשבונות מסודרים"}
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold">
                <Wallet size={16} />
              </span>
            </div>

            {debtorList.length === 0 ? (
              <div className="px-5 pb-6 pt-2 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-soft text-sage">
                  <HandCoins size={20} />
                </div>
                <p className="text-[13px] font-semibold text-ink">אין יתרות פתוחות — מעולה!</p>
                <p className="mt-1 text-[12px] text-ink-faint">כל הלקוחות שילמו את מלוא הסכום.</p>
              </div>
            ) : (
              <div className="max-h-[430px] divide-y divide-line-soft overflow-y-auto">
                {debtorList.map(({ customer, balance }, idx) => {
                  const total = state.orders
                    .filter((o) => o.customerId === customer.id && o.status !== "בוטלה")
                    .reduce((s, o) => s + o.price, 0);
                  const paid = Math.max(0, total - balance);
                  const paidPct = total > 0 ? Math.round((paid / total) * 100) : 0;
                  return (
                    <div key={customer.id} className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative shrink-0">
                          <Avatar firstName={customer.firstName} lastName={customer.lastName} tone={customer.avatarTone} size="sm" />
                          {idx === 0 && (
                            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-gold text-[9px] font-bold text-white">
                              1
                            </span>
                          )}
                        </div>
                        <Link to={`/customers/${customer.id}`} className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink transition hover:text-rose-dark">
                            {fullName(customer)}
                          </span>
                          <span className="block truncate text-[11.5px] text-ink-faint">
                            שולם {formatILS(paid)} מתוך {formatILS(total)}
                          </span>
                        </Link>
                        <span className="shrink-0 font-display text-[17px] font-bold text-gold">{formatILS(balance)}</span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream-deep">
                          <div
                            className="h-full rounded-full bg-gradient-to-l from-sage to-[#86a892]"
                            style={{ width: `${paidPct}%` }}
                          />
                        </div>
                        <span className="w-8 text-left text-[10.5px] font-semibold text-ink-faint">{paidPct}%</span>
                        <a
                          href={whatsappLink(
                            customer.phone,
                            `היי ${customer.firstName}, כאן ${BRAND.owner} מסלון ${BRAND.name}. תזכורת ידידותית לגבי יתרה פתוחה של ${formatILS(balance)}. נשמח לתאם תשלום נוח. תודה!`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="תזכורת בוואטסאפ"
                          aria-label={`שליחת תזכורת בוואטסאפ ל${fullName(customer)}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage transition hover:bg-sage hover:text-white"
                        >
                          <MessageCircle size={14} />
                        </a>
                        <button
                          type="button"
                          onClick={() => openModal({ type: "payment", customerId: customer.id })}
                          title="רישום תשלום"
                          aria-label={`רישום תשלום עבור ${fullName(customer)}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-dark transition hover:bg-rose hover:text-white"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {debtorList.length > 0 && (
              <div className="flex items-center justify-between gap-2 border-t border-line-soft bg-[#fcf9f6] px-5 py-3 text-[11.5px] text-ink-faint">
                <span>לחצי על שם הלקוחה למעבר לכרטיס המלא</span>
                <Link to="/customers" className="font-semibold text-rose-dark hover:text-rose">
                  לכל הלקוחות
                </Link>
              </div>
            )}
          </section>

          {/* כרטיסים ושוברים עם יתרה */}
          <section className="card overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
              <div>
                <h2 className="font-display text-[21px] font-bold text-ink">כרטיסים עם יתרה</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">
                  התחייבות פתוחה · {formatILS(finance.giftLiability)}
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-dark">
                <Gift size={16} />
              </span>
            </div>
            {finance.activeGiftCards.length === 0 ? (
              <div className="px-5 pb-6 pt-2 text-center text-[12.5px] text-ink-faint">
                אין כרטיסים פעילים עם יתרה פתוחה.
              </div>
            ) : (
              <div className="divide-y divide-line-soft">
                {finance.activeGiftCards.slice(0, 5).map((g) => {
                  const st = giftCardStatus(g);
                  return (
                    <Link
                      key={g.id}
                      to={`/cards?card=${g.id}`}
                      className="table-row-hover flex items-center gap-3 px-5 py-3"
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]",
                          g.type === "gift" ? "bg-gold-soft text-gold" : "bg-rose-soft text-rose-dark",
                        )}
                      >
                        {g.type === "gift" ? <Gift size={16} /> : <Ticket size={16} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-ink">
                          {g.title} · {g.recipientName}
                        </span>
                        <span className="block truncate text-[11.5px] text-ink-faint">
                          {g.code} · {st}
                        </span>
                      </span>
                      <span className="shrink-0 text-left text-[12.5px] font-bold text-ink">{giftCardLabel(g)}</span>
                    </Link>
                  );
                })}
              </div>
            )}
            <Link
              to="/cards"
              className="flex items-center justify-center gap-1 border-t border-line-soft py-3 text-[12.5px] font-semibold text-rose-dark transition hover:bg-rose-soft/40"
            >
              לניהול כל הכרטיסים
              <span aria-hidden>←</span>
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
