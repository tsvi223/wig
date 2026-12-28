import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Droplets,
  Gem,
  MessageCircle,
  Palette,
  Plus,
  ReceiptText,
  Ruler,
  Sparkles,
  TrendingUp,
  UserPlus,
  Wallet,
  Wrench,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import type { ServiceKey } from "../types";
import {
  ACTIVITY_ICON_COLOR,
  APPOINTMENT_STATUS_META,
  BRAND,
  SERVICE_META,
  STYLISTS,
} from "../lib/constants";
import {
  addDays,
  cn,
  formatDateHe,
  formatILS,
  formatNumber,
  fullName,
  hebrewFullDate,
  parseISODate,
  relativeDay,
  relativeTime,
  startOfMonthISO,
  todayISO,
  whatsappLink,
} from "../lib/format";
import {
  debtors,
  lastSevenDaysRevenue,
  revenueForMonth,
  totalReceivables,
} from "../lib/selectors";
import { Avatar, Button, Pill } from "../components/ui";
import { DonutChart, RevenueBars } from "../components/charts";

const SERVICE_ICONS: Record<ServiceKey, typeof Sparkles> = {
  newWig: Sparkles,
  wash: Droplets,
  repair: Wrench,
  color: Palette,
  consultation: Ruler,
  event: Gem,
};

const DAY_LETTERS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "לילה טוב";
  if (h < 12) return "בוקר טוב";
  if (h < 17) return "צהריים טובים";
  if (h < 21) return "ערב טוב";
  return "לילה טוב";
}

