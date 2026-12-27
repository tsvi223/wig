import { useState, type FormEvent } from "react";
import { Check, CreditCard, Nfc, ShieldCheck } from "lucide-react";
import { useApp } from "../../store/AppStore";
import { CARD_BRAND_META } from "../../lib/constants";
import { cn, detectBrand, fullName, shade } from "../../lib/format";
import { Button, FormField, Input, Modal, Select } from "../ui";

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

export function SavedCardModal({ customerId: initialCustomerId, onClose }: { customerId?: string; onClose: () => void }) {
  const { state, addSavedCard } = useApp();
  const firstCustomer = state.customers.find((c) => c.id === initialCustomerId) ?? state.customers[0];
  const [customerId, setCustomerId] = useState(firstCustomer?.id ?? "");
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [holderName, setHolderName] = useState(firstCustomer ? fullName(firstCustomer) : "");
  const [isDefault, setIsDefault] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const digits = number.replace(/\D/g, "");
  const brand = detectBrand(digits);
  const brandMeta = CARD_BRAND_META[brand];
  const last4 = digits.slice(-4);
  const previewBrand = digits.length >= 4 ? brand : "Visa";
  const previewMeta = CARD_BRAND_META[previewBrand];
  const startColor = shade(previewMeta.color, 0.05);
  const endColor = shade(previewMeta.color, -0.42);

  function changeCustomer(id: string) {
    setCustomerId(id);
    const c = state.customers.find((x) => x.id === id);
    if (c) setHolderName(fullName(c));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!customerId) errs.customer = "יש לבחור לקוחה";
    if (digits.length < 15) errs.number = "מספר כרטיס חייב להכיל 16 ספרות";
    const expMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expMatch) {
      errs.expiry = "תוקף בפורמט MM/YY";
    } else {
      const month = Number(expMatch[1]);
      const year = 2000 + Number(expMatch[2]);
      if (month < 1 || month > 12) errs.expiry = "חודש לא תקין";
      else if (new Date(year, month, 0, 23, 59, 59).getTime() < Date.now()) errs.expiry = "הכרטיס פג תוקף";
    }
    if (!/^\d{3,4}$/.test(cvv)) errs.cvv = "3 או 4 ספרות בגב הכרטיס";
    if (!holderName.trim()) errs.holder = "יש להזין שם בעל/ת הכרטיס";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    addSavedCard({ customerId, cardNumber: digits, expiry, holderName: holderName.trim(), isDefault });
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      size="lg"
      icon={<CreditCard size={20} />}
      title="שמירת כרטיס אשראי"
      subtitle="הכרטיס יישמר באופן מאובטח לכרטיס הלקוחה, לשימוש מהיר בחיובים הבאים."
      footer={
        <>
          <div className="flex items-center gap-1.5 text-[12px] text-ink-faint">
            <ShieldCheck size={14} className="text-sage" />
            מאובטח · PCI DSS
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="saved-card-form" variant="primary">
              <Check size={16} />
              שמירת הכרטיס
            </Button>
          </div>
        </>
      }
    >
      <form id="saved-card-form" onSubmit={submit} className="grid grid-cols-1 gap-7 md:grid-cols-[260px_1fr]">
        <aside className="md:sticky md:top-0 md:h-fit">
          <div
            dir="ltr"
            className="relative aspect-[1.6/1] w-full overflow-hidden rounded-[22px] p-5 text-white shadow-[0_22px_45px_-20px_rgba(36,26,29,0.65)] transition-all duration-500"
            style={{ background: `linear-gradient(135deg, ${startColor} 0%, ${endColor} 100%)` }}
          >
            <div className="pattern-dots pointer-events-none absolute inset-0 opacity-30" />
            <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-20 -left-8 h-44 w-44 rounded-full border border-white/15" />
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-7 w-9 rounded-md bg-gradient-to-br from-[#f4db9f] to-[#c49a52] shadow-inner">
                    <div className="mx-auto mt-2 h-3 w-5 rounded-sm border border-[#a67c34]/50" />
                  </div>
                  <Nfc size={20} className="rotate-90 text-white/70" />
                </div>
                <span className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-extrabold tracking-wide backdrop-blur-sm">
                  {previewMeta.mark}
                </span>
              </div>
              <div className="font-mono text-[17px] font-semibold tracking-[0.12em] text-white/95" style={{ direction: "ltr", textAlign: "left" }}>
                {digits.length > 0
                  ? (number.padEnd(19, "•").slice(0, 19))
                  : "•••• •••• •••• ••••"}
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/55">Card holder</div>
                  <div className="mt-0.5 truncate text-[12px] font-bold uppercase tracking-wide text-white/95">
                    {holderName || "שם בעלת הכרטיס"}
                  </div>
                </div>
                <div className="shrink-0 text-left">
                  <div className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/55">Expires</div>
                  <div className="mt-0.5 font-mono text-[12px] font-bold text-white/95">{expiry || "MM/YY"}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-[18px] bg-sage-soft/70 px-4 py-3 text-[12px] leading-relaxed text-[#385445]">
            <ShieldCheck size={17} className="mt-0.5 shrink-0" />
            <span>
              המספר המלא אינו נשמר במערכת. נשמרים רק <b>4 הספרות האחרונות</b>, המותג ותוקף הכרטיס — בהתאם לתקן PCI DSS.
            </span>
          </div>
        </aside>

        <div className="space-y-4">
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

          <FormField
            label="מספר כרטיס"
            required
            error={errors.number}
            hint={digits.length >= 4 ? `זוהה כרטיס ${brand}` : "16 ספרות, ללא מקפים"}
          >
            <Input
              value={number}
              onChange={(e) => {
                setNumber(formatCardNumber(e.target.value));
                setErrors((er) => ({ ...er, number: "" }));
              }}
              placeholder="0000 0000 0000 0000"
              inputMode="numeric"
              autoComplete="cc-number"
              dir="ltr"
              className={cn("text-left font-mono tracking-[0.08em]", errors.number && "!border-[#d08a8a]")}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="תוקף" required error={errors.expiry}>
              <Input
                value={expiry}
                onChange={(e) => {
                  setExpiry(formatExpiry(e.target.value));
                  setErrors((er) => ({ ...er, expiry: "" }));
                }}
                placeholder="MM/YY"
                inputMode="numeric"
                autoComplete="cc-exp"
                dir="ltr"
                className="text-center font-mono"
              />
            </FormField>
            <FormField label="CVV" required error={errors.cvv}>
              <Input
                value={cvv}
                onChange={(e) => {
                  setCvv(e.target.value.replace(/\D/g, "").slice(0, 4));
                  setErrors((er) => ({ ...er, cvv: "" }));
                }}
                placeholder="•••"
                inputMode="numeric"
                autoComplete="cc-csc"
                type="password"
                dir="ltr"
                className="text-center font-mono"
              />
            </FormField>
          </div>

          <FormField label="שם בעלת הכרטיס" required error={errors.holder}>
            <Input
              value={holderName}
              onChange={(e) => {
                setHolderName(e.target.value);
                setErrors((er) => ({ ...er, holder: "" }));
              }}
              placeholder="כפי שמופיע על הכרטיס"
              autoComplete="cc-name"
            />
          </FormField>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[16px] border border-line bg-[#fcf9f6] px-4 py-3">
            <div>
              <div className="text-[13px] font-semibold text-ink">כרטיס ברירת מחדל</div>
              <div className="text-[11.5px] text-ink-faint">יוצע אוטומטית בחיוב הבא של הלקוחה</div>
            </div>
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-5 w-5 accent-[#a9586c]"
            />
          </label>

          <div className="rounded-[14px] bg-cream px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-soft">
            <b className="text-ink">בדיקת אבטחה:</b>{" "}
            {digits.length >= 4
              ? `כרטיס ${brandMeta.mark} •••• ${last4 || "••••"} · בתוקף ${expiry || "—"}`
              : "הזיני מספר כרטיס כדי לזהות את המותג."}
          </div>
        </div>
      </form>
    </Modal>
  );
}
