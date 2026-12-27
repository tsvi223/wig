import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Cake,
  CheckCircle2,
  Clock,
  CreditCard,
  Droplets,
  FileText,
  Gem,
  Gift,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  NotebookPen,
  Palette,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  Ruler,
  Sparkles,
  StickyNote,
  UserRound,
  Wallet,
  Wrench,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import type { Activity, Payment, ServiceKey } from "../types";
import {
  ACTIVITY_ICON_COLOR,
  APPOINTMENT_STATUS_META,
  BRAND,
  CARD_BRAND_META,
  CUSTOMER_STATUS_META,
  ORDER_STATUS_META,
  SERVICE_META,
  WIG_STATUS_META,
} from "../lib/constants";
import {
  cn,
  formatDateHe,
  formatDateNumeric,
  formatILS,
  formatPhone,
  fullName,
  giftCardLabel,
  giftCardStatus,
  relativeDay,
  relativeTime,
  todayISO,
  whatsappLink,
} from "../lib/format";
import {
  customerBalance,
  customerNextAppointment,
  customerOrders,
  customerPaid,
  customerPayments,
  customerTotal,
  customerWigs,
  orderBalance,
  orderPaid,
} from "../lib/selectors";
import { Avatar, Button, EmptyState, Pill, ProgressBar } from "../components/ui";
import { WigIllustration } from "../components/WigIllustration";

const SERVICE_ICONS: Record<ServiceKey, typeof Sparkles> = {
  newWig: Sparkles,
  wash: Droplets,
  repair: Wrench,
  color: Palette,
  consultation: Ruler,
  event: Gem,
};

const ACTIVITY_ICONS: Record<Activity["type"], typeof Sparkles> = {
  payment: Wallet,
  order: Sparkles,
  appointment: CalendarDays,
  customer: UserRound,
  card: Gift,
  note: StickyNote,
  wig: Layers,
};

type TabKey = "overview" | "wigs" | "orders" | "payments" | "profile" | "notes";

const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "סקירה" },
  { key: "wigs", label: "פאות" },
  { key: "orders", label: "הזמנות וטיפולים" },
  { key: "payments", label: "תשלומים ויתרה" },
  { key: "profile", label: "מדידות והעדפות" },
  { key: "notes", label: "הערות ופעילות" },
];

