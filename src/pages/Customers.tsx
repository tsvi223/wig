import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Crown,
  LayoutGrid,
  List,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  UserPlus,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import type { Customer, CustomerStatus } from "../types";
import { BRAND, CUSTOMER_STATUSES, CUSTOMER_STATUS_META, SERVICE_META } from "../lib/constants";
import {
  cn,
  formatILS,
  formatPhone,
  fullName,
  relativeDay,
  todayISO,
  whatsappLink,
} from "../lib/format";
import {
  customerBalance,
  customerNextAppointment,
  customerOrders,
  customerWigs,
  totalReceivables,
} from "../lib/selectors";
import { Avatar, Button, EmptyState, Input, Pill, Segmented, Select } from "../components/ui";

type StatusFilter = "הכל" | CustomerStatus;
type SortKey = "name" | "balance" | "recent";
type ViewMode = "grid" | "list";

function ReminderButton({ customer, balance }: { customer: Customer; balance: number }) {
  return (
    <a
      href={whatsappLink(
        customer.phone,
        `היי ${customer.firstName}, כאן ${BRAND.owner} מסלון ${BRAND.name}. תזכורת ידידותית לגבי יתרה פתוחה של ${formatILS(balance)}. נשמח לתאם תשלום נוח. תודה!`,
      )}
      target="_blank"
      rel="noopener noreferrer"
      title="תזכורת תשלום בוואטסאפ"
      aria-label={`שליחת תזכורת בוואטסאפ ל${fullName(customer)}`}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-soft text-sage transition hover:bg-sage hover:text-white"
    >
      <MessageCircle size={16} />
    </a>
  );
}