export function Dashboard() {
  const { state, openModal, auth } = useApp();
  const navigate = useNavigate();
  const today = todayISO();

  const todayAppointments = useMemo(
    () =>
      state.appointments
        .filter((a) => a.date === today && a.status !== "בוטל")
        .sort((a, b) => a.time.localeCompare(b.time)),
    [state.appointments, today],
  );

  const weekRevenue = useMemo(() => {
    return lastSevenDaysRevenue(state, today, addDays).map((d) => ({
      ...d,
      label: DAY_LETTERS[parseISODate(d.date).getDay()],
    }));
  }, [state, today]);

  const weekTotal = weekRevenue.reduce((s, d) => s + d.total, 0);
  const monthRevenue = revenueForMonth(state);
  const receivables = totalReceivables(state);
  const debtorList = debtors(state);
  const activeOrders = useMemo(
    () =>
      state.orders
        .filter((o) => !["נמסרה", "בוטלה"].includes(o.status))
        .sort((a, b) => Number(b.rush) - Number(a.rush) || a.dueDate.localeCompare(b.dueDate)),
    [state.orders],
  );
  const readyCount = activeOrders.filter((o) => o.status === "מוכנה לאיסוף").length;

  const serviceMix = useMemo(() => {
    const monthPrefix = startOfMonthISO().slice(0, 7);
    const map = new Map<ServiceKey, number>();
    state.orders
      .filter((o) => o.status !== "בוטלה" && o.createdAt.startsWith(monthPrefix) && o.price > 0)
      .forEach((o) => map.set(o.service, (map.get(o.service) ?? 0) + o.price));
    const total = [...map.values()].reduce((s, v) => s + v, 0);
    return {
      total,
      segments: (Object.keys(SERVICE_META) as ServiceKey[])
        .filter((k) => (map.get(k) ?? 0) > 0)
        .map((k) => ({
          key: k,
          label: SERVICE_META[k].label,
          value: map.get(k) ?? 0,
          color: SERVICE_META[k].color,
        })),
    };
  }, [state.orders]);

  const recentActivity = useMemo(
    () => [...state.activity].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
    [state.activity],
  );

  const bookedToday = todayAppointments.filter((a) => a.status === "הגיעה").length;

  return (
    <div className="space-y-6">
      {/* כותרת העמוד */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-rose-soft/80 px-3 py-1 text-[11.5px] font-bold text-rose-dark">
            <Sparkles size={12} />
            {hebrewFullDate()}
          </div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]">
            {greeting()}, {(auth?.user.name?.trim() || BRAND.owner).split(" ")[0]}{" "}
            <span className="inline-block align-middle text-[26px]">✦</span>
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            הנה תמונת המצב של הסלון להיום, {formatDateHe(today, { year: true })}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => openModal({ type: "appointment", date: today })}>
            <CalendarPlus size={16} />
            תור חדש
          </Button>
          <Button variant="primary" onClick={() => openModal({ type: "customer-form" })}>
            <UserPlus size={16} />
            לקוחה חדשה
          </Button>
        </div>
      </div>

      {/* כרטיסי מדדים */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* הכנסות החודש — כרטיס מוביל */}
        <div className="grain relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2e1e25] via-[#3d2731] to-[#573240] p-5 text-cream shadow-[0_22px_45px_-24px_rgba(46,30,37,0.8)]">
          <div className="pointer-events-none absolute -left-10 -top-14 h-44 w-44 rounded-full bg-[#b5687d]/30 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-10 h-44 w-44 rounded-full bg-[#b4863f]/20 blur-2xl" />
          <div className="pattern-dots pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative z-10">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[12px] font-medium text-[#d9c5c9]">הכנסות החודש</div>
                <div className="mt-2 font-display text-[34px] font-bold leading-none tracking-tight">
                  {formatILS(monthRevenue)}
                </div>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/10 text-[#f3d7a8]">
                <TrendingUp size={18} />
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between gap-3">
              <div className="text-[11.5px] leading-relaxed text-[#d9c5c9]">
                <span className="font-semibold text-[#f3d7a8]">
                  {formatILS(weekTotal)}
                </span>{" "}
                בשבוע האחרון
                <div className="mt-0.5 text-[11px] text-[#d9c5c9]/75">לא כולל מימוש שוברי מתנה</div>
              </div>
              <div className="flex items-end gap-[3px]" aria-hidden="true">
                {weekRevenue.map((d) => {
                  const max = Math.max(...weekRevenue.map((x) => x.total), 1);
                  return (
                    <div
                      key={d.date}
                      className="w-[10px] rounded-t-[4px] bg-gradient-to-t from-[#b5687d]/40 to-[#f3d7a8]"
                      style={{ height: `${Math.max(6, Math.round((d.total / max) * 42))}px` }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* תורים היום */}
        <button
          onClick={() => navigate("/calendar")}
          className="card group relative overflow-hidden p-5 text-right transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-20px_rgba(36,26,29,0.25)]"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[12px] font-medium text-ink-soft">תורים היום</div>
              <div className="mt-2 font-display text-[34px] font-bold leading-none text-ink">
                {formatNumber(todayAppointments.length)}
              </div>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#E8F0F6] text-[#5C7B98]">
              <CalendarDays size={18} />
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
              <CheckCircle2 size={13} className="text-sage" />
              {bookedToday} הגיעו · {todayAppointments.length - bookedToday} ממתינות
            </div>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cream text-ink-faint transition group-hover:bg-rose-soft group-hover:text-rose-dark">
              <ChevronLeft size={14} />
            </span>
          </div>
        </button>

        {/* יתרות לגבייה */}
        <button
          onClick={() => navigate("/finance")}
          className="card group relative overflow-hidden p-5 text-right transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-20px_rgba(36,26,29,0.25)]"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[12px] font-medium text-ink-soft">יתרות לגבייה</div>
              <div className="mt-2 font-display text-[34px] font-bold leading-none text-ink">
                {formatILS(receivables)}
              </div>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gold-soft text-gold">
              <Wallet size={18} />
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2 space-x-reverse">
                {debtorList.slice(0, 3).map(({ customer }) => (
                  <Avatar
                    key={customer.id}
                    firstName={customer.firstName}
                    lastName={customer.lastName}
                    tone={customer.avatarTone}
                    size="xs"
                    className="!ring-paper"
                  />
                ))}
              </div>
              <span className="text-[11.5px] text-ink-soft">{debtorList.length} לקוחות עם יתרה</span>
            </div>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cream text-ink-faint transition group-hover:bg-gold-soft group-hover:text-gold">
              <ChevronLeft size={14} />
            </span>
          </div>
        </button>

        {/* פאות בטיפול */}
        <button
          onClick={() => navigate("/orders")}
          className="card group relative overflow-hidden p-5 text-right transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-20px_rgba(36,26,29,0.25)]"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[12px] font-medium text-ink-soft">הזמנות פעילות</div>
              <div className="mt-2 font-display text-[34px] font-bold leading-none text-ink">
                {formatNumber(activeOrders.length)}
              </div>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-rose-soft text-rose-dark">
              <Sparkles size={18} />
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-sage" />
              {readyCount} מוכנות לאיסוף · {activeOrders.length - readyCount} בטיפול
            </div>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cream text-ink-faint transition group-hover:bg-rose-soft group-hover:text-rose-dark">
              <ChevronLeft size={14} />
            </span>
          </div>
        </button>
      </div>

      {/* גריד ראשי */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {/* גרף הכנסות */}
          <section className="card p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[21px] font-bold text-ink">הכנסות 7 הימים האחרונים</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">
                  סה״כ {formatILS(weekTotal)} · ממוצע יומי {formatILS(weekTotal / 7)}
                </p>
              </div>
              <span className="chip bg-cream text-ink-soft">
                <CalendarDays size={12} />
                {formatDateHe(addDays(today, -6), { year: false })} – {formatDateHe(today, { year: false })}
              </span>
            </div>
            <RevenueBars data={weekRevenue} />
          </section>

          {/* הזמנות פעילות */}
          <section className="card overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
              <div>
                <h2 className="font-display text-[21px] font-bold text-ink">בטיפול עכשיו</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">ההזמנות הפתוחות והדחופות ביותר</p>
              </div>
              <Link
                to="/orders"
                className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition hover:border-rose hover:text-rose-dark"
              >
                לכל ההזמנות
                <ArrowLeft size={13} />
              </Link>
            </div>
            <div className="mt-2 divide-y divide-line-soft">
              {activeOrders.slice(0, 5).map((o) => {
                const customer = state.customers.find((c) => c.id === o.customerId);
                const meta = SERVICE_META[o.service];
                const Icon = SERVICE_ICONS[o.service];
                const statusMeta =
                  o.status === "התקבלה"
                    ? { color: "#5C7B98", soft: "#E8F0F6" }
                    : o.status === "בטיפול"
                      ? { color: "#B4863F", soft: "#F7EFE0" }
                      : o.status === "ממתינה לחלקים"
                        ? { color: "#B7654B", soft: "#F9E9E2" }
                        : { color: "#5E7F6B", soft: "#E8F0EA" };
                const overdue = o.dueDate < today;
                return (
                  <button
                    key={o.id}
                    onClick={() => openModal({ type: "order", orderId: o.id })}
                    className="table-row-hover flex w-full items-center gap-3 px-5 py-3.5 text-right sm:gap-4 sm:px-6"
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"
                      style={{ backgroundColor: meta.soft, color: meta.color }}
                    >
                      <Icon size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13.5px] font-semibold text-ink">{o.title}</span>
                        {o.rush && (
                          <span className="shrink-0 rounded-full bg-[#fbe9e4] px-2 py-0.5 text-[10px] font-bold text-[#b35a43]">
                            דחוף
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-[12px] text-ink-faint">
                        #{o.number} · {customer ? fullName(customer) : "—"} · {o.assignedTo}
                      </div>
                    </div>
                    <div className="hidden shrink-0 sm:block">
                      <Pill color={statusMeta.color} bg={statusMeta.soft} dot>
                        {o.status}
                      </Pill>
                    </div>
                    <div className="w-[74px] shrink-0 text-left">
                      <div
                        className={cn(
                          "text-[11.5px] font-semibold",
                          overdue ? "text-[#b35a43]" : "text-ink-soft",
                        )}
                      >
                        {overdue ? "באיחור" : relativeDay(o.dueDate)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-ink-faint">{formatILS(o.price)}</div>
                    </div>
                  </button>
                );
              })}
              {activeOrders.length === 0 && (
                <div className="px-6 py-10 text-center text-[13px] text-ink-faint">
                  אין הזמנות פעילות — כל העבודות הושלמו ✨
                </div>
              )}
            </div>
          </section>

          {/* התפלגות הכנסות + פעילות */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-[20px] font-bold text-ink">התפלגות לפי שירות</h2>
              <p className="mt-0.5 text-[12.5px] text-ink-soft">הזמנות שנפתחו החודש</p>
              {serviceMix.total > 0 ? (
                <>
                  <div className="mt-5 flex justify-center">
                    <DonutChart
                      segments={serviceMix.segments}
                      centerValue={`₪${Math.round(serviceMix.total / 1000)}k`}
                      centerLabel="סה״כ הזמנות"
                    />
                  </div>
                  <div className="mt-5 space-y-2.5">
                    {serviceMix.segments
                      .sort((a, b) => b.value - a.value)
                      .slice(0, 5)
                      .map((s) => (
                        <div key={s.key} className="flex items-center gap-2.5 text-[12.5px]">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                          <span className="flex-1 truncate text-ink-soft">{s.label}</span>
                          <span className="font-semibold text-ink">{formatILS(s.value)}</span>
                          <span className="w-9 text-left text-[11.5px] text-ink-faint">
                            {Math.round((s.value / serviceMix.total) * 100)}%
                          </span>
                        </div>
                      ))}
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-[13px] text-ink-faint">אין נתוני הזמנות החודש</div>
              )}
            </section>

            <section className="card p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-[20px] font-bold text-ink">פעילות אחרונה</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">מה קרה בסלון בימים האחרונים</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-ink-soft">
                  <Clock size={16} />
                </span>
              </div>
              <div className="relative mt-4 space-y-1">
                <div className="absolute bottom-4 right-[15px] top-4 w-px bg-line-soft" />
                {recentActivity.map((a) => {
                  const c = a.customerId ? state.customers.find((x) => x.id === a.customerId) : undefined;
                  const color = ACTIVITY_ICON_COLOR[a.type] ?? "#7d7276";
                  return (
                    <button
                      key={a.id}
                      onClick={() => c && navigate(`/customers/${c.id}`)}
                      className="group relative flex w-full items-start gap-3 rounded-[14px] px-1 py-2 text-right transition hover:bg-cream/70"
                    >
                      <span
                        className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-paper"
                        style={{ backgroundColor: `${color}1f`, color }}
                      >
                        {a.type === "payment" ? (
                          <Wallet size={14} />
                        ) : a.type === "order" ? (
                          <Sparkles size={14} />
                        ) : a.type === "appointment" ? (
                          <CalendarDays size={14} />
                        ) : a.type === "card" ? (
                          <ReceiptText size={14} />
                        ) : (
                          <UserPlus size={14} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 pt-0.5">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[13px] font-semibold text-ink">{a.title}</span>
                          <span className="shrink-0 text-[10.5px] text-ink-faint">{relativeTime(a.date)}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-ink-soft">{a.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        {/* עמודה צדדית */}
        <div className="space-y-5">
          {/* היומן של היום */}
          <section className="card overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
              <div>
                <h2 className="font-display text-[20px] font-bold text-ink">היום ביומן</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">
                  {todayAppointments.length} תורים · {formatDateHe(today, { year: false })}
                </p>
              </div>
              <button
                onClick={() => openModal({ type: "appointment", date: today })}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-cream transition hover:bg-plum"
                aria-label="קביעת תור להיום"
              >
                <Plus size={17} />
              </button>
            </div>
            <div className="px-3 pb-3">
              {todayAppointments.length === 0 && (
                <div className="px-3 py-8 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-ink-faint">
                    <CalendarDays size={20} />
                  </div>
                  <p className="text-[13px] font-semibold text-ink">אין תורים להיום</p>
                  <p className="mt-1 text-[12px] text-ink-faint">יום פנוי — אפשר לקבוע תור חדש.</p>
                </div>
              )}
              <div className="space-y-1">
                {todayAppointments.slice(0, 6).map((a) => {
                  const c = state.customers.find((x) => x.id === a.customerId);
                  const meta = SERVICE_META[a.service];
                  const statusMeta = APPOINTMENT_STATUS_META[a.status];
                  return (
                    <button
                      key={a.id}
                      onClick={() => openModal({ type: "appointment", appointmentId: a.id })}
                      className="group flex w-full items-stretch gap-3 rounded-[16px] px-2 py-2 text-right transition hover:bg-cream/80"
                    >
                      <div className="flex w-[46px] shrink-0 flex-col items-center justify-center rounded-[12px] bg-cream/80 py-1.5 transition group-hover:bg-white">
                        <span className="font-display text-[16px] font-bold leading-none text-ink">{a.time}</span>
                        <span className="mt-1 text-[10px] text-ink-faint">{a.duration}׳</span>
                      </div>
                      <div className="relative flex-1 border-r-2 pr-3" style={{ borderColor: meta.color }}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-ink">
                            {c ? fullName(c) : "לקוחה"}
                          </span>
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{ backgroundColor: statusMeta.soft, color: statusMeta.color }}
                          >
                            {a.status}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[12px] text-ink-soft">
                          {meta.label} · {a.stylist.split(" ")[0]}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {todayAppointments.length > 6 && (
                <Link
                  to="/calendar"
                  className="mt-1 flex items-center justify-center gap-1 rounded-xl py-2.5 text-[12.5px] font-semibold text-rose-dark transition hover:bg-rose-soft/60"
                >
                  עוד {todayAppointments.length - 6} תורים ביומן
                  <ArrowLeft size={14} />
                </Link>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-line-soft bg-[#fcf9f6] px-5 py-3">
              <div className="flex -space-x-1.5 space-x-reverse">
                {STYLISTS.map((s, i) => (
                  <span
                    key={s}
                    className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-paper text-[9.5px] font-bold"
                    style={{
                      background: ["#F6E3E5", "#F3EADB", "#E6EEE6"][i],
                      color: ["#6E3545", "#5B4321", "#2F4B3A"][i],
                    }}
                    title={s}
                  >
                    {s.split(" ").map((w) => w[0]).join("")}
                  </span>
                ))}
              </div>
              <Link to="/calendar" className="inline-flex items-center gap-1 text-[12px] font-semibold text-ink-soft hover:text-rose-dark">
                ליומן המלא
                <ArrowLeft size={13} />
              </Link>
            </div>
          </section>

          {/* יתרות לגבייה */}
          <section className="card overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
              <div>
                <h2 className="font-display text-[20px] font-bold text-ink">לגבייה</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">
                  {debtorList.length} יתרות פתוחות · {formatILS(receivables)}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-soft text-gold">
                <Wallet size={16} />
              </span>
            </div>
            <div className="divide-y divide-line-soft">
              {debtorList.slice(0, 4).map(({ customer, balance }) => (
                <div key={customer.id} className="flex items-center gap-3 px-5 py-3">
                  <Link
                    to={`/customers/${customer.id}`}
                    className="flex min-w-0 flex-1 items-center gap-2.5"
                  >
                    <Avatar firstName={customer.firstName} lastName={customer.lastName} tone={customer.avatarTone} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold text-ink">{fullName(customer)}</span>
                      <span className="block truncate text-[11.5px] text-ink-faint">{formatILS(balance)} פתוח</span>
                    </span>
                  </Link>
                  <button
                    onClick={() =>
                      window.open(
                        whatsappLink(
                          customer.phone,
                          `היי ${customer.firstName}, כאן ${BRAND.owner} מסלון ${BRAND.name}. תזכורת ידידותית לגבי יתרה פתוחה של ${formatILS(balance)}. נשמח לתאם תשלום נוח. תודה!`,
                        ),
                        "_blank",
                        "noopener",
                      )
                    }
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage transition hover:bg-sage hover:text-white"
                    aria-label={`שליחת תזכורת בוואטסאפ ל${fullName(customer)}`}
                    title="תזכורת בוואטסאפ"
                  >
                    <MessageCircle size={15} />
                  </button>
                  <button
                    onClick={() => openModal({ type: "payment", customerId: customer.id })}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-dark transition hover:bg-rose hover:text-white"
                    aria-label={`רישום תשלום עבור ${fullName(customer)}`}
                    title="רישום תשלום"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              ))}
              {debtorList.length === 0 && (
                <div className="px-5 py-8 text-center text-[13px] text-ink-faint">אין יתרות פתוחות — מעולה! 🎉</div>
              )}
            </div>
            {debtorList.length > 4 && (
              <Link
                to="/finance"
                className="flex items-center justify-center gap-1 border-t border-line-soft py-3 text-[12.5px] font-semibold text-rose-dark transition hover:bg-rose-soft/40"
              >
                לכל היתרות הפתוחות
                <ArrowLeft size={14} />
              </Link>
            )}
          </section>

          {/* כרטיסייה מהירה */}
          <section className="relative overflow-hidden rounded-[24px] border border-[#ead9c2] bg-gradient-to-br from-[#fbf4e8] via-[#f8efe0] to-[#f3e3ce] p-5">
            <div className="pointer-events-none absolute -left-8 -top-10 h-36 w-36 rounded-full bg-[#e7c79a]/45 blur-2xl" />
            <div className="relative flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#b4863f] text-white shadow-[0_10px_20px_-10px_rgba(180,134,63,0.9)]">
                <ReceiptText size={19} />
              </span>
              <div>
                <h3 className="font-display text-[18px] font-bold text-ink">הנפקת כרטיס מתנה</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
                  שוברי מתנה וכרטיסיות טיפולים — מתנה מושלמת לחגים, לימי הולדת ולכלות.
                </p>
              </div>
            </div>
            <div className="relative mt-4 flex items-center gap-2">
              <Button variant="primary" size="sm" onClick={() => openModal({ type: "gift-card" })}>
                <Plus size={15} />
                הנפקת כרטיס חדש
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate("/cards")}>
                ניהול כרטיסים
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
