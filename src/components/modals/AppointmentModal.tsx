import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, CalendarPlus, Check } from "lucide-react";
import { useApp } from "../../store/AppStore";
import type { AppointmentStatus, ServiceKey } from "../../types";
import {
  APPOINTMENT_STATUS_META,
  SERVICE_KEYS,
  SERVICE_META,
  STYLISTS,
} from "../../lib/constants";
import { cn, formatDayMonth, fullName, minutesToTime, timeToMinutes, todayISO } from "../../lib/format";
import { Button, FormField, Input, Modal, Select, Textarea } from "../ui";

const TIME_SLOTS = Array.from({ length: 22 }, (_, i) => minutesToTime(8 * 60 + 30 + i * 30));
const DURATIONS = [15, 30, 45, 60, 75, 90, 120];

export function AppointmentModal({
  appointmentId,
  customerId: initialCustomerId,
  date: initialDate,
  time: initialTime,
  onClose,
}: {
  appointmentId?: string;
  customerId?: string;
  date?: string;
  time?: string;
  onClose: () => void;
}) {
  const { state, addAppointment, updateAppointment } = useApp();
  const existing = appointmentId ? state.appointments.find((a) => a.id === appointmentId) : undefined;

  const defaultService: ServiceKey = existing?.service ?? "consultation";
  const [customerId, setCustomerId] = useState(existing?.customerId ?? initialCustomerId ?? "");
  const [service, setService] = useState<ServiceKey>(defaultService);
  const [date, setDate] = useState(existing?.date ?? initialDate ?? todayISO());
  const [time, setTime] = useState(existing?.time ?? initialTime ?? "10:00");
  const [duration, setDuration] = useState(existing?.duration ?? SERVICE_META[defaultService].minutes);
  const [stylist, setStylist] = useState(existing?.stylist ?? STYLISTS[0]);
  const [status, setStatus] = useState<AppointmentStatus>(existing?.status ?? "מאושר");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedCustomer = state.customers.find((c) => c.id === customerId);

  const conflicts = useMemo(() => {
    if (status === "בוטל") return [];
    const start = timeToMinutes(time);
    const end = start + duration;
    return state.appointments.filter((a) => {
      if (a.id === existing?.id) return false;
      if (a.date !== date || a.stylist !== stylist || a.status === "בוטל") return false;
      const aStart = timeToMinutes(a.time);
      const aEnd = aStart + a.duration;
      return start < aEnd && aStart < end;
    });
  }, [state.appointments, existing?.id, date, time, duration, stylist, status]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!customerId) errs.customer = "יש לבחור לקוחה";
    if (!date) errs.date = "יש לבחור תאריך";
    if (!time) errs.time = "יש לבחור שעה";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (existing) {
      updateAppointment(existing.id, { customerId, service, date, time, duration, stylist, notes: notes.trim(), status });
    } else {
      addAppointment({ customerId, service, date, time, duration, stylist, notes: notes.trim(), status: "מאושר" });
    }
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      size="lg"
      icon={<CalendarPlus size={20} />}
      title={existing ? "עריכת תור" : "קביעת תור חדש"}
      subtitle={
        existing
          ? "עדכני את פרטי התור, הסטטוס או האחראית."
          : "בחרי לקוחה, שירות ומועד — היומן יבדוק אוטומטית אם יש חפיפה."
      }
      footer={
        <>
          <div className="text-[12px] text-ink-faint">
            {date ? `${formatDayMonth(date)} · ${time}` : "טרם נבחר מועד"}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="appointment-form" variant="primary">
              <Check size={16} />
              {existing ? "שמירת שינויים" : "קביעת התור"}
            </Button>
          </div>
        </>
      }
    >
      <form id="appointment-form" onSubmit={submit} className="space-y-5">
        <FormField label="לקוחה" required error={errors.customer}>
          <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)} autoFocus>
            <option value="">בחירת לקוחה…</option>
            {state.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {fullName(c)} · {c.city}
              </option>
            ))}
          </Select>
        </FormField>

        <div>
          <span className="label">סוג השירות</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SERVICE_KEYS.map((key) => {
              const meta = SERVICE_META[key];
              const active = service === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setService(key);
                    setDuration(meta.minutes);
                  }}
                  className={cn(
                    "flex items-center gap-2.5 rounded-[14px] border px-3 py-2.5 text-right text-[12.5px] font-semibold transition-all",
                    active
                      ? "border-transparent"
                      : "border-line bg-white text-ink-soft hover:border-[#d6c5bb] hover:text-ink",
                  )}
                  style={
                    active
                      ? { backgroundColor: meta.soft, color: meta.color, boxShadow: `inset 0 0 0 1.5px ${meta.color}` }
                      : undefined
                  }
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: meta.color }} />
                  <span className="flex-1">{meta.label}</span>
                  <span className="text-[10.5px] font-medium opacity-70">{meta.minutes}׳</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <FormField label="תאריך" required error={errors.date}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormField>
          <FormField label="שעה" required error={errors.time}>
            <Select value={time} onChange={(e) => setTime(e.target.value)}>
              {!TIME_SLOTS.includes(time) && <option>{time}</option>}
              {TIME_SLOTS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="משך (דקות)">
            <Select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              {DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d} דקות
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="אחראית">
            <Select value={stylist} onChange={(e) => setStylist(e.target.value)}>
              {STYLISTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </FormField>
        </div>

        {existing && (
          <FormField label="סטטוס תור">
            <Select value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus)}>
              {(Object.keys(APPOINTMENT_STATUS_META) as AppointmentStatus[]).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </FormField>
        )}

        {conflicts.length > 0 && (
          <div className="flex items-start gap-3 rounded-[16px] border border-[#eccb99] bg-gold-soft px-4 py-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#a9742d]" />
            <div className="text-[12.5px] leading-relaxed text-[#7d5a23]">
              <div className="font-bold">שימי לב — יש חפיפה ביומן של {stylist}</div>
              {conflicts.map((c) => {
                const other = state.customers.find((x) => x.id === c.customerId);
                return (
                  <div key={c.id}>
                    {c.time}–{minutesToTime(timeToMinutes(c.time) + c.duration)} · {other ? fullName(other) : ""} · {SERVICE_META[c.service].label}
                  </div>
                );
              })}
              <div className="mt-1 text-[11.5px] opacity-80">אפשר בכל זאת לשמור, או לשנות שעה / אחראית.</div>
            </div>
          </div>
        )}

        <FormField label="הערות לתור" hint={selectedCustomer ? `הערות פנימיות עבור הצוות · ${fullName(selectedCustomer)}` : "הערות פנימיות עבור הצוות"}>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="לדוגמה: להביא את הפאה השחורה, פגישה ראשונה"
            className="!min-h-[74px]"
          />
        </FormField>
      </form>
    </Modal>
  );
}
