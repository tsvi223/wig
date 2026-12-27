import { useEffect, useMemo, useState, type MouseEvent } from "react";
import {
  AlertCircle,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Gem,
  Palette,
  Plus,
  Ruler,
  Sparkles,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import type { Appointment, ServiceKey } from "../types";
import { APPOINTMENT_STATUS_META, SERVICE_KEYS, SERVICE_META, STYLISTS } from "../lib/constants";
import {
  addDays,
  cn,
  formatDateHe,
  formatDayMonth,
  formatILS,
  fullName,
  minutesToTime,
  timeToMinutes,
  todayISO,
  weekStartISO,
  weekdayName,
} from "../lib/format";
import { Button, EmptyState, Pill, Select } from "../components/ui";

const START_MIN = 8 * 60 + 30;
const END_MIN = 19 * 60;
const TOTAL_MIN = END_MIN - START_MIN;
const DAYS_COUNT = 6; // ראשון–שישי

const SERVICE_ICONS: Record<ServiceKey, typeof Sparkles> = {
  newWig: Sparkles,
  wash: Droplets,
  repair: Wrench,
  color: Palette,
  consultation: Ruler,
  event: Gem,
};

const HOUR_LABELS: { minute: number; label: string }[] = [
  { minute: START_MIN, label: "08:30" },
  ...Array.from({ length: 10 }, (_, i) => ({ minute: (9 + i) * 60, label: `${String(9 + i).padStart(2, "0")}:00` })),
  { minute: END_MIN, label: "19:00" },
];

interface PositionedAppointment {
  appt: Appointment;
  lane: number;
  lanes: number;
}

/** מפזר תורים חופפים לאותה שעה למסלולים נפרדים */
function layoutDay(appointments: Appointment[]): PositionedAppointment[] {
  const sorted = [...appointments].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  const clusters: Appointment[][] = [];
  let current: Appointment[] = [];
  let currentEnd = -1;

  for (const a of sorted) {
    const start = timeToMinutes(a.time);
    const end = start + a.duration;
    if (current.length > 0 && start < currentEnd) {
      current.push(a);
      currentEnd = Math.max(currentEnd, end);
    } else {
      if (current.length > 0) clusters.push(current);
      current = [a];
      currentEnd = end;
    }
  }
  if (current.length > 0) clusters.push(current);

  const out: PositionedAppointment[] = [];
  for (const cluster of clusters) {
    const laneEnds: number[] = [];
    const assigned: { appt: Appointment; lane: number }[] = [];
    for (const a of cluster) {
      const start = timeToMinutes(a.time);
      const end = start + a.duration;
      let lane = laneEnds.findIndex((e) => e <= start);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(end);
      } else {
        laneEnds[lane] = end;
      }
      assigned.push({ appt: a, lane });
    }
    const lanes = Math.max(1, laneEnds.length);
    assigned.forEach((x) => out.push({ ...x, lanes }));
  }
  return out;
}

