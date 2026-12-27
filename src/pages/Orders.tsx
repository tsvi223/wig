import { useMemo, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  Droplets,
  Flame,
  Gem,
  GripVertical,
  PackageCheck,
  Palette,
  Pencil,
  Plus,
  Ruler,
  Search,
  Sparkles,
  UserRound,
  Wallet,
  Wrench,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import type { OrderStatus, ServiceKey, WorkOrder } from "../types";
import {
  KANBAN_COLUMNS,
  ORDER_STATUS_META,
  SERVICE_KEYS,
  SERVICE_META,
} from "../lib/constants";
import {
  cn,
  formatILS,
  fullName,
  relativeDay,
  todayISO,
} from "../lib/format";
import { orderBalance, orderPaid } from "../lib/selectors";
import { Avatar, Button, EmptyState, Input, Select } from "../components/ui";

/** עמודות העבודה הפעילות בלוח — הזמנות שנמסרו מוצגות בהיסטוריה נפרדת */
const ACTIVE_COLUMNS = KANBAN_COLUMNS.filter((c) => c !== "נמסרה");

const SERVICE_ICONS: Record<ServiceKey, typeof Sparkles> = {
  newWig: Sparkles,
  wash: Droplets,
  repair: Wrench,
  color: Palette,
  consultation: Ruler,
  event: Gem,
};

function nextStatus(status: OrderStatus): OrderStatus | null {
  const idx = KANBAN_COLUMNS.indexOf(status);
  if (idx === -1 || idx >= KANBAN_COLUMNS.length - 1) return null;
  return KANBAN_COLUMNS[idx + 1];
}

export function Orders() {
  const { state, openModal, toast, updateOrder } = useApp();
  const today = todayISO();
  const [query, setQuery] = useState("");
  const [serviceFilter, setServiceFilter] = useState<"all" | ServiceKey>("all");
  const [rushOnly, setRushOnly] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<OrderStatus | null>(null);
  const [showAllDelivered, setShowAllDelivered] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/^#/, "");
    return state.orders.filter((o) => {
      if (serviceFilter !== "all" && o.service !== serviceFilter) return false;
      if (rushOnly && !o.rush) return false;
      if (!q) return true;
      const customer = state.customers.find((c) => c.id === o.customerId);
      const wig = o.wigId ? state.wigs.find((w) => w.id === o.wigId) : undefined;
      const hay = [o.number, o.title, o.description, customer ? fullName(customer) : "", wig?.code ?? "", o.assignedTo]
        .join(" ")
        .toLowerCase();
      return hay.includes(q) || o.number.includes(qDigits);
    });
  }, [state.orders, state.customers, state.wigs, query, serviceFilter, rushOnly]);

  const byStatus = useMemo(() => {
    const map: Record<OrderStatus, WorkOrder[]> = {
      "התקבלה": [],
      "בטיפול": [],
      "ממתינה לחלקים": [],
      "מוכנה לאיסוף": [],
      "נמסרה": [],
      "בוטלה": [],
    };
    filtered.forEach((o) => map[o.status].push(o));
    (Object.keys(map) as OrderStatus[]).forEach((key) => {
      map[key].sort((a, b) => {
        if (key !== "נמסרה" && key !== "בוטלה") {
          const rushDiff = Number(b.rush) - Number(a.rush);
          if (rushDiff !== 0) return rushDiff;
          return a.dueDate.localeCompare(b.dueDate);
        }
        return b.dueDate.localeCompare(a.dueDate);
      });
    });
    return map;
  }, [filtered]);

  const stats = useMemo(() => {
    const active = state.orders.filter((o) => !["נמסרה", "בוטלה"].includes(o.status));
    return {
      active: active.length,
      rush: active.filter((o) => o.rush).length,
      overdue: active.filter((o) => o.dueDate < today).length,
      ready: active.filter((o) => o.status === "מוכנה לאיסוף").length,
      delivered: state.orders.filter((o) => o.status === "נמסרה").length,
      cancelled: state.orders.filter((o) => o.status === "בוטלה").length,
      openBalance: active.reduce((sum, o) => sum + orderBalance(state, o), 0),
      activeValue: active.reduce((sum, o) => sum + o.price, 0),
    };
  }, [state, today]);

  const hasFilter = query.trim() !== "" || serviceFilter !== "all" || rushOnly;

  function handleDragStart(e: DragEvent<HTMLDivElement>, order: WorkOrder) {
    e.dataTransfer.setData("text/plain", order.id);
    e.dataTransfer.effectAllowed = "move";
    setDragId(order.id);
  }

  function handleDragEnd() {
    setDragId(null);
    setOverCol(null);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>, col: OrderStatus) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (overCol !== col) setOverCol(col);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>, col: OrderStatus) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || dragId;
    setDragId(null);
    setOverCol(null);
    const order = state.orders.find((o) => o.id === id);
    if (!order || order.status === col) return;
    updateOrder(order.id, { status: col });
    toast(`ההזמנה #${order.number} הועברה ל״${col}״`);
  }

  function handleAdvance(order: WorkOrder) {
    const next = nextStatus(order.status);
    if (!next) return;
    updateOrder(order.id, { status: next });
    toast(`ההזמנה #${order.number} הועברה ל״${next}״`);
  }

  return (
    <div className="space-y-6">
      {/* כותרת */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-[11.5px] font-bold text-gold">
            <Sparkles size={12} />
            לוח עבודה
          </div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]">
            הזמנות וטיפולים
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            כל העבודות בסלון לפי שלב הטיפול. גררי כרטיס בין העמודות כדי לעדכן סטטוס, או לחצי על כרטיס לעריכה מלאה.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => openModal({ type: "order" })}>
            <Plus size={16} />
            הזמנה חדשה
          </Button>
        </div>
      </div>

      {/* מדדים */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-rose-soft text-rose-dark">
            <Sparkles size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">הזמנות פעילות</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{stats.active}</div>
            <div className="text-[11px] text-ink-faint">{stats.ready} מוכנות לאיסוף</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#fbe9e4] text-[#b35a43]">
            <Flame size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">דחופות ובאיחור</div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[26px] font-bold leading-tight text-ink">{stats.rush}</span>
              <span className="text-[11.5px] text-ink-faint">דחופות</span>
            </div>
            <div className={cn("text-[11px]", stats.overdue > 0 ? "font-semibold text-[#b35a43]" : "text-ink-faint")}>
              {stats.overdue > 0 ? `${stats.overdue} הזמנות באיחור` : "ללא איחורים"}
            </div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-sage-soft text-sage">
            <CheckCircle2 size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">נמסרו ללקוחות</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{stats.delivered}</div>
            <div className="text-[11px] text-ink-faint">{stats.cancelled} הזמנות מבוטלות</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gold-soft text-gold">
            <Wallet size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">יתרה פתוחה בהזמנות</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{formatILS(stats.openBalance)}</div>
            <div className="text-[11px] text-ink-faint">מתוך {formatILS(stats.activeValue)} בשווי הזמנות פעילות</div>
          </div>
        </div>
      </div>

      {/* סינון */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-[380px]">
            <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש לפי לקוחה, מספר הזמנה, כותרת או פאה…"
              className="pr-10"
              aria-label="חיפוש הזמנות"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value as "all" | ServiceKey)}
              className="!h-9 w-auto min-w-[142px] !rounded-xl !text-[12.5px]"
              aria-label="סינון לפי שירות"
            >
              <option value="all">כל השירותים</option>
              {SERVICE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {SERVICE_META[key].label}
                </option>
              ))}
            </Select>
            <button
              type="button"
              onClick={() => setRushOnly((v) => !v)}
              aria-pressed={rushOnly}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[12.5px] font-semibold transition",
                rushOnly
                  ? "border-[#e9c1b5] bg-[#fbe9e4] text-[#b35a43]"
                  : "border-line bg-paper text-ink-soft hover:border-[#d6c5bb] hover:text-ink",
              )}
            >
              <Flame size={14} />
              דחופות בלבד
            </button>
            {hasFilter && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setServiceFilter("all");
                  setRushOnly(false);
                }}
                className="text-[12.5px] font-semibold text-rose-dark transition hover:text-rose"
              >
                ניקוי סינון
              </button>
            )}
          </div>
        </div>
      </div>

      {/* לוח קנבן — שלבי עבודה פעילים */}
      <div className="-mx-1 overflow-x-auto px-1 pb-3">
        <div className="flex min-w-max items-start gap-3.5">
          {ACTIVE_COLUMNS.map((col) => {
            const meta = ORDER_STATUS_META[col];
            const items = byStatus[col];
            const colTotal = items.reduce((s, o) => s + o.price, 0);
            const isOver = overCol === col;
            return (
              <div
                key={col}
                onDragOver={(e) => handleDragOver(e, col)}
                onDrop={(e) => handleDrop(e, col)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setOverCol((prev) => (prev === col ? null : prev));
                  }
                }}
                className={cn(
                  "flex w-[258px] shrink-0 flex-col rounded-[22px] border p-2.5 transition-all duration-200",
                  isOver
                    ? "border-rose bg-rose-soft/50 shadow-[0_16px_40px_-24px_rgba(169,88,108,0.6)]"
                    : "border-line-soft bg-[#f3ede7]/70",
                )}
              >
                {/* כותרת עמודה */}
                <div className="flex items-center justify-between gap-2 px-2 pb-2.5 pt-1.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                    <span className="text-[13.5px] font-bold text-ink">{col}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-bold leading-none"
                      style={{ backgroundColor: meta.soft, color: meta.color }}
                    >
                      {items.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openModal({ type: "order" })}
                    aria-label={`הזמנה חדשה בעמודת ${col}`}
                    title="הזמנה חדשה"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/70 text-ink-soft transition hover:bg-ink hover:text-cream"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <div className="flex items-center justify-between px-2 pb-2.5 text-[11px] text-ink-faint">
                  <span>{formatILS(colTotal)}</span>
                  <span>גררי לכאן לעדכון</span>
                </div>

                {/* כרטיסים */}
                <div className="flex min-h-[180px] flex-1 flex-col gap-2.5">
                  {items.map((o) => {
                    const customer = state.customers.find((c) => c.id === o.customerId);
                    const wig = o.wigId ? state.wigs.find((w) => w.id === o.wigId) : undefined;
                    const sMeta = SERVICE_META[o.service];
                    const Icon = SERVICE_ICONS[o.service];
                    const paid = orderPaid(state, o.id);
                    const balance = orderBalance(state, o);
                    const overdue = o.dueDate < today;
                    const next = nextStatus(o.status);
                    const dragging = dragId === o.id;
                    return (
                      <div
                        key={o.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, o)}
                        onDragEnd={handleDragEnd}
                        className={cn(
                          "group relative cursor-grab rounded-[17px] border border-line bg-paper p-3.5 shadow-[0_2px_8px_rgba(36,26,29,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#d6c5bb] hover:shadow-[0_14px_30px_-18px_rgba(36,26,29,0.35)] active:cursor-grabbing",
                          dragging && "rotate-[1.5deg] opacity-50 shadow-[0_20px_40px_-18px_rgba(36,26,29,0.4)]",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => openModal({ type: "order", orderId: o.id })}
                          className="block w-full text-right"
                          aria-label={`עריכת הזמנה ${o.number} — ${o.title}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="flex h-6 w-6 items-center justify-center rounded-lg"
                                style={{ backgroundColor: sMeta.soft, color: sMeta.color }}
                              >
                                <Icon size={13} />
                              </span>
                              <span className="text-[11.5px] font-bold text-ink-soft">#{o.number}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              {o.rush && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#fbe9e4] px-1.5 py-0.5 text-[9.5px] font-bold text-[#b35a43]">
                                  <Flame size={9} />
                                  דחוף
                                </span>
                              )}
                              <GripVertical
                                size={14}
                                className="text-ink-faint/50 transition group-hover:text-ink-faint"
                                aria-hidden
                              />
                            </span>
                          </div>

                          <h3 className="mt-2 line-clamp-2 text-[13.5px] font-bold leading-snug text-ink">{o.title}</h3>

                          <div className="mt-2.5 flex items-center gap-2">
                            {customer ? (
                              <>
                                <Avatar
                                  firstName={customer.firstName}
                                  lastName={customer.lastName}
                                  tone={customer.avatarTone}
                                  size="xs"
                                />
                                <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink-soft">
                                  {fullName(customer)}
                                </span>
                              </>
                            ) : (
                              <span className="text-[12px] text-ink-faint">לקוחה לא נמצאה</span>
                            )}
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                                overdue ? "bg-[#fbe9e4] text-[#b35a43]" : "bg-cream text-ink-soft",
                              )}
                            >
                              <CalendarClock size={10.5} />
                              {overdue ? `באיחור · ${relativeDay(o.dueDate)}` : relativeDay(o.dueDate)}
                            </span>
                            {wig && (
                              <span className="rounded-full bg-cream px-2 py-0.5 font-mono text-[10px] font-semibold text-ink-faint" dir="ltr">
                                {wig.code}
                              </span>
                            )}
                          </div>
                        </button>

                        {/* שורה תחתונה */}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line-soft pt-2.5">
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-ink">{formatILS(o.price)}</div>
                            <div
                              className={cn(
                                "truncate text-[10.5px] font-medium",
                                balance > 0 ? "text-gold" : "text-sage",
                              )}
                            >
                              {o.status === "בוטלה"
                                ? "בוטלה"
                                : o.price === 0
                                  ? "ללא עלות"
                                  : balance > 0
                                    ? `יתרה ${formatILS(balance)}${paid > 0 ? " · שולם חלקית" : ""}`
                                    : "שולם במלואו"}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {balance > 0 && (
                              <button
                                type="button"
                                onClick={() => openModal({ type: "payment", customerId: o.customerId, orderId: o.id })}
                                title="רישום תשלום"
                                aria-label={`רישום תשלום עבור הזמנה ${o.number}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-soft text-gold transition hover:bg-gold hover:text-white"
                              >
                                <Wallet size={14} />
                              </button>
                            )}
                            {next ? (
                              <button
                                type="button"
                                onClick={() => handleAdvance(o)}
                                title={`העברה ל״${next}״`}
                                aria-label={`העברת הזמנה ${o.number} לסטטוס ${next}`}
                                className="flex h-8 items-center gap-1 rounded-full bg-ink pr-2.5 pl-1.5 text-[11px] font-semibold text-cream transition hover:bg-plum"
                              >
                                {next}
                                <ChevronLeft size={14} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openModal({ type: "order", orderId: o.id })}
                                title="פרטי הזמנה"
                                aria-label={`פרטי הזמנה ${o.number}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink-soft transition hover:bg-cream-deep hover:text-ink"
                              >
                                <Pencil size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {items.length === 0 && (
                    <div
                      className={cn(
                        "flex flex-1 flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed px-3 py-8 text-center transition",
                        isOver ? "border-rose bg-white/60" : "border-[#dfd3ca] bg-white/35",
                      )}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-ink-faint">
                        {isOver ? <Sparkles size={16} /> : <Clock size={16} />}
                      </span>
                      <span className="text-[12px] font-medium text-ink-faint">
                        {isOver ? "שחררי כאן כדי להעביר" : hasFilter ? "אין הזמנות תואמות בסינון" : "אין הזמנות בשלב זה"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* היסטוריית הזמנות שנמסרו */}
      {byStatus["נמסרה"].length > 0 && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line-soft px-5 py-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-[11px] bg-sage-soft text-sage">
              <PackageCheck size={16} />
            </span>
            <h2 className="font-display text-[18px] font-bold text-ink">היסטוריית הזמנות שנמסרו</h2>
            <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[10.5px] font-bold text-sage">
              {byStatus["נמסרה"].length}
            </span>
            <span className="mr-auto text-[11.5px] text-ink-faint">
              סה״כ {formatILS(byStatus["נמסרה"].reduce((sum, o) => sum + o.price, 0))} · לחיצה על עריכה פותחת את ההזמנה מחדש
            </span>
          </div>
          <div className="divide-y divide-line-soft">
            {(showAllDelivered ? byStatus["נמסרה"] : byStatus["נמסרה"].slice(0, 5)).map((o) => {
              const customer = state.customers.find((c) => c.id === o.customerId);
              const balance = orderBalance(state, o);
              return (
                <div key={o.id} className="table-row-hover flex flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-3">
                  <span className="w-11 shrink-0 text-[12px] font-bold text-ink-faint">#{o.number}</span>
                  <div className="min-w-0 flex-1 basis-[160px]">
                    <div className="truncate text-[13px] font-semibold text-ink">{o.title}</div>
                    <div className="truncate text-[11.5px] text-ink-faint">
                      {customer ? fullName(customer) : "—"}
                      {o.assignedTo ? ` · ${o.assignedTo}` : ""}
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sage-soft px-2 py-0.5 text-[10.5px] font-semibold text-sage">
                    <CalendarClock size={11} />
                    נמסרה {relativeDay(o.deliveredAt ?? o.dueDate)}
                  </span>
                  <span className="w-[76px] shrink-0 text-left text-[13px] font-bold text-ink">{formatILS(o.price)}</span>
                  <span
                    className={cn(
                      "hidden w-[74px] shrink-0 text-left text-[11px] font-medium sm:inline",
                      balance > 0 ? "text-gold" : "text-sage",
                    )}
                  >
                    {o.price === 0 ? "ללא עלות" : balance > 0 ? `יתרה ${formatILS(balance)}` : "שולם במלואו"}
                  </span>
                  <Button variant="secondary" size="xs" onClick={() => openModal({ type: "order", orderId: o.id })}>
                    <Pencil size={12} />
                    עריכה
                  </Button>
                </div>
              );
            })}
          </div>
          {byStatus["נמסרה"].length > 5 && (
            <div className="border-t border-line-soft bg-[#fcf9f6] p-3 text-center">
              <Button variant="ghost" size="sm" onClick={() => setShowAllDelivered((v) => !v)}>
                {showAllDelivered ? (
                  <>
                    <ChevronUp size={15} />
                    הצגת 5 ההזמנות האחרונות בלבד
                  </>
                ) : (
                  <>
                    <ChevronDown size={15} />
                    הצגת כל {byStatus["נמסרה"].length} ההזמנות שנמסרו
                  </>
                )}
              </Button>
            </div>
          )}
        </section>
      )}

      {/* הזמנות מבוטלות */}
      {byStatus["בוטלה"].length > 0 && (
        <section className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line-soft px-5 py-3.5">
            <Ban size={15} className="text-[#a84e4e]" />
            <h2 className="font-display text-[17px] font-bold text-ink">הזמנות מבוטלות</h2>
            <span className="rounded-full bg-[#f8e5e5] px-2 py-0.5 text-[10.5px] font-bold text-[#a84e4e]">
              {byStatus["בוטלה"].length}
            </span>
          </div>
          <div className="divide-y divide-line-soft">
            {byStatus["בוטלה"].map((o) => {
              const customer = state.customers.find((c) => c.id === o.customerId);
              return (
                <div key={o.id} className="table-row-hover flex flex-wrap items-center gap-3 px-5 py-3">
                  <span className="text-[12px] font-bold text-ink-faint">#{o.number}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink-soft">{o.title}</span>
                  <span className="hidden text-[12px] text-ink-faint sm:inline">{customer ? fullName(customer) : "—"}</span>
                  <span className="text-[12px] text-ink-faint">{formatILS(o.price)}</span>
                  <Button variant="secondary" size="xs" onClick={() => openModal({ type: "order", orderId: o.id })}>
                    <Pencil size={12} />
                    עריכה
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* מצב ריק כללי */}
      {state.orders.length === 0 && (
        <div className="card">
          <EmptyState
            icon={<Sparkles size={26} />}
            title="עדיין אין הזמנות במערכת"
            description="הזמנה ראשונה יכולה להיות פאה חדשה, חפיפה וסירוק או תיקון. כל ההזמנות יופיעו בלוח לפי שלב הטיפול."
            action={
              <Button variant="primary" onClick={() => openModal({ type: "order" })}>
                <Plus size={16} />
                פתיחת הזמנה ראשונה
              </Button>
            }
          />
        </div>
      )}

      {/* קישור מהיר ללקוחות */}
      {state.orders.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-paper px-5 py-3.5 text-[12.5px] text-ink-soft">
          <span className="inline-flex items-center gap-2">
            <UserRound size={15} className="text-rose-dark" />
            רוצה לראות את ההיסטוריה המלאה של לקוחה מסוימת?
          </span>
          <Link to="/customers" className="inline-flex items-center gap-1 font-semibold text-rose-dark transition hover:text-rose">
            לכרטיסי הלקוחות
            <span aria-hidden>←</span>
          </Link>
        </div>
      )}
    </div>
  );
}