export function Customers() {
  const { state, openModal } = useApp();
  const today = todayISO();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("הכל");
  const [sort, setSort] = useState<SortKey>("name");
  const [view, setView] = useState<ViewMode>("grid");

  const rows = useMemo(() => {
    return state.customers.map((customer) => {
      const orders = customerOrders(state, customer.id);
      const wigs = customerWigs(state, customer.id);
      const balance = customerBalance(state, customer.id);
      const nextAppointment = customerNextAppointment(state, customer.id, today);
      const lastOrder = orders.find((o) => o.status !== "בוטלה");
      return { customer, ordersCount: orders.length, wigsCount: wigs.length, balance, nextAppointment, lastOrder };
    });
  }, [state, today]);

  const summary = useMemo(() => {
    const monthPrefix = today.slice(0, 7);
    return {
      total: state.customers.length,
      active: state.customers.filter((c) => c.status === "VIP" || c.status === "פעילה").length,
      newThisMonth: state.customers.filter((c) => c.joinedAt.startsWith(monthPrefix)).length,
      receivables: totalReceivables(state),
      debtors: rows.filter((r) => r.balance > 0).length,
    };
  }, [state, rows, today]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = { הכל: state.customers.length, VIP: 0, פעילה: 0, חדשה: 0, "לא פעילה": 0 };
    state.customers.forEach((c) => {
      counts[c.status] += 1;
    });
    return counts;
  }, [state.customers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    const collator = new Intl.Collator("he");
    return rows
      .filter((r) => {
        if (status !== "הכל" && r.customer.status !== status) return false;
        if (!q) return true;
        const c = r.customer;
        const haystack = [c.firstName, c.lastName, `${c.firstName} ${c.lastName}`, c.city, c.email, c.phone, ...c.tags]
          .join(" ")
          .toLowerCase();
        if (haystack.includes(q)) return true;
        if (qDigits.length >= 2 && c.phone.replace(/\D/g, "").includes(qDigits)) return true;
        return false;
      })
      .sort((a, b) => {
        if (sort === "balance") return b.balance - a.balance || collator.compare(fullName(a.customer), fullName(b.customer));
        if (sort === "recent") return b.customer.joinedAt.localeCompare(a.customer.joinedAt);
        return collator.compare(fullName(a.customer), fullName(b.customer));
      });
  }, [rows, query, status, sort]);

  return (
    <div className="space-y-6">
      {/* כותרת */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-rose-soft/80 px-3 py-1 text-[11.5px] font-bold text-rose-dark">
            <UsersRound size={12} />
            מאגר הלקוחות
          </div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]">
            הלקוחות של הסלון
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            כל המידע על כל לקוחה בכרטיס אחד — מדידות, העדפות, פאות, הזמנות, תשלומים והיסטוריית טיפולים.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => openModal({ type: "customer-form" })}>
            <UserPlus size={16} />
            לקוחה חדשה
          </Button>
        </div>
      </div>

      {/* מדדים */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-rose-soft text-rose-dark">
            <UsersRound size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">סה״כ לקוחות</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{summary.total}</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-sage-soft text-sage">
            <Crown size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">VIP ופעילות</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{summary.active}</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#E8F0F6] text-[#5C7B98]">
            <UserPlus size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">חדשות החודש</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{summary.newThisMonth}</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gold-soft text-gold">
            <Wallet size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">יתרות לגבייה</div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[26px] font-bold leading-tight text-ink">{formatILS(summary.receivables)}</span>
              <span className="hidden text-[11.5px] text-ink-faint sm:inline">{summary.debtors} לקוחות</span>
            </div>
          </div>
        </div>
      </div>

      {/* סרגל חיפוש וסינון */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-[360px]">
            <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש לפי שם, טלפון, עיר או תגית…"
              className="pr-10"
              aria-label="חיפוש לקוחות"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="no-scrollbar -mx-1 max-w-full overflow-x-auto px-1">
              <Segmented<StatusFilter>
                value={status}
                onChange={setStatus}
                size="sm"
                options={[
                  { value: "הכל", label: "הכל", count: statusCounts["הכל"] },
                  ...CUSTOMER_STATUSES.map((s) => ({ value: s, label: s, count: statusCounts[s] })),
                ]}
              />
            </div>
            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="!h-9 w-auto min-w-[132px] !rounded-xl !text-[12.5px]"
              aria-label="מיון"
            >
              <option value="name">מיון לפי שם</option>
              <option value="balance">יתרה פתוחה (גבוה לנמוך)</option>
              <option value="recent">הצטרפו לאחרונה</option>
            </Select>
            <div className="flex items-center rounded-xl border border-line bg-[#f3ede7] p-1">
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="תצוגת כרטיסים"
                className={cn(
                  "flex h-7 w-8 items-center justify-center rounded-[9px] transition",
                  view === "grid" ? "bg-paper text-ink shadow-sm" : "text-ink-faint hover:text-ink",
                )}
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-label="תצוגת רשימה"
                className={cn(
                  "flex h-7 w-8 items-center justify-center rounded-[9px] transition",
                  view === "list" ? "bg-paper text-ink shadow-sm" : "text-ink-faint hover:text-ink",
                )}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>
        {(query || status !== "הכל") && (
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-3 text-[12.5px] text-ink-soft">
            <span>
              נמצאו <span className="font-bold text-ink">{filtered.length}</span> לקוחות
              {status !== "הכל" ? ` בסטטוס ״${status}״` : ""}
              {query ? ` עבור ״${query}״` : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStatus("הכל");
              }}
              className="font-semibold text-rose-dark transition hover:text-rose"
            >
              ניקוי סינון
            </button>
          </div>
        )}
      </div>

      {/* תוצאות */}
      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<UsersRound size={26} />}
            title="לא נמצאו לקוחות"
            description={
              state.customers.length === 0
                ? "עדיין אין לקוחות במערכת. פתחי כרטיס ללקוחה הראשונה שלך."
                : "אפשר לנסות חיפוש אחר או לנקות את הסינון."
            }
            action={
              query || status !== "הכל" ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setStatus("הכל");
                  }}
                >
                  ניקוי סינון
                </Button>
              ) : (
                <Button variant="primary" onClick={() => openModal({ type: "customer-form" })}>
                  <UserPlus size={16} />
                  לקוחה חדשה
                </Button>
              )
            }
          />
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map(({ customer, balance, wigsCount, ordersCount, nextAppointment }) => {
            const statusMeta = CUSTOMER_STATUS_META[customer.status];
            return (
              <article key={customer.id} className="card group relative flex flex-col overflow-hidden">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-60"
                  style={{
                    background:
                      customer.status === "VIP"
                        ? "linear-gradient(180deg, #f7efe0 0%, rgba(255,253,251,0) 100%)"
                        : customer.status === "חדשה"
                          ? "linear-gradient(180deg, #f8e8ed 0%, rgba(255,253,251,0) 100%)"
                          : "linear-gradient(180deg, #f3ede7 0%, rgba(255,253,251,0) 100%)",
                  }}
                />
                <div className="relative flex items-start gap-3.5 p-5">
                  <Avatar firstName={customer.firstName} lastName={customer.lastName} tone={customer.avatarTone} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/customers/${customer.id}`}
                        className="font-display truncate text-[19px] font-bold text-ink transition hover:text-rose-dark"
                      >
                        {fullName(customer)}
                      </Link>
                      <Pill color={statusMeta.color} bg={statusMeta.soft} dot>
                        {customer.status}
                      </Pill>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-soft">
                      <span className="inline-flex items-center gap-1" dir="ltr">
                        <Phone size={12.5} className="text-ink-faint" />
                        {formatPhone(customer.phone)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12.5} className="text-ink-faint" />
                        {customer.city}
                      </span>
                    </div>
                  </div>
                  {balance > 0 && (
                    <button
                      type="button"
                      onClick={() => openModal({ type: "payment", customerId: customer.id })}
                      className="shrink-0 rounded-[14px] bg-gold-soft px-3 py-2 text-left transition hover:bg-[#f1e3c8]"
                      title="רישום תשלום"
                    >
                      <span className="block text-[10px] font-semibold text-gold">יתרה פתוחה</span>
                      <span className="block font-display text-[17px] font-bold leading-tight text-ink">{formatILS(balance)}</span>
                    </button>
                  )}
                </div>

                {customer.tags.length > 0 && (
                  <div className="relative flex flex-wrap gap-1.5 px-5">
                    {customer.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-medium text-ink-soft">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="relative mt-4 grid grid-cols-3 gap-px border-y border-line-soft bg-line-soft">
                  <div className="bg-paper px-4 py-3 text-center">
                    <div className="text-[10.5px] font-medium text-ink-faint">פאות</div>
                    <div className="mt-0.5 text-[15px] font-bold text-ink">{wigsCount}</div>
                  </div>
                  <div className="bg-paper px-4 py-3 text-center">
                    <div className="text-[10.5px] font-medium text-ink-faint">הזמנות</div>
                    <div className="mt-0.5 text-[15px] font-bold text-ink">{ordersCount}</div>
                  </div>
                  <div className="bg-paper px-4 py-3 text-center">
                    <div className="text-[10.5px] font-medium text-ink-faint">יתרה</div>
                    <div className={cn("mt-0.5 text-[15px] font-bold", balance > 0 ? "text-gold" : "text-sage")}>
                      {balance > 0 ? formatILS(balance) : "מאופסת"}
                    </div>
                  </div>
                </div>

                <div className="relative flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="flex items-center gap-2 text-[12px] text-ink-soft">
                    <CalendarDays size={13.5} className="shrink-0 text-ink-faint" />
                    {nextAppointment ? (
                      <span className="truncate">
                        תור הבא: <span className="font-semibold text-ink">{relativeDay(nextAppointment.date)}</span> ·{" "}
                        {nextAppointment.time} · {SERVICE_META[nextAppointment.service].short}
                      </span>
                    ) : (
                      <span className="text-ink-faint">אין תור עתידי קבוע</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/customers/${customer.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-[12.5px] font-semibold text-cream transition hover:bg-plum"
                    >
                      כרטיס מלא
                      <ArrowLeft size={14} />
                    </Link>
                    <div className="flex items-center gap-1.5">
                      {balance > 0 && <ReminderButton customer={customer} balance={balance} />}
                      <a
                        href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}
                        title="התקשרות"
                        aria-label={`התקשרות אל ${fullName(customer)}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-ink-soft transition hover:bg-cream-deep hover:text-ink"
                      >
                        <Phone size={15} />
                      </a>
                      <button
                        type="button"
                        onClick={() => openModal({ type: "payment", customerId: customer.id })}
                        title="רישום תשלום"
                        aria-label={`רישום תשלום עבור ${fullName(customer)}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-soft text-rose-dark transition hover:bg-rose hover:text-white"
                      >
                        <Wallet size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden border-b border-line-soft bg-[#fcf9f6] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-faint md:grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_100px_110px_120px_150px] md:items-center md:gap-3">
            <span>לקוחה</span>
            <span>יצירת קשר</span>
            <span className="text-center">פאות</span>
            <span className="text-center">הזמנות</span>
            <span className="text-center">יתרה</span>
            <span className="text-left">פעולות</span>
          </div>
          <div className="divide-y divide-line-soft">
            {filtered.map(({ customer, balance, wigsCount, ordersCount, nextAppointment }) => {
              const statusMeta = CUSTOMER_STATUS_META[customer.status];
              return (
                <div
                  key={customer.id}
                  className="table-row-hover flex flex-wrap items-center gap-3 px-5 py-4 md:grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_100px_110px_120px_150px]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3 md:flex-none">
                    <Avatar firstName={customer.firstName} lastName={customer.lastName} tone={customer.avatarTone} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/customers/${customer.id}`}
                          className="truncate text-[14px] font-semibold text-ink transition hover:text-rose-dark"
                        >
                          {fullName(customer)}
                        </Link>
                        <Pill color={statusMeta.color} bg={statusMeta.soft} dot>
                          {customer.status}
                        </Pill>
                      </div>
                      <div className="mt-0.5 truncate text-[12px] text-ink-faint">
                        {customer.city}
                        {nextAppointment ? ` · תור ${relativeDay(nextAppointment.date)} ${nextAppointment.time}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="min-w-0 text-[12.5px] text-ink-soft">
                    <span className="block font-medium text-ink" dir="ltr">
                      {formatPhone(customer.phone)}
                    </span>
                    <span className="block truncate text-[11.5px] text-ink-faint">{customer.email}</span>
                  </div>
                  <div className="w-[60px] text-center text-[13.5px] font-semibold text-ink md:w-auto">{wigsCount}</div>
                  <div className="w-[60px] text-center text-[13.5px] font-semibold text-ink md:w-auto">{ordersCount}</div>
                  <div className={cn("w-[84px] text-center text-[13.5px] font-bold md:w-auto", balance > 0 ? "text-gold" : "text-sage")}>
                    {balance > 0 ? formatILS(balance) : "₪0"}
                  </div>
                  <div className="flex items-center gap-1.5 md:justify-end">
                    {balance > 0 && <ReminderButton customer={customer} balance={balance} />}
                    <button
                      type="button"
                      onClick={() => openModal({ type: "payment", customerId: customer.id })}
                      title="רישום תשלום"
                      aria-label={`רישום תשלום עבור ${fullName(customer)}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-soft text-rose-dark transition hover:bg-rose hover:text-white"
                    >
                      <Wallet size={15} />
                    </button>
                    <Link
                      to={`/customers/${customer.id}`}
                      title="כרטיס מלא"
                      aria-label={`כרטיס מלא של ${fullName(customer)}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-cream transition hover:bg-plum"
                    >
                      <ArrowLeft size={15} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