export function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, openModal } = useApp();
  const [tab, setTab] = useState<TabKey>("overview");
  const today = todayISO();

  const customer = state.customers.find((c) => c.id === id);

  const data = useMemo(() => {
    if (!customer) return null;
    const orders = customerOrders(state, customer.id);
    const payments = customerPayments(state, customer.id);
    const wigs = customerWigs(state, customer.id);
    const appointments = state.appointments
      .filter((a) => a.customerId === customer.id)
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
    const upcoming = appointments
      .filter((a) => a.date >= today && a.status !== "בוטל" && a.status !== "הגיעה")
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    const past = appointments
      .filter((a) => a.date < today || a.status === "הגיעה")
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
    const giftCards = state.giftCards.filter((g) => g.customerId === customer.id);
    const savedCards = state.savedCards.filter((c) => c.customerId === customer.id);
    const activity = state.activity
      .filter((a) => a.customerId === customer.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    return {
      orders,
      payments,
      wigs,
      upcoming,
      past,
      giftCards,
      savedCards,
      activity,
      total: customerTotal(state, customer.id),
      paid: customerPaid(state, customer.id),
      balance: customerBalance(state, customer.id),
      nextAppointment: customerNextAppointment(state, customer.id, today),
      activeOrders: orders.filter((o) => !["נמסרה", "בוטלה"].includes(o.status)),
      lastOrder: orders.find((o) => o.status !== "בוטלה"),
    };
  }, [state, customer, today]);

  if (!customer || !data) {
    return (
      <div className="card">
        <EmptyState
          icon={<UserRound size={26} />}
          title="הלקוחה לא נמצאה"
          description="אולי הקישור השתבש או שהכרטיס נמחק. אפשר לחזור לרשימת הלקוחות ולבחור לקוחה אחרת."
          action={
            <Button variant="primary" onClick={() => navigate("/customers")}>
              חזרה ללקוחות
            </Button>
          }
        />
      </div>
    );
  }

  const statusMeta = CUSTOMER_STATUS_META[customer.status];
  const paidPct = data.total > 0 ? Math.min(100, Math.round((data.paid / data.total) * 100)) : 0;

  const tabCounts: Record<TabKey, number | undefined> = {
    overview: undefined,
    wigs: data.wigs.length,
    orders: data.orders.length,
    payments: data.payments.length,
    profile: undefined,
    notes: data.activity.length,
  };

  return (
    <div className="space-y-5">
      {/* ניווט חזרה */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-soft transition hover:text-rose-dark"
        >
          <ArrowRight size={15} />
          כל הלקוחות
        </Link>
        <span className="text-[12px] text-ink-faint">כרטיס לקוחה · {fullName(customer)}</span>
      </div>

      {/* כרטיס כותרת */}
      <section className="card overflow-hidden">
        <div className="relative h-24 overflow-hidden bg-gradient-to-l from-[#2e1e25] via-[#4a2e3a] to-[#7b4254] sm:h-28">
          <div className="pattern-arc absolute inset-0 opacity-70" />
          <div className="pointer-events-none absolute -left-10 -top-16 h-52 w-52 rounded-full bg-[#b4863f]/25 blur-2xl" />
          <div className="pointer-events-none absolute right-1/3 -top-20 h-52 w-52 rounded-full bg-[#d18a9c]/20 blur-3xl" />
          <div className="pattern-dots absolute inset-0 opacity-30" />
          <div className="absolute left-5 top-4 hidden items-center gap-2 text-[11.5px] font-medium text-[#e8d5cf] sm:flex">
            <span>לקוחה מאז {formatDateHe(customer.joinedAt, { year: true })}</span>
          </div>
        </div>

        <div className="relative px-5 pb-5 sm:px-7 sm:pb-6">
          <div className="-mt-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-end gap-4">
              <span className="rounded-full bg-paper p-1 shadow-[0_10px_28px_-12px_rgba(36,26,29,0.4)]">
                <Avatar firstName={customer.firstName} lastName={customer.lastName} tone={customer.avatarTone} size="xl" />
              </span>
              <div className="min-w-0 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-[27px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">
                    {fullName(customer)}
                  </h1>
                  <Pill color={statusMeta.color} bg={statusMeta.soft} dot>
                    {customer.status}
                  </Pill>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-soft">
                  <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 font-medium transition hover:text-rose-dark" dir="ltr">
                    <Phone size={13} className="text-ink-faint" />
                    {formatPhone(customer.phone)}
                  </a>
                  <a href={`mailto:${customer.email}`} className="inline-flex items-center gap-1.5 transition hover:text-rose-dark">
                    <Mail size={13} className="text-ink-faint" />
                    <span dir="ltr">{customer.email}</span>
                  </a>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={13} className="text-ink-faint" />
                    {customer.address || customer.city}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={() => openModal({ type: "payment", customerId: customer.id })}>
                <Wallet size={15} />
                רישום תשלום
              </Button>
              <Button variant="secondary" size="sm" onClick={() => openModal({ type: "appointment", customerId: customer.id })}>
                <CalendarPlus size={15} />
                קביעת תור
              </Button>
              <Button
                variant="secondary"
                size="icon-sm"
                onClick={() => openModal({ type: "customer-form", customerId: customer.id })}
                aria-label="עריכת כרטיס הלקוחה"
                title="עריכת כרטיס"
              >
                <Pencil size={15} />
              </Button>
              <a
                href={whatsappLink(
                  customer.phone,
                  `היי ${customer.firstName}, כאן ${BRAND.owner} מסלון ${BRAND.name}. מה שלומך?`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`שליחת הודעת וואטסאפ ל${fullName(customer)}`}
                title="וואטסאפ"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sage-soft text-sage transition hover:bg-sage hover:text-white"
              >
                <MessageCircle size={16} />
              </a>
            </div>
          </div>

          {customer.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {customer.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-line bg-cream px-2.5 py-1 text-[11.5px] font-medium text-ink-soft">
                  {tag}
                </span>
              ))}
              {customer.birthday && (
                <span className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1 text-[11.5px] font-medium text-ink-soft">
                  <Cake size={12} className="text-rose" />
                  יום הולדת {formatDateHe(customer.birthday, { year: false })}
                </span>
              )}
            </div>
          )}

          {/* מדדים מרכזיים */}
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-[18px] border border-line-soft bg-[#fcf9f6] p-4">
              <div className="flex items-center gap-2 text-[11.5px] font-medium text-ink-faint">
                <ReceiptText size={13} />
                סה״כ הזמנות
              </div>
              <div className="mt-1.5 font-display text-[22px] font-bold leading-none text-ink">{formatILS(data.total)}</div>
              <div className="mt-1.5 text-[11px] text-ink-faint">{data.orders.length} הזמנות בכרטיס</div>
            </div>
            <div className="rounded-[18px] border border-line-soft bg-[#fcf9f6] p-4">
              <div className="flex items-center gap-2 text-[11.5px] font-medium text-ink-faint">
                <CheckCircle2 size={13} />
                שולם עד כה
              </div>
              <div className="mt-1.5 font-display text-[22px] font-bold leading-none text-sage">{formatILS(data.paid)}</div>
              <div className="mt-2">
                <ProgressBar value={paidPct} color="#5e7f6b" />
              </div>
            </div>
            <div className="rounded-[18px] border border-line-soft bg-[#fcf9f6] p-4">
              <div className="flex items-center gap-2 text-[11.5px] font-medium text-ink-faint">
                <Wallet size={13} />
                יתרה פתוחה
              </div>
              <div className={cn("mt-1.5 font-display text-[22px] font-bold leading-none", data.balance > 0 ? "text-gold" : "text-sage")}>
                {formatILS(data.balance)}
              </div>
              <div className="mt-1.5 text-[11px] text-ink-faint">
                {data.balance > 0 ? "ממתינה לגבייה" : "אין יתרה פתוחה"}
              </div>
            </div>
            <div className="rounded-[18px] border border-line-soft bg-[#fcf9f6] p-4">
              <div className="flex items-center gap-2 text-[11.5px] font-medium text-ink-faint">
                <Layers size={13} />
                פאות בכרטיס
              </div>
              <div className="mt-1.5 font-display text-[22px] font-bold leading-none text-ink">{data.wigs.length}</div>
              <div className="mt-1.5 text-[11px] text-ink-faint">
                {data.activeOrders.length > 0 ? `${data.activeOrders.length} הזמנות פעילות` : "אין הזמנות פעילות"}
              </div>
            </div>
          </div>
        </div>

        {/* טאבים */}
        <div className="no-scrollbar overflow-x-auto border-t border-line-soft bg-[#fcf9f6] px-3 sm:px-5">
          <div className="flex min-w-max items-center gap-1">
            {TABS.map((t) => {
              const active = tab === t.key;
              const count = tabCounts[t.key];
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-3.5 text-[13px] font-semibold transition sm:px-4",
                    active ? "text-ink" : "text-ink-faint hover:text-ink-soft",
                  )}
                >
                  {t.label}
                  {typeof count === "number" && count > 0 && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                        active ? "bg-rose-soft text-rose-dark" : "bg-cream-deep text-ink-faint",
                      )}
                    >
                      {count}
                    </span>
                  )}
                  {active && <span className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-t-full bg-rose" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* תוכן הטאב */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            {/* התור הבא */}
            <section className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[21px] font-bold text-ink">התור הבא</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">המועד הקרוב של {customer.firstName} ביומן הסלון</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openModal({ type: "appointment", customerId: customer.id })}>
                  <CalendarPlus size={14} />
                  תור חדש
                </Button>
              </div>
              {data.nextAppointment ? (
                <button
                  type="button"
                  onClick={() => openModal({ type: "appointment", appointmentId: data.nextAppointment!.id })}
                  className="mt-4 flex w-full items-center gap-4 rounded-[20px] border border-line bg-gradient-to-l from-[#fcf7f4] to-white p-4 text-right transition hover:border-[#d9c6bc] hover:shadow-[0_16px_34px_-22px_rgba(36,26,29,0.35)]"
                >
                  <div
                    className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-[18px] text-white shadow-[0_12px_24px_-14px_rgba(36,26,29,0.5)]"
                    style={{ background: `linear-gradient(140deg, ${SERVICE_META[data.nextAppointment.service].color}, #2b1e24)` }}
                  >
                    <span className="text-[10px] font-semibold opacity-80">{relativeDay(data.nextAppointment.date)}</span>
                    <span className="font-display text-[22px] font-bold leading-none">{data.nextAppointment.time}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-bold text-ink">{SERVICE_META[data.nextAppointment.service].label}</span>
                      <Pill
                        color={APPOINTMENT_STATUS_META[data.nextAppointment.status].color}
                        bg={APPOINTMENT_STATUS_META[data.nextAppointment.status].soft}
                        dot
                      >
                        {data.nextAppointment.status}
                      </Pill>
                    </div>
                    <div className="mt-1 text-[12.5px] text-ink-soft">
                      {formatDateHe(data.nextAppointment.date, { year: true })} · {data.nextAppointment.duration} דקות · עם{" "}
                      {data.nextAppointment.stylist}
                    </div>
                    {data.nextAppointment.notes && (
                      <div className="mt-1.5 line-clamp-2 text-[12px] text-ink-faint">{data.nextAppointment.notes}</div>
                    )}
                  </div>
                  <span className="hidden shrink-0 text-[12px] font-semibold text-rose-dark sm:inline">לעריכת התור</span>
                </button>
              ) : (
                <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-[20px] border border-dashed border-line bg-[#fcf9f6] px-5 py-6 text-center sm:flex-row sm:text-right">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-cream text-ink-faint">
                      <CalendarDays size={19} />
                    </span>
                    <div>
                      <div className="text-[13.5px] font-semibold text-ink">אין תור עתידי קבוע</div>
                      <div className="text-[12px] text-ink-faint">כדאי לתאם תור הבא לפני שהלקוחה עוזבת את הסלון.</div>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => openModal({ type: "appointment", customerId: customer.id })}>
                    <Plus size={14} />
                    קביעת תור
                  </Button>
                </div>
              )}

              {data.upcoming.length > 1 && (
                <div className="mt-4 space-y-1.5">
                  {data.upcoming.slice(1, 4).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => openModal({ type: "appointment", appointmentId: a.id })}
                      className="flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-right transition hover:bg-cream/70"
                    >
                      <span className="w-[58px] shrink-0 rounded-[10px] bg-cream px-2 py-1 text-center text-[12px] font-bold text-ink">
                        {relativeDay(a.date)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
                        {SERVICE_META[a.service].label}
                      </span>
                      <span className="shrink-0 text-[12px] text-ink-faint">
                        {a.time} · {a.stylist.split(" ")[0]}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* הזמנות פעילות */}
            <section className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
                <div>
                  <h2 className="font-display text-[21px] font-bold text-ink">הזמנות וטיפולים</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">
                    {data.activeOrders.length > 0
                      ? `${data.activeOrders.length} הזמנות פעילות מתוך ${data.orders.length}`
                      : `סה״כ ${data.orders.length} הזמנות בכרטיס`}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openModal({ type: "order", customerId: customer.id })}>
                  <Plus size={14} />
                  הזמנה חדשה
                </Button>
              </div>
              {data.orders.length === 0 ? (
                <EmptyState
                  icon={<Sparkles size={24} />}
                  title="אין עדיין הזמנות"
                  description="פתחי הזמנה ראשונה עבור הלקוחה — טיפול, פאה חדשה או תיקון."
                  action={
                    <Button variant="primary" size="sm" onClick={() => openModal({ type: "order", customerId: customer.id })}>
                      <Plus size={14} />
                      פתיחת הזמנה
                    </Button>
                  }
                />
              ) : (
                <div className="divide-y divide-line-soft">
                  {(data.activeOrders.length > 0 ? data.activeOrders : data.orders).slice(0, 5).map((o) => {
                    const meta = SERVICE_META[o.service];
                    const Icon = SERVICE_ICONS[o.service];
                    const statusMetaO = ORDER_STATUS_META[o.status];
                    const paid = orderPaid(state, o.id);
                    const balance = orderBalance(state, o);
                    const overdue = o.dueDate < today && !["נמסרה", "בוטלה"].includes(o.status);
                    return (
                      <div key={o.id} className="table-row-hover flex flex-wrap items-center gap-3 px-5 py-3.5 sm:flex-nowrap sm:px-6">
                        <button
                          type="button"
                          onClick={() => openModal({ type: "order", orderId: o.id })}
                          className="flex min-w-0 flex-1 items-center gap-3 text-right"
                        >
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]"
                            style={{ backgroundColor: meta.soft, color: meta.color }}
                          >
                            <Icon size={17} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-[13.5px] font-semibold text-ink">{o.title}</span>
                              {o.rush && !["נמסרה", "בוטלה"].includes(o.status) && (
                                <span className="shrink-0 rounded-full bg-[#fbe9e4] px-2 py-0.5 text-[10px] font-bold text-[#b35a43]">דחוף</span>
                              )}
                            </span>
                            <span className="mt-0.5 block truncate text-[11.5px] text-ink-faint">
                              #{o.number} · {meta.short} · יעד {relativeDay(o.dueDate)} · {o.assignedTo.split(" ")[0]}
                            </span>
                          </span>
                        </button>
                        <Pill color={statusMetaO.color} bg={statusMetaO.soft} dot className="shrink-0">
                          {o.status}
                        </Pill>
                        <div className="w-[92px] shrink-0 text-left">
                          <div className="text-[13px] font-bold text-ink">{formatILS(o.price)}</div>
                          {balance > 0 ? (
                            <div className={cn("text-[11px] font-semibold", overdue ? "text-[#b35a43]" : "text-gold")}>
                              נותר {formatILS(balance)}
                            </div>
                          ) : (
                            <div className="text-[11px] text-sage">{o.price > 0 ? "שולם במלואו" : "ללא עלות"}</div>
                          )}
                        </div>
                        {balance > 0 && (
                          <button
                            type="button"
                            onClick={() => openModal({ type: "payment", customerId: customer.id, orderId: o.id })}
                            title="רישום תשלום להזמנה"
                            aria-label={`רישום תשלום עבור הזמנה ${o.number}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-dark transition hover:bg-rose hover:text-white"
                          >
                            <Plus size={15} />
                          </button>
                        )}
                        <span className="hidden w-[58px] shrink-0 text-left text-[11px] text-ink-faint sm:block">
                          {paid > 0 ? `שולם ${formatILS(paid)}` : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
              {data.orders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTab("orders")}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-line-soft py-3 text-[12.5px] font-semibold text-rose-dark transition hover:bg-rose-soft/40"
                >
                  لكل ההזמנות והטיפולים
                  <span aria-hidden>←</span>
                </button>
              )}
            </section>

            {/* פאות בכרטיס */}
            <section className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[21px] font-bold text-ink">הפאות של {customer.firstName}</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">פאות שרשומות בכרטיס הלקוחה</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openModal({ type: "wig", customerId: customer.id })}>
                  <Plus size={14} />
                  הוספת פאה
                </Button>
              </div>
              {data.wigs.length === 0 ? (
                <div className="mt-4 rounded-[20px] border border-dashed border-line bg-[#fcf9f6] px-5 py-7 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-ink-faint">
                    <Layers size={20} />
                  </div>
                  <p className="text-[13.5px] font-semibold text-ink">עדיין לא משויכות פאות ללקוחה</p>
                  <p className="mt-1 text-[12px] text-ink-faint">אפשר לשייך פאה מהמלאי או להוסיף פאה חדשה לכרטיס.</p>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {data.wigs.slice(0, 2).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => openModal({ type: "wig", wigId: w.id })}
                      className="flex items-center gap-3 rounded-[18px] border border-line-soft bg-[#fcf9f6] p-3 text-right transition hover:border-[#d9c6bc] hover:bg-white"
                    >
                      <span
                        className="flex h-[76px] w-[70px] shrink-0 items-center justify-center overflow-hidden rounded-[14px]"
                        style={{ background: `linear-gradient(160deg, ${w.colorHex}1c, #f7f2ec)` }}
                      >
                        <WigIllustration variant={w.artVariant} color={w.colorHex} className="h-[72px] w-[68px]" plain />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold text-ink">{w.model}</span>
                        <span className="mt-0.5 block text-[11.5px] text-ink-faint">
                          {w.code} · {w.colorName} · {w.length} ס״מ
                        </span>
                        <span className="mt-2 inline-block">
                          <Pill color={WIG_STATUS_META[w.status].color} bg={WIG_STATUS_META[w.status].soft} dot>
                            {w.status}
                          </Pill>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {data.wigs.length > 2 && (
                <button
                  type="button"
                  onClick={() => setTab("wigs")}
                  className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-rose-dark hover:text-rose"
                >
                  לכל {data.wigs.length} הפאות
                  <span aria-hidden>←</span>
                </button>
              )}
            </section>
          </div>

          {/* עמודת צד */}
          <div className="space-y-5">
            {/* סיכום תשלומים */}
            <section className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[20px] font-bold text-ink">מצב חשבון</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">יתרה ותשלומים אחרונים</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-soft text-gold">
                  <Wallet size={16} />
                </span>
              </div>
              <div className="mt-4 rounded-[18px] bg-gradient-to-bl from-[#2e1e25] to-[#4a2e3a] p-4 text-cream">
                <div className="text-[11.5px] text-[#d9c5c9]">יתרה פתוחה לתשלום</div>
                <div className="mt-1 font-display text-[30px] font-bold leading-none">{formatILS(data.balance)}</div>
                <div className="mt-3 flex items-center justify-between text-[11.5px] text-[#d9c5c9]">
                  <span>שולם {formatILS(data.paid)}</span>
                  <span>מתוך {formatILS(data.total)}</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-gradient-to-l from-[#e8c28d] to-[#d89aab]" style={{ width: `${paidPct}%` }} />
                </div>
              </div>
              {data.balance > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button variant="primary" size="sm" onClick={() => openModal({ type: "payment", customerId: customer.id })}>
                    <Wallet size={14} />
                    רישום תשלום
                  </Button>
                  <a
                    href={whatsappLink(
                      customer.phone,
                      `היי ${customer.firstName}, כאן ${BRAND.owner} מסלון ${BRAND.name}. תזכורת ידידותית לגבי יתרה פתוחה של ${formatILS(data.balance)}. נשמח לתאם תשלום נוח. תודה!`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-sage-soft px-3.5 text-[13px] font-semibold text-sage transition hover:bg-sage hover:text-white"
                  >
                    <MessageCircle size={14} />
                    תזכורת
                  </a>
                </div>
              )}
              {data.payments.length > 0 && (
                <div className="mt-4 space-y-1">
                  {data.payments.slice(0, 3).map((p) => (
                    <div key={p.id} className="flex items-center gap-3 rounded-[14px] px-2 py-2 transition hover:bg-cream/70">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage">
                        <CheckCircle2 size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-semibold text-ink">
                          {p.method}
                          {p.installments && p.installments > 1 ? ` · ${p.installments} תשלומים` : ""}
                        </div>
                        <div className="text-[11px] text-ink-faint">{formatDateHe(p.date, { year: false })}</div>
                      </div>
                      <div className="shrink-0 text-[13px] font-bold text-sage">{formatILS(p.amount)}</div>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setTab("payments")}
                className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-rose-dark hover:text-rose"
              >
                לכל התשלומים והיתרה
                <span aria-hidden>←</span>
              </button>
            </section>

            {/* העדפות ומדידות במבט מהיר */}
            <section className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[20px] font-bold text-ink">מדידות והעדפות</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">הכול במקום אחד לפני התאמת פאה</p>
                </div>
                <Button
                  variant="secondary"
                  size="icon-sm"
                  onClick={() => openModal({ type: "customer-form", customerId: customer.id })}
                  aria-label="עדכון מדידות והעדפות"
                  title="עדכון"
                >
                  <Pencil size={14} />
                </Button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {[
                  { label: "מידת פאה", value: customer.measurements.size || "—" },
                  { label: "היקף ראש", value: customer.measurements.circumference ? `${customer.measurements.circumference} ס״מ` : "—" },
                  { label: "צבע מועדף", value: customer.preferences.color || "—" },
                  { label: "אורך מועדף", value: customer.preferences.length || "—" },
                  { label: "מרקם", value: customer.preferences.texture || "—" },
                  { label: "צד פרידה", value: customer.preferences.partSide || "—" },
                ].map((item) => (
                  <div key={item.label} className="rounded-[14px] bg-[#fcf9f6] px-3 py-2.5">
                    <div className="text-[10.5px] font-medium text-ink-faint">{item.label}</div>
                    <div className="mt-0.5 truncate text-[13px] font-semibold text-ink">{item.value}</div>
                  </div>
                ))}
              </div>
              {customer.preferences.notes && (
                <p className="mt-3 rounded-[14px] border border-dashed border-line bg-white px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-soft">
                  <span className="font-semibold text-ink">העדפות נוספות: </span>
                  {customer.preferences.notes}
                </p>
              )}
              <button
                type="button"
                onClick={() => setTab("profile")}
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-rose-dark hover:text-rose"
              >
                לכרטיס המדידות המלא
                <span aria-hidden>←</span>
              </button>
            </section>

            {/* כרטיסים ושוברים */}
            <section className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[20px] font-bold text-ink">כרטיסים ושוברים</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">שוברי מתנה, כרטיסיות ואמצעי תשלום שמורים</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-soft text-rose-dark">
                  <CreditCard size={16} />
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {data.giftCards.length === 0 && data.savedCards.length === 0 && (
                  <div className="rounded-[16px] bg-[#fcf9f6] px-4 py-4 text-center text-[12.5px] text-ink-faint">
                    אין כרטיסים או שוברים משויכים ללקוחה.
                  </div>
                )}
                {data.giftCards.map((g) => {
                  const st = giftCardStatus(g);
                  const tone =
                    st === "פעיל" || st === "מומש חלקית"
                      ? { color: "#5E7F6B", soft: "#E8F0EA" }
                      : st === "מומש"
                        ? { color: "#7D7276", soft: "#F0ECEA" }
                        : { color: "#A84E4E", soft: "#F8E5E5" };
                  return (
                    <Link
                      key={g.id}
                      to={`/cards?card=${g.id}`}
                      className="flex items-center gap-3 rounded-[16px] border border-line-soft bg-[#fcf9f6] px-3 py-2.5 transition hover:border-[#d9c6bc] hover:bg-white"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-gold-soft text-gold">
                        {g.type === "gift" ? <Gift size={16} /> : <ReceiptText size={16} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">
                          {g.title} · {g.recipientName}
                        </span>
                        <span className="block truncate font-mono text-[10.5px] text-ink-faint" dir="ltr">
                          {g.code}
                        </span>
                      </span>
                      <span className="shrink-0 text-left">
                        <span className="block text-[12px] font-bold text-ink">{giftCardLabel(g)}</span>
                        <Pill color={tone.color} bg={tone.soft} className="mt-0.5 !px-2 !py-0.5 !text-[9.5px]">
                          {st}
                        </Pill>
                      </span>
                    </Link>
                  );
                })}
                {data.savedCards.map((card) => {
                  const brand = CARD_BRAND_META[card.brand];
                  return (
                    <div
                      key={card.id}
                      className="flex items-center gap-3 rounded-[16px] border border-line-soft bg-[#fcf9f6] px-3 py-2.5"
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] text-[9px] font-extrabold"
                        style={{ backgroundColor: brand.soft, color: brand.color }}
                      >
                        {brand.mark}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12.5px] font-semibold text-ink" dir="ltr">
                          •••• {card.last4}
                        </span>
                        <span className="block text-[11px] text-ink-faint">
                          תוקף {card.expiry}
                          {card.isDefault ? " · ברירת מחדל" : ""}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => openModal({ type: "payment", customerId: customer.id, cardId: card.id })}
                        className="shrink-0 rounded-full bg-rose-soft px-3 py-1.5 text-[11.5px] font-semibold text-rose-dark transition hover:bg-rose hover:text-white"
                      >
                        חיוב
                      </button>
                    </div>
                  );
                })}
              </div>
              <Link
                to="/cards"
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-rose-dark hover:text-rose"
              >
                ניהול כל הכרטיסים
                <span aria-hidden>←</span>
              </Link>
            </section>

            {/* הערות */}
            {customer.notes && (
              <section className="relative overflow-hidden rounded-[24px] border border-[#ead9c2] bg-gradient-to-br from-[#fbf4e8] via-[#f8efe0] to-[#f3e3ce] p-5">
                <div className="pointer-events-none absolute -left-8 -top-10 h-36 w-36 rounded-full bg-[#e7c79a]/45 blur-2xl" />
                <div className="relative flex items-center gap-2 text-[12px] font-bold text-[#7a5a2a]">
                  <StickyNote size={14} />
                  הערות אישיות
                </div>
                <p className="relative mt-2 text-[13px] leading-relaxed text-[#4b3a24]">{customer.notes}</p>
                <button
                  type="button"
                  onClick={() => openModal({ type: "customer-form", customerId: customer.id })}
                  className="relative mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#7a5a2a] hover:text-ink"
                >
                  <Pencil size={12.5} />
                  עדכון ההערות
                </button>
              </section>
            )}
          </div>
        </div>
      )}

      {tab === "wigs" && (
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[22px] font-bold text-ink">הפאות של {fullName(customer)}</h2>
              <p className="mt-0.5 text-[12.5px] text-ink-soft">
                {data.wigs.length > 0
                  ? `${data.wigs.length} פאות משויכות לכרטיס · שווי כולל ${formatILS(data.wigs.reduce((s, w) => s + w.price, 0))}`
                  : "אפשר לשייך פאה קיימת מהמלאי או להוסיף פאה חדשה."}
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => openModal({ type: "wig", customerId: customer.id })}>
              <Plus size={15} />
              הוספת פאה לכרטיס
            </Button>
          </div>

          {data.wigs.length === 0 ? (
            <EmptyState
              icon={<Layers size={26} />}
              title="אין פאות בכרטיס"
              description="כשתשויך פאה ללקוחה היא תופיע כאן עם כל הפרטים — דגם, גוון, מידת חבישה, סטטוס והזמנות קשורות."
              action={
                <Button variant="primary" onClick={() => openModal({ type: "wig", customerId: customer.id })}>
                  <Plus size={15} />
                  הוספת פאה
                </Button>
              }
            />
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.wigs.map((w) => {
                const statusMetaW = WIG_STATUS_META[w.status];
                const wigOrders = data.orders.filter((o) => o.wigId === w.id);
                return (
                  <article key={w.id} className="card-flat flex flex-col overflow-hidden">
                    <div
                      className="relative flex h-[180px] items-center justify-center"
                      style={{ background: `linear-gradient(160deg, ${w.colorHex}22 0%, #f7f2ec 70%)` }}
                    >
                      <WigIllustration variant={w.artVariant} color={w.colorHex} className="h-[168px] w-[168px] drop-shadow-sm" />
                      <div className="absolute right-3 top-3">
                        <Pill color={statusMetaW.color} bg={statusMetaW.soft} dot>
                          {w.status}
                        </Pill>
                      </div>
                      <span className="absolute left-3 top-3 rounded-full bg-white/75 px-2.5 py-1 font-mono text-[10.5px] font-bold text-ink-soft backdrop-blur" dir="ltr">
                        {w.code}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="text-[14.5px] font-bold text-ink">{w.model}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-soft">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: w.colorHex }} />
                          {w.colorName}
                        </span>
                        <span>{w.length} ס״מ</span>
                        <span>מידה {w.capSize}</span>
                        <span>{w.texture}</span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-[11.5px]">
                        <div className="rounded-[12px] bg-[#fcf9f6] px-3 py-2">
                          <span className="block text-[10px] text-ink-faint">סוג</span>
                          <span className="font-semibold text-ink">{w.type}</span>
                        </div>
                        <div className="rounded-[12px] bg-[#fcf9f6] px-3 py-2">
                          <span className="block text-[10px] text-ink-faint">בנייה</span>
                          <span className="font-semibold text-ink">{w.construction}</span>
                        </div>
                        <div className="rounded-[12px] bg-[#fcf9f6] px-3 py-2">
                          <span className="block text-[10px] text-ink-faint">שיער</span>
                          <span className="font-semibold text-ink">{w.hairType}</span>
                        </div>
                        <div className="rounded-[12px] bg-[#fcf9f6] px-3 py-2">
                          <span className="block text-[10px] text-ink-faint">ספק</span>
                          <span className="font-semibold text-ink">{w.vendor}</span>
                        </div>
                      </div>
                      {w.notes && (
                        <p className="mt-3 rounded-[12px] border border-dashed border-line px-3 py-2 text-[11.5px] leading-relaxed text-ink-soft">
                          {w.notes}
                        </p>
                      )}
                      {wigOrders.length > 0 && (
                        <div className="mt-3 text-[11.5px] text-ink-faint">
                          {wigOrders.length} הזמנות קשורות · אחרונה: {wigOrders[0].title}
                        </div>
                      )}
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openModal({ type: "wig", wigId: w.id })}>
                          <Pencil size={13} />
                          עריכת פאה
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openModal({ type: "order", customerId: customer.id, wigId: w.id })}
                        >
                          <Plus size={14} />
                          הזמנה לפאה
                        </Button>
                        <span className="mr-auto text-[12.5px] font-bold text-ink">{formatILS(w.price)}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === "orders" && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
            <div>
              <h2 className="font-display text-[22px] font-bold text-ink">הזמנות וטיפולים</h2>
              <p className="mt-0.5 text-[12.5px] text-ink-soft">
                {data.orders.length} הזמנות · סה״כ {formatILS(data.total)} · שולם {formatILS(data.paid)}
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => openModal({ type: "order", customerId: customer.id })}>
              <Plus size={15} />
              הזמנה חדשה
            </Button>
          </div>

          {data.orders.length === 0 ? (
            <EmptyState
              icon={<Sparkles size={26} />}
              title="אין עדיין הזמנות"
              description="פתחי הזמנה ראשונה עבור הלקוחה — פאה חדשה, חפיפה וסירוק, תיקון, צביעה או תור ייעוץ."
              action={
                <Button variant="primary" onClick={() => openModal({ type: "order", customerId: customer.id })}>
                  <Plus size={15} />
                  פתיחת הזמנה
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-line-soft border-t border-line-soft">
              {data.orders.map((o) => {
                const meta = SERVICE_META[o.service];
                const Icon = SERVICE_ICONS[o.service];
                const statusMetaO = ORDER_STATUS_META[o.status];
                const paid = orderPaid(state, o.id);
                const balance = orderBalance(state, o);
                const overdue = o.dueDate < today && !["נמסרה", "בוטלה"].includes(o.status);
                return (
                  <div key={o.id} className="table-row-hover flex flex-col gap-3 px-5 py-4 sm:px-6 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"
                        style={{ backgroundColor: meta.soft, color: meta.color }}
                      >
                        <Icon size={19} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-semibold text-ink">{o.title}</span>
                          {o.rush && !["נמסרה", "בוטלה"].includes(o.status) && (
                            <span className="rounded-full bg-[#fbe9e4] px-2 py-0.5 text-[10px] font-bold text-[#b35a43]">דחוף</span>
                          )}
                          <Pill color={statusMetaO.color} bg={statusMetaO.soft} dot>
                            {o.status}
                          </Pill>
                        </div>
                        <div className="mt-1 text-[12px] text-ink-faint">
                          #{o.number} · {meta.short} · נפתחה {relativeDay(o.createdAt)} · יעד{" "}
                          <span className={cn(overdue && "font-semibold text-[#b35a43]")}>{relativeDay(o.dueDate)}</span> · {o.assignedTo}
                        </div>
                        {o.description && (
                          <p className="mt-1.5 line-clamp-2 max-w-2xl text-[12.5px] leading-relaxed text-ink-soft">{o.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-4 pr-[52px] lg:justify-end lg:pr-0">
                      <div className="text-left">
                        <div className="text-[14px] font-bold text-ink">{formatILS(o.price)}</div>
                        <div className="mt-0.5 text-[11.5px] text-ink-faint">
                          {o.status === "בוטלה" ? "בוטלה" : balance > 0 ? `שולם ${formatILS(paid)} · נותר ${formatILS(balance)}` : "שולם במלואו"}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {balance > 0 && (
                          <Button
                            variant="soft"
                            size="icon-sm"
                            onClick={() => openModal({ type: "payment", customerId: customer.id, orderId: o.id })}
                            aria-label={`רישום תשלום עבור הזמנה ${o.number}`}
                            title="רישום תשלום"
                          >
                            <Wallet size={15} />
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="icon-sm"
                          onClick={() => openModal({ type: "order", orderId: o.id })}
                          aria-label={`עריכת הזמנה ${o.number}`}
                          title="עריכת הזמנה"
                        >
                          <Pencil size={14} />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === "payments" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="card p-5">
              <div className="flex items-center gap-2 text-[12px] font-medium text-ink-soft">
                <ReceiptText size={14} />
                סה״כ לחיוב
              </div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{formatILS(data.total)}</div>
              <div className="mt-2 text-[11.5px] text-ink-faint">כל ההזמנות שאינן מבוטלות</div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-2 text-[12px] font-medium text-ink-soft">
                <CheckCircle2 size={14} />
                שולם עד כה
              </div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-sage">{formatILS(data.paid)}</div>
              <div className="mt-3">
                <ProgressBar value={paidPct} color="#5e7f6b" />
              </div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-2 text-[12px] font-medium text-ink-soft">
                <Wallet size={14} />
                יתרה פתוחה
              </div>
              <div className={cn("mt-2 font-display text-[30px] font-bold leading-none", data.balance > 0 ? "text-gold" : "text-sage")}>
                {formatILS(data.balance)}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11.5px] text-ink-faint">
                  {data.activeOrders.filter((o) => orderBalance(state, o) > 0).length} הזמנות עם יתרה
                </span>
                <Button variant="soft" size="xs" onClick={() => openModal({ type: "payment", customerId: customer.id })}>
                  <Plus size={13} />
                  תשלום
                </Button>
              </div>
            </div>
          </div>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
              <div>
                <h2 className="font-display text-[22px] font-bold text-ink">היסטוריית תשלומים</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">{data.payments.length} תשלומים רשומים בכרטיס</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => openModal({ type: "payment", customerId: customer.id })}>
                <Plus size={15} />
                רישום תשלום
              </Button>
            </div>
            {data.payments.length === 0 ? (
              <EmptyState
                icon={<Wallet size={26} />}
                title="אין עדיין תשלומים"
                description="כשתרשי תשלום עבור הלקוחה הוא יופיע כאן ויתקזז מהיתרה הפתוחה."
                action={
                  <Button variant="primary" onClick={() => openModal({ type: "payment", customerId: customer.id })}>
                    <Plus size={15} />
                    רישום תשלום
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-line-soft border-t border-line-soft">
                {data.payments.map((p: Payment) => {
                  const order = p.orderId ? state.orders.find((o) => o.id === p.orderId) : undefined;
                  const card = p.cardId ? state.savedCards.find((c) => c.id === p.cardId) : undefined;
                  return (
                    <div key={p.id} className="table-row-hover flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6">
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]",
                          p.status === "ממתין"
                            ? "bg-gold-soft text-gold"
                            : p.method === "שובר מתנה"
                              ? "bg-rose-soft text-rose-dark"
                              : "bg-sage-soft text-sage",
                        )}
                      >
                        {p.method === "שובר מתנה" ? <Gift size={17} /> : <Wallet size={17} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-semibold text-ink">{formatILS(p.amount)}</span>
                          <span className="text-[12.5px] text-ink-soft">
                            · {p.method}
                            {p.installments && p.installments > 1 ? ` (${p.installments} תשלומים)` : ""}
                            {p.method === "כרטיס אשראי" && (p.cardLast4 || card)
                              ? ` •••• ${p.cardLast4 ?? card?.last4}`
                              : ""}
                          </span>
                          {p.status !== "שולם" && (
                            <Pill color="#9A7434" bg="#F5ECDC" dot>
                              {p.status}
                            </Pill>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-ink-faint">
                          {formatDateNumeric(p.date)}
                          {order ? ` · הזמנה #${order.number} — ${order.title}` : " · ללא שיוך להזמנה"}
                          {p.reference ? ` · אסמכתא ${p.reference}` : ""}
                        </div>
                        {p.note && <div className="mt-0.5 text-[11.5px] text-ink-soft">{p.note}</div>}
                      </div>
                      <div className="shrink-0 text-[11.5px] text-ink-faint">{relativeDay(p.date)}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "profile" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] font-bold text-ink">מדידות ראש</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">
                  נמדדו לאחרונה בכרטיס הלקוחה · מידת פאה מומלצת:{" "}
                  <span className="font-bold text-ink">{customer.measurements.size || "—"}</span>
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => openModal({ type: "customer-form", customerId: customer.id })}>
                <Pencil size={14} />
                עדכון מדידות
              </Button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "היקף ראש", value: customer.measurements.circumference, hint: "סביב המצח והעורף" },
                { label: "קדמה לעורף", value: customer.measurements.frontToNape, hint: "מקו השיער לקצה העורף" },
                { label: "אוזן לאוזן", value: customer.measurements.earToEar, hint: "מעל הראש" },
                { label: "עורף", value: customer.measurements.nape, hint: "רוחב שקע העורף" },
              ].map((m) => (
                <div key={m.label} className="relative overflow-hidden rounded-[20px] border border-line-soft bg-[#fcf9f6] p-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-rose-soft text-rose-dark">
                    <Ruler size={16} />
                  </div>
                  <div className="mt-3 text-[11.5px] font-medium text-ink-faint">{m.label}</div>
                  <div className="mt-0.5 font-display text-[26px] font-bold leading-none text-ink">
                    {m.value || "—"}
                    {m.value && <span className="mr-1 text-[12px] font-semibold text-ink-soft">ס״מ</span>}
                  </div>
                  <div className="mt-1.5 text-[10.5px] text-ink-faint">{m.hint}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-gradient-to-l from-[#2e1e25] to-[#4a2e3a] px-5 py-4 text-cream">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/10 text-[#f3d7a8]">
                  <Ruler size={19} />
                </span>
                <div>
                  <div className="text-[11.5px] text-[#d9c5c9]">מידת חבישה מומלצת</div>
                  <div className="text-[15px] font-bold">מידה {customer.measurements.size || "—"}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[12px] text-[#d9c5c9]">
                <Clock size={13} />
                עודכן בכרטיס הלקוחה
              </div>
            </div>

            <div className="mt-5 rounded-[18px] border border-dashed border-line bg-white px-4 py-3.5">
              <div className="flex items-center gap-2 text-[12px] font-bold text-ink">
                <FileText size={14} className="text-rose-dark" />
                כללי מדידה מהירים
              </div>
              <ul className="mt-2 space-y-1 text-[12px] leading-relaxed text-ink-soft">
                <li>• למדוד כשהשיער אסוף וצמוד לראש, עם סרט מדידה רך ולא מתוח.</li>
                <li>• היקף ראש בין 54–56 ס״מ לרוב מתאים למידה M; חריגה מעל 57 ס״מ — מידה L או מידה אישית.</li>
                <li>• בפאות לייס פרונט כדאי להשאיר מרווח של חצי ס״מ לנוחות לאורך היום.</li>
              </ul>
            </div>
          </section>

          <div className="space-y-5">
            <section className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[22px] font-bold text-ink">העדפות אישיות</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-soft">מה שהיא אוהבת — לפני כל התאמה או הזמנה</p>
                </div>
                <Button
                  variant="secondary"
                  size="icon-sm"
                  onClick={() => openModal({ type: "customer-form", customerId: customer.id })}
                  aria-label="עדכון העדפות"
                  title="עדכון העדפות"
                >
                  <Pencil size={14} />
                </Button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  { label: "צבע מועדף", value: customer.preferences.color, icon: Palette },
                  { label: "אורך מועדף", value: customer.preferences.length, icon: Ruler },
                  { label: "מרקם", value: customer.preferences.texture, icon: Sparkles },
                  { label: "צד פרידה", value: customer.preferences.partSide, icon: UserRound },
                ].map((p) => {
                  const Icon = p.icon;
                  return (
                    <div key={p.label} className="rounded-[16px] border border-line-soft bg-[#fcf9f6] px-3.5 py-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-faint">
                        <Icon size={12} />
                        {p.label}
                      </div>
                      <div className="mt-1 text-[14px] font-bold text-ink">{p.value || "—"}</div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 rounded-[16px] border border-line-soft bg-[#fcf9f6] px-3.5 py-3">
                <div className="text-[11px] font-medium text-ink-faint">העדפות נוספות</div>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{customer.preferences.notes || "לא הוזנו העדפות נוספות."}</p>
              </div>
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-[20px] font-bold text-ink">פרטי קשר וחשבון</h2>
              <dl className="mt-4 space-y-3 text-[13px]">
                {[
                  { label: "טלפון", value: formatPhone(customer.phone), dir: "ltr" as const },
                  { label: "אימייל", value: customer.email || "—", dir: "ltr" as const },
                  { label: "כתובת", value: customer.address || "—" },
                  { label: "עיר", value: customer.city || "—" },
                  { label: "יום הולדת", value: customer.birthday ? formatDateHe(customer.birthday, { year: false }) : "—" },
                  { label: "לקוחה מאז", value: formatDateHe(customer.joinedAt, { year: true }) },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-4 border-b border-line-soft pb-3 last:border-0 last:pb-0">
                    <dt className="shrink-0 text-ink-faint">{row.label}</dt>
                    <dd className="min-w-0 truncate font-semibold text-ink" dir={row.dir}>
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      )}

      {tab === "notes" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)]">
          <section className="relative h-fit overflow-hidden rounded-[24px] border border-[#ead9c2] bg-gradient-to-br from-[#fbf4e8] via-[#f8efe0] to-[#f3e3ce] p-5 sm:p-6">
            <div className="pointer-events-none absolute -left-10 -top-12 h-40 w-40 rounded-full bg-[#e7c79a]/45 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-[12px] font-bold text-[#7a5a2a]">
                <StickyNote size={15} />
                הערות אישיות
              </div>
              <button
                type="button"
                onClick={() => openModal({ type: "customer-form", customerId: customer.id })}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1.5 text-[11.5px] font-semibold text-[#7a5a2a] transition hover:bg-white"
              >
                <Pencil size={12} />
                עריכה
              </button>
            </div>
            <p className="relative mt-4 whitespace-pre-line text-[14px] leading-relaxed text-[#4b3a24]">
              {customer.notes || "עדיין לא הוזנו הערות אישיות עבור הלקוחה. אפשר להוסיף העדפות, רגישויות, בקשות מיוחדות או כל דבר שחשוב לזכור."}
            </p>

            <div className="relative mt-5 grid grid-cols-2 gap-2.5">
              <div className="rounded-[14px] bg-white/55 px-3.5 py-2.5">
                <div className="text-[10.5px] font-medium text-[#7a5a2a]/80">סטטוס</div>
                <div className="mt-0.5 text-[13px] font-bold text-[#4b3a24]">{customer.status}</div>
              </div>
              <div className="rounded-[14px] bg-white/55 px-3.5 py-2.5">
                <div className="text-[10.5px] font-medium text-[#7a5a2a]/80">תגיות</div>
                <div className="mt-0.5 truncate text-[13px] font-bold text-[#4b3a24]">
                  {customer.tags.length > 0 ? customer.tags.join(" · ") : "—"}
                </div>
              </div>
            </div>

            <div className="relative mt-4 flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={() => openModal({ type: "customer-form", customerId: customer.id })}>
                <NotebookPen size={14} />
                עדכון ההערות והתגיות
              </Button>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] font-bold text-ink">פעילות אחרונה</h2>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">כל מה שקרה בכרטיס של {customer.firstName}</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-ink-soft">
                <Clock size={16} />
              </span>
            </div>

            {data.activity.length === 0 ? (
              <EmptyState
                icon={<Clock size={24} />}
                title="אין פעילות מתועדת"
                description="פעולות חדשות — תשלומים, הזמנות, תורים וכרטיסים — יתועדו כאן אוטומטית."
              />
            ) : (
              <div className="relative mt-5 space-y-1">
                <div className="absolute bottom-4 right-[17px] top-4 w-px bg-line-soft" />
                {data.activity.map((a) => {
                  const Icon = ACTIVITY_ICONS[a.type] ?? Sparkles;
                  const color = ACTIVITY_ICON_COLOR[a.type] ?? "#7d7276";
                  return (
                    <div key={a.id} className="relative flex items-start gap-3 rounded-[14px] px-1 py-2.5">
                      <span
                        className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-paper"
                        style={{ backgroundColor: `${color}1f`, color }}
                      >
                        <Icon size={15} />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-ink">{a.title}</span>
                          <span className="shrink-0 text-[10.5px] text-ink-faint">{relativeTime(a.date)}</span>
                        </div>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-soft">{a.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
