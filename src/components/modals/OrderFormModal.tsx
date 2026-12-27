import { useMemo, useState, type FormEvent } from "react";
import { CalendarClock, Check, ClipboardList, Zap } from "lucide-react";
import { useApp } from "../../store/AppStore";
import type { OrderStatus, PaymentMethod, ServiceKey } from "../../types";
import {
  ORDER_STATUS_META,
  PAYMENT_METHODS,
  SERVICE_KEYS,
  SERVICE_META,
  STYLISTS,
} from "../../lib/constants";
import { addDays, cn, formatILS, fullName, todayISO } from "../../lib/format";
import { Button, FieldGroup, FormField, Input, Modal, Select, Textarea } from "../ui";

export function OrderFormModal({
  orderId,
  customerId: initialCustomerId,
  wigId: initialWigId,
  onClose,
}: {
  orderId?: string;
  customerId?: string;
  wigId?: string;
  onClose: () => void;
}) {
  const { state, addOrder, updateOrder, addPayment } = useApp();
  const existing = orderId ? state.orders.find((o) => o.id === orderId) : undefined;

  const defaultService: ServiceKey = "wash";
  const [customerId, setCustomerId] = useState(existing?.customerId ?? initialCustomerId ?? "");
  const [service, setService] = useState<ServiceKey>(existing?.service ?? defaultService);
  const [title, setTitle] = useState(existing?.title ?? SERVICE_META[defaultService].label);
  const [titleManual, setTitleManual] = useState(Boolean(existing));
  const [price, setPrice] = useState(existing ? String(existing.price) : String(SERVICE_META[defaultService].defaultPrice));
  const [priceManual, setPriceManual] = useState(Boolean(existing));
  const [description, setDescription] = useState(existing?.description ?? "");
  const [status, setStatus] = useState<OrderStatus>(existing?.status ?? "התקבלה");
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? addDays(todayISO(), 7));
  const [assignedTo, setAssignedTo] = useState(existing?.assignedTo ?? STYLISTS[0]);
  const [wigId, setWigId] = useState(existing?.wigId ?? initialWigId ?? "");
  const [rush, setRush] = useState(existing?.rush ?? false);
  const [notes, setNotes] = useState(existing?.notes ?? "");

  const [depositEnabled, setDepositEnabled] = useState(false);
  const [depositAmount, setDepositAmount] = useState("");
  const [depositMethod, setDepositMethod] = useState<PaymentMethod>("כרטיס אשראי");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const numericPrice = Math.max(0, Number(price) || 0);
  const numericDeposit = Math.max(0, Number(depositAmount) || 0);

  const wigOptions = useMemo(() => {
    const sorted = [...state.wigs].sort((a, b) => {
      const aMine = a.customerId === customerId ? 0 : 1;
      const bMine = b.customerId === customerId ? 0 : 1;
      return aMine - bMine || a.code.localeCompare(b.code);
    });
    return sorted;
  }, [state.wigs, customerId]);

  function chooseService(key: ServiceKey) {
    setService(key);
    if (!titleManual) setTitle(key === "newWig" ? "פאה חדשה — " : SERVICE_META[key].label);
    if (!priceManual) setPrice(SERVICE_META[key].defaultPrice ? String(SERVICE_META[key].defaultPrice) : "");
  }

  function changeCustomer(id: string) {
    setCustomerId(id);
    if (id !== customerId) setWigId("");
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!customerId) errs.customer = "יש לבחור לקוחה";
    if (!title.trim()) errs.title = "יש להזין כותרת להזמנה";
    if (!dueDate) errs.dueDate = "יש לבחור תאריך יעד";
    if (price !== "" && (Number.isNaN(Number(price)) || Number(price) < 0)) errs.price = "מחיר אינו תקין";
    if (depositEnabled) {
      if (numericDeposit <= 0) errs.deposit = "יש להזין סכום מקדמה";
      if (numericDeposit > numericPrice) errs.deposit = "המקדמה אינה יכולה לעלות על מחיר ההזמנה";
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (existing) {
      updateOrder(existing.id, {
        customerId,
        wigId: wigId || undefined,
        service,
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        status,
        dueDate,
        assignedTo,
        rush,
        notes: notes.trim(),
      });
      onClose();
      return;
    }

    const created = addOrder({
      customerId,
      wigId: wigId || undefined,
      service,
      title: title.trim(),
      description: description.trim(),
      price: numericPrice,
      status,
      createdAt: todayISO(),
      dueDate,
      assignedTo,
      rush,
      notes: notes.trim(),
    });
    if (depositEnabled && numericDeposit > 0) {
      addPayment({
        customerId,
        orderId: created.id,
        date: todayISO(),
        amount: numericDeposit,
        method: depositMethod,
        status: "שולם",
        note: "מקדמה עם פתיחת ההזמנה",
      });
    }
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      size="lg"
      icon={<ClipboardList size={20} />}
      title={existing ? `עריכת הזמנה #${existing.number}` : "הזמנה חדשה"}
      subtitle={
        existing
          ? "עדכני סטטוס, תאריך יעד ופרטי העבודה. התשלומים מנוהלים בכרטיס הלקוחה."
          : "פתיחת הזמנה חדשה — פאה, חפיפה, תיקון, צביעה או כל שירות אחר."
      }
      footer={
        <>
          <div className="text-[12px] text-ink-faint">
            {existing ? `הזמנה #${existing.number}` : customerId ? `עבור ${fullName(state.customers.find((c) => c.id === customerId) ?? { firstName: "", lastName: "" })}` : "טרם נבחרה לקוחה"}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="order-form" variant="primary">
              <Check size={16} />
              {existing ? "שמירת שינויים" : "פתיחת הזמנה"}
            </Button>
          </div>
        </>
      }
    >
      <form id="order-form" onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="לקוחה" required error={errors.customer}>
            <Select value={customerId} onChange={(e) => changeCustomer(e.target.value)} autoFocus>
              <option value="">בחירת לקוחה…</option>
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {fullName(c)} · {c.city}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="שיוך לפאה" hint="אפשר לשייך פאה קיימת או פאה מהמלאי.">
            <Select value={wigId} onChange={(e) => setWigId(e.target.value)}>
              <option value="">ללא שיוך לפאה</option>
              {wigOptions.map((w) => {
                const owner = w.customerId ? state.customers.find((c) => c.id === w.customerId) : undefined;
                return (
                  <option key={w.id} value={w.id}>
                    {w.code} · {w.model} · {w.customerId === customerId ? "פאה של הלקוחה" : owner ? fullName(owner) : w.status}
                  </option>
                );
              })}
            </Select>
          </FormField>
        </div>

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
                  onClick={() => chooseService(key)}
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
                  <span
                    className={cn("h-2.5 w-2.5 shrink-0 rounded-full", active && "ring-4 ring-white/60")}
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="flex-1">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <FormField label="כותרת ההזמנה" required error={errors.title}>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setTitleManual(true);
            }}
            placeholder="לדוגמה: חפיפה וסירוק לפני אירוע"
          />
        </FormField>

        <FormField label="תיאור העבודה" hint="פרטי הטיפול, בקשות מיוחדות והנחיות לצוות.">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="מה צריך לעשות? יש בקשות מיוחדות?"
            className="!min-h-[82px]"
          />
        </FormField>

        <FieldGroup title="תזמון ותשלום">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <FormField label="מחיר (₪)" error={errors.price}>
              <Input
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value.replace(/[^\d.]/g, ""));
                  setPriceManual(true);
                  setErrors((er) => ({ ...er, price: "" }));
                }}
                inputMode="decimal"
                placeholder="0"
                dir="ltr"
                className="text-right"
              />
            </FormField>
            <FormField label="תאריך יעד" error={errors.dueDate}>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </FormField>
            <FormField label="אחראית טיפול">
              <Select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
                {STYLISTS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="סטטוס">
              <Select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
                {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-gold-soft text-gold">
                <Zap size={16} />
              </span>
              <div>
                <div className="text-[13px] font-semibold text-ink">הזמנה דחופה</div>
                <div className="text-[11.5px] text-ink-faint">תסומן בעדיפות גבוהה בלוח ההזמנות</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={rush}
              onClick={() => setRush((v) => !v)}
              className={cn(
                "relative h-7 w-12 rounded-full transition-colors",
                rush ? "bg-rose" : "bg-[#ded3cc]",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all",
                  rush ? "right-1" : "right-6",
                )}
              />
            </button>
          </div>
        </FieldGroup>

        {!existing && (
          <div className="rounded-[20px] border border-line-soft bg-gradient-to-l from-[#fbf4ee] to-[#fdfaf7] p-5">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-sage-soft text-sage">
                  <CalendarClock size={18} />
                </span>
                <div>
                  <div className="text-[13.5px] font-semibold text-ink">גביית מקדמה עכשיו</div>
                  <div className="text-[11.5px] text-ink-faint">אופציונלי — יירשם אוטומטית כתשלום על ההזמנה</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={depositEnabled}
                onChange={(e) => {
                  setDepositEnabled(e.target.checked);
                  if (e.target.checked && !depositAmount) {
                    setDepositAmount(String(Math.round(numericPrice * 0.3)));
                  }
                }}
                className="h-5 w-5 accent-[#a9586c]"
              />
            </label>
            {depositEnabled && (
              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-line-soft pt-4 sm:grid-cols-3">
                <FormField label="סכום מקדמה (₪)" error={errors.deposit}>
                  <Input
                    value={depositAmount}
                    onChange={(e) => {
                      setDepositAmount(e.target.value.replace(/[^\d.]/g, ""));
                      setErrors((er) => ({ ...er, deposit: "" }));
                    }}
                    inputMode="decimal"
                    dir="ltr"
                    className="text-right"
                  />
                  <div className="mt-2 flex gap-1.5">
                    {[30, 50, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setDepositAmount(String(Math.round((numericPrice * pct) / 100)))}
                        className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-soft transition hover:border-rose hover:text-rose-dark"
                      >
                        {pct}% · {formatILS(Math.round((numericPrice * pct) / 100))}
                      </button>
                    ))}
                  </div>
                </FormField>
                <FormField label="אמצעי תשלום">
                  <Select value={depositMethod} onChange={(e) => setDepositMethod(e.target.value as PaymentMethod)}>
                    {PAYMENT_METHODS.filter((m) => m !== "שובר מתנה").map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </Select>
                </FormField>
                <div className="flex flex-col justify-center rounded-[16px] bg-white px-4 py-3">
                  <span className="text-[11px] font-medium text-ink-faint">יתרה לאחר המקדמה</span>
                  <span className="font-display text-[24px] font-bold text-ink">
                    {formatILS(Math.max(0, numericPrice - numericDeposit))}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        <FormField label="הערות פנימיות">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="הערות לצוות בלבד"
            className="!min-h-[66px]"
          />
        </FormField>
      </form>
    </Modal>
  );
}