export function Calendar() {
  const { state, openModal } = useApp();
  const today = todayISO();
  const [weekStart, setWeekStart] = useState(() => weekStartISO(today));
  const [stylistFilter, setStylistFilter] = useState<string>("הכל");

  const days = useMemo(
    () => Array.from({ length: DAYS_COUNT }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const [selectedDay, setSelectedDay] = useState<string>(() => {
    const ws = weekStartISO(today);
    return today >= ws && today <= addDays(ws, DAYS_COUNT - 1) ? today : ws;
  });

  useEffect(() => {
    setSelectedDay(today >= weekStart && today <= addDays(weekStart, DAYS_COUNT - 1) ? today : weekStart);
  }, [weekStart, today]);

  const filteredAppointments = useMemo(
    () =>
      state.appointments.filter(
        (a) => stylistFilter === "הכל" || a.stylist === stylistFilter,
      ),
    [state.appointments, stylistFilter],
  );

  const weekAppointments = useMemo(
    () =>
      filteredAppointments
        .filter((a) => a.date >= weekStart && a.date <= addDays(weekStart, DAYS_COUNT - 1))
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
    [filteredAppointments, weekStart],
  );

  const weekStats = useMemo(() => {
    const active = weekAppointments.filter((a) => a.status !== "בוטל");
    return {
      total: weekAppointments.length,
      active: active.length,
      pending: weekAppointments.filter((a) => a.status === "ממתין לאישור").length,
      arrived: weekAppointments.filter((a) => a.status === "הגיעה").length,
      estimated: active.reduce((sum, a) => sum + SERVICE_META[a.service].defaultPrice, 0),
    };
  }, [weekAppointments]);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine = nowMinutes >= START_MIN && nowMinutes <= END_MIN;
  const nowOffset = nowMinutes - START_MIN;

  const selectedAppointments = useMemo(
    () =>
      filteredAppointments
        .filter((a) => a.date === selectedDay)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [filteredAppointments, selectedDay],
  );

  function goToday() {
    const ws = weekStartISO(today);
    setWeekStart(ws);
  }

  function handleColumnClick(iso: string, e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const raw = START_MIN + (e.clientY - rect.top);
    const snapped = Math.round(raw / 30) * 30;
    const clamped = Math.max(START_MIN, Math.min(END_MIN - 30, snapped));
    const time = minutesToTime(clamped);
    openModal({ type: "appointment", date: iso, time });
  }

  const weekRangeLabel = `${formatDateHe(weekStart, { year: false })} – ${formatDateHe(addDays(weekStart, DAYS_COUNT - 1), { year: true })}`;

  return (
    <div className="space-y-6">
      {/* כותרת */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#E8F0F6] px-3 py-1 text-[11.5px] font-bold text-[#5C7B98]">
            <CalendarDays size={12} />
            יומן הסלון
          </div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]">
            יומן תורים
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            כל התורים של השבוע במבט אחד — לחיצה על משבצת פנויה קובעת תור חדש, לחיצה על תור קיים פותחת אותו לעריכה.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={stylistFilter}
            onChange={(e) => setStylistFilter(e.target.value)}
            className="!h-11 w-auto min-w-[150px] !rounded-[14px] !text-[13px]"
            aria-label="סינון לפי מעצבת"
          >
            <option value="הכל">כל המעצבות</option>
            {STYLISTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Button variant="primary" onClick={() => openModal({ type: "appointment", date: selectedDay })}>
            <CalendarPlus size={16} />
            תור חדש
          </Button>
        </div>
      </div>

      {/* מדדים */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#E8F0F6] text-[#5C7B98]">
            <CalendarDays size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">תורים השבוע</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{weekStats.total}</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gold-soft text-gold">
            <AlertCircle size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">ממתינים לאישור</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{weekStats.pending}</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-sage-soft text-sage">
            <CheckCircle2 size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">הגיעו השבוע</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{weekStats.arrived}</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-rose-soft text-rose-dark">
            <TrendingUp size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">שווי טיפולים משוער</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{formatILS(weekStats.estimated)}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 min-[1360px]:grid-cols-[minmax(0,1fr)_320px]">
        {/* לוח השבוע */}
        <div className="min-w-0 space-y-4">
          {/* ניווט שבוע */}
          <div className="card flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekStart((w) => addDays(w, -7))}
                aria-label="שבוע קודם"
                title="שבוע קודם"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-paper text-ink-soft transition hover:border-[#d6c5bb] hover:text-ink"
              >
                <ChevronRight size={17} />
              </button>
              <button
                type="button"
                onClick={goToday}
                className="h-9 rounded-xl border border-line bg-paper px-3.5 text-[12.5px] font-semibold text-ink transition hover:border-rose hover:text-rose-dark"
              >
                השבוע
              </button>
              <button
                type="button"
                onClick={() => setWeekStart((w) => addDays(w, 7))}
                aria-label="שבוע הבא"
                title="שבוע הבא"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-paper text-ink-soft transition hover:border-[#d6c5bb] hover:text-ink"
              >
                <ChevronLeft size={17} />
              </button>
            </div>
            <div className="text-center">
              <div className="font-display text-[18px] font-bold leading-tight text-ink sm:text-[20px]">{weekRangeLabel}</div>
              <div className="mt-0.5 text-[11.5px] text-ink-faint">
                {weekStart === weekStartISO(today) ? "השבוע הנוכחי" : "לחיצה על ״השבוע״ מחזירה להיום"}
              </div>
            </div>
            <div className="hidden items-center gap-2 text-[12px] text-ink-faint sm:flex">
              <Clock size={13} />
              <span dir="ltr">{minutesToTime(START_MIN)}–{minutesToTime(END_MIN)}</span>
            </div>
          </div>

          {/* לוח השבוע */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <div className="min-w-[700px]">
                {/* שורת כותרות הימים */}
                <div className="grid grid-cols-[58px_repeat(6,minmax(0,1fr))] border-b border-line bg-[#fcf9f6]">
                  <div className="border-l border-line-soft" />
                  {days.map((iso) => {
                    const isToday = iso === today;
                    const isSelected = iso === selectedDay;
                    const dayCount = filteredAppointments.filter((a) => a.date === iso && a.status !== "בוטל").length;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setSelectedDay(iso)}
                        className={cn(
                          "group relative flex flex-col items-center gap-0.5 border-l border-line-soft px-2 py-3 transition last:border-l-0",
                          isSelected ? "bg-white" : "hover:bg-white/60",
                        )}
                      >
                        <span className={cn("text-[12px] font-semibold", isToday ? "text-rose-dark" : "text-ink-soft")}>
                          {weekdayName(iso, "short")}
                        </span>
                        <span
                          className={cn(
                            "flex h-8 min-w-8 items-center justify-center rounded-full px-2 font-display text-[17px] font-bold leading-none transition",
                            isToday ? "bg-rose text-white shadow-[0_8px_16px_-8px_rgba(169,88,108,0.8)]" : "text-ink",
                          )}
                        >
                          {Number(iso.slice(8, 10))}
                        </span>
                        <span className="text-[10.5px] text-ink-faint">
                          {formatDayMonth(iso).replace(/^\d+\s*/, "")}
                        </span>
                        <span
                          className={cn(
                            "mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold leading-none",
                            dayCount > 0 ? "bg-rose-soft text-rose-dark" : "text-ink-faint",
                          )}
                        >
                          {dayCount > 0 ? `${dayCount} תורים` : "פנוי"}
                        </span>
                        {isSelected && <span className="absolute inset-x-4 bottom-0 h-[2.5px] rounded-t-full bg-ink" />}
                      </button>
                    );
                  })}
                </div>

                {/* גוף הלוח */}
                <div className="grid grid-cols-[58px_repeat(6,minmax(0,1fr))]">
                  {/* ציר השעות */}
                  <div className="relative border-l border-line-soft bg-[#fcf9f6]" style={{ height: TOTAL_MIN }}>
                    {HOUR_LABELS.map((h) => {
                      const top = h.minute - START_MIN;
                      return (
                        <span
                          key={h.label}
                          className={cn(
                            "absolute left-1.5 text-[10.5px] font-semibold tabular-nums text-ink-faint",
                            top === 0 && "top-1 !translate-y-0",
                            top === TOTAL_MIN && "-translate-y-full",
                          )}
                          style={top > 0 && top < TOTAL_MIN ? { top, transform: "translateY(-50%)" } : { top }}
                          dir="ltr"
                        >
                          {h.label}
                        </span>
                      );
                    })}
                  </div>

                  {/* עמודות הימים */}
                  {days.map((iso) => {
                    const dayAppointments = filteredAppointments.filter((a) => a.date === iso);
                    const positioned = layoutDay(dayAppointments);
                    const isToday = iso === today;
                    const isPast = iso < today;
                    return (
                      <div
                        key={iso}
                        onClick={(e) => handleColumnClick(iso, e)}
                        className={cn(
                          "relative cursor-crosshair border-l border-line-soft last:border-l-0",
                          isToday ? "bg-[#fffbf8]" : isPast ? "bg-[#fbf9f7]" : "bg-paper",
                        )}
                        style={{ height: TOTAL_MIN }}
                        role="presentation"
                        title="לחיצה על משבצת פנויה לקביעת תור"
                      >
                        {/* קווי רשת */}
                        {Array.from({ length: Math.floor(TOTAL_MIN / 30) + 1 }, (_, i) => {
                          const offset = i * 30;
                          const isHour = (START_MIN + offset) % 60 === 0;
                          return (
                            <div
                              key={offset}
                              className="pointer-events-none absolute inset-x-0"
                              style={{
                                top: offset,
                                borderTop: `1px ${isHour ? "solid" : "dashed"} ${isHour ? "#eee5de" : "#f5efea"}`,
                              }}
                            />
                          );
                        })}

                        {/* קו השעה הנוכחית */}
                        {isToday && showNowLine && (
                          <div
                            className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                            style={{ top: nowOffset }}
                          >
                            <span className="h-2 w-2 shrink-0 -translate-x-1 rounded-full bg-rose shadow-[0_0_0_3px_rgba(169,88,108,0.2)]" />
                            <span className="h-px flex-1 bg-rose" />
                          </div>
                        )}

                        {/* תורים */}
                        {positioned.map(({ appt, lane, lanes }) => {
                          const meta = SERVICE_META[appt.service];
                          const statusMeta = APPOINTMENT_STATUS_META[appt.status];
                          const customer = state.customers.find((c) => c.id === appt.customerId);
                          const top = timeToMinutes(appt.time) - START_MIN;
                          const height = Math.max(appt.duration, 30);
                          const widthPct = 100 / lanes;
                          const cancelled = appt.status === "בוטל";
                          return (
                            <button
                              key={appt.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openModal({ type: "appointment", appointmentId: appt.id });
                              }}
                              className={cn(
                                "absolute z-10 overflow-hidden rounded-[10px] border-r-[3px] px-1.5 py-1 text-right shadow-[0_2px_6px_rgba(36,26,29,0.06)] transition-all duration-150 hover:z-30 hover:shadow-[0_10px_22px_-10px_rgba(36,26,29,0.4)]",
                                appt.status === "ממתין לאישור" && "border border-dashed border-r-[3px]",
                                cancelled && "opacity-55",
                                appt.status === "הגיעה" && "opacity-90",
                              )}
                              style={{
                                top,
                                height: height - 2,
                                right: `calc(${lane * widthPct}% + 2px)`,
                                width: `calc(${widthPct}% - 4px)`,
                                backgroundColor: meta.soft,
                                borderRightColor: meta.color,
                                borderColor: appt.status === "ממתין לאישור" ? meta.color : undefined,
                                backgroundImage: cancelled
                                  ? "repeating-linear-gradient(135deg, rgba(255,255,255,0.5) 0 6px, transparent 6px 12px)"
                                  : undefined,
                              }}
                              title={`${appt.time} · ${customer ? fullName(customer) : "לקוחה"} · ${meta.label} · ${appt.stylist} · ${appt.status}`}
                            >
                              <span className="flex items-center gap-1">
                                <span
                                  className={cn(
                                    "shrink-0 text-[10px] font-bold tabular-nums",
                                    cancelled && "line-through",
                                  )}
                                  style={{ color: meta.color }}
                                  dir="ltr"
                                >
                                  {appt.time}
                                </span>
                                {appt.status === "הגיעה" && <CheckCircle2 size={10} className="shrink-0 text-sage" />}
                                {appt.status === "ממתין לאישור" && <AlertCircle size={10} className="shrink-0 text-gold" />}
                              </span>
                              <span
                                className={cn(
                                  "block truncate text-[11.5px] font-bold leading-tight text-ink",
                                  cancelled && "line-through",
                                )}
                              >
                                {customer ? `${customer.firstName} ${customer.lastName.charAt(0)}׳` : "לקוחה"}
                              </span>
                              {height >= 44 && (
                                <span className="block truncate text-[10px] leading-tight text-ink-soft">
                                  {SERVICE_META[appt.service].short}
                                  {height >= 60 ? ` · ${appt.stylist.split(" ")[0]}` : ""}
                                </span>
                              )}
                              {lanes > 1 && height >= 44 && (
                                <span
                                  className="mt-0.5 inline-block h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: statusMeta.color }}
                                  aria-hidden
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* מקרא */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line-soft bg-[#fcf9f6] px-5 py-3.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-faint">מקרא שירותים</span>
              {SERVICE_KEYS.map((key) => (
                <span key={key} className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ink-soft">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SERVICE_META[key].color }} />
                  {SERVICE_META[key].short}
                </span>
              ))}
              <span className="mr-auto inline-flex items-center gap-1.5 text-[11px] text-ink-faint">
                <span className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-gold bg-gold-soft" />
                ממתין לאישור
              </span>
            </div>
          </div>
        </div>

        {/* פאנל היום הנבחר */}
        <aside className="space-y-4">
          <section className="card overflow-hidden">
            <div className="relative overflow-hidden bg-gradient-to-bl from-[#2e1e25] via-[#3d2731] to-[#573240] px-5 py-5 text-cream">
              <div className="pattern-dots pointer-events-none absolute inset-0 opacity-30" />
              <div className="pointer-events-none absolute -left-8 -bottom-10 h-32 w-32 rounded-full bg-[#b4863f]/25 blur-2xl" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e0c9c9]">
                    {selectedDay === today ? "היום ביומן" : "היום הנבחר"}
                  </div>
                  <div className="mt-1 font-display text-[23px] font-bold leading-tight">
                    {weekdayName(selectedDay, "long")}, {formatDateHe(selectedDay, { year: false })}
                  </div>
                  <div className="mt-1 text-[12px] text-[#d9c5c9]">
                    {selectedAppointments.filter((a) => a.status !== "בוטל").length} תורים פעילים
                    {selectedAppointments.some((a) => a.status === "בוטל")
                      ? ` · ${selectedAppointments.filter((a) => a.status === "בוטל").length} מבוטלים`
                      : ""}
                  </div>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white/10 text-[#f3d7a8]">
                  <CalendarDays size={18} />
                </span>
              </div>
            </div>

            <div className="max-h-[520px] overflow-y-auto p-3">
              {selectedAppointments.length === 0 ? (
                <EmptyState
                  icon={<CalendarDays size={24} />}
                  title="יום פנוי"
                  description="אין תורים קבועים ביום זה. אפשר לקבוע תור חדש בשעה שנוחה."
                  className="!py-8"
                  action={
                    <Button variant="primary" size="sm" onClick={() => openModal({ type: "appointment", date: selectedDay })}>
                      <Plus size={14} />
                      קביעת תור
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-2">
                  {selectedAppointments.map((a) => {
                    const meta = SERVICE_META[a.service];
                    const Icon = SERVICE_ICONS[a.service];
                    const statusMeta = APPOINTMENT_STATUS_META[a.status];
                    const customer = state.customers.find((c) => c.id === a.customerId);
                    const cancelled = a.status === "בוטל";
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => openModal({ type: "appointment", appointmentId: a.id })}
                        className={cn(
                          "flex w-full items-stretch gap-3 rounded-[16px] border border-line-soft px-3 py-3 text-right transition hover:border-[#d9c6bc] hover:bg-white hover:shadow-[0_12px_26px_-20px_rgba(36,26,29,0.45)]",
                          cancelled && "opacity-60",
                        )}
                      >
                        <div
                          className="flex w-[52px] shrink-0 flex-col items-center justify-center rounded-[12px] py-1.5"
                          style={{ backgroundColor: meta.soft, color: meta.color }}
                        >
                          <Icon size={15} />
                          <span className="mt-1 text-[12px] font-bold tabular-nums" dir="ltr">
                            {a.time}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className={cn("truncate text-[13.5px] font-bold text-ink", cancelled && "line-through")}>
                              {customer ? fullName(customer) : "לקוחה"}
                            </span>
                            <Pill color={statusMeta.color} bg={statusMeta.soft} className="!px-2 !py-0.5 !text-[10px]">
                              {a.status}
                            </Pill>
                          </div>
                          <div className="mt-0.5 truncate text-[12px] text-ink-soft">
                            {meta.label} · {a.duration} דק׳
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-ink-faint">
                            <span className="truncate">עם {a.stylist}</span>
                            <span className="shrink-0 font-semibold" style={{ color: meta.color }}>
                              {meta.defaultPrice > 0 ? formatILS(meta.defaultPrice) : ""}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-line-soft bg-[#fcf9f6] p-3.5">
              <Button variant="primary" size="sm" className="w-full" onClick={() => openModal({ type: "appointment", date: selectedDay })}>
                <CalendarPlus size={15} />
                קביעת תור ליום {weekdayName(selectedDay, "short")}
              </Button>
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-2 text-[12px] font-bold text-ink">
              <Clock size={14} className="text-rose-dark" />
              שעות פעילות הסלון
            </div>
            <div className="mt-3 space-y-2 text-[12.5px]">
              {[
                { days: "ראשון – חמישי", hours: "08:30 – 19:00" },
                { days: "שישי וערבי חג", hours: "08:30 – 13:00" },
                { days: "שבת", hours: "סגור" },
              ].map((row) => (
                <div key={row.days} className="flex items-center justify-between gap-3 border-b border-line-soft pb-2 last:border-0 last:pb-0">
                  <span className="text-ink-soft">{row.days}</span>
                  <span className={cn("font-semibold", row.hours === "סגור" ? "text-ink-faint" : "text-ink")} dir={row.hours === "סגור" ? undefined : "ltr"}>
                    {row.hours}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 rounded-[14px] bg-cream/70 px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-soft">
              טיפ: לחיצה על שטח ריק בעמודת יום קובעת תור בשעה הקרובה לחצי השעה. אפשר לערוך שעה, מעצבת ומשך בתוך החלון.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
