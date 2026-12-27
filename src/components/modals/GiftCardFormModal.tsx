import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Gift, Sparkles } from "lucide-react";
import { useApp } from "../../store/AppStore";
import type { GiftCardDesign, GiftCardType } from "../../types";
import { GIFT_CARD_DESIGNS } from "../../lib/constants";
import { addMonths, cn, formatILS, fullName, generateGiftCode, todayISO } from "../../lib/format";
import { Button, FieldGroup, FormField, Input, Modal, Select, Textarea } from "../ui";
import { GiftCardVisual } from "../GiftCardVisual";

const SERVICE_PRESETS = [
  { name: "חפיפה וסירוק", unitPrice: 380 },
  { name: "טיפול שיקום לשיער", unitPrice: 450 },
  { name: "תסרוקת לאירוע", unitPrice: 650 },
  { name: "תיקון והתאמה", unitPrice: 350 },
];

const DESIGNS: GiftCardDesign[] = ["blush", "noir", "gold", "sage"];

export function GiftCardFormModal({ cardId, onClose }: { cardId?: string; onClose: () => void }) {
  const { state, addGiftCard, updateGiftCard } = useApp();
  const navigate = useNavigate();
  const existing = cardId ? state.giftCards.find((g) => g.id === cardId) : undefined;
  const [autoCode] = useState(() => generateGiftCode());

  const [type, setType] = useState<GiftCardType>(existing?.type ?? "gift");
  const [design, setDesign] = useState<GiftCardDesign>(existing?.design ?? "blush");
  const [recipientName, setRecipientName] = useState(existing?.recipientName ?? "");
  const [customerId, setCustomerId] = useState(existing?.customerId ?? "");
  const [title, setTitle] = useState(existing?.title ?? "");
  const [amount, setAmount] = useState(existing?.type === "gift" ? String(existing.initialValue) : "500");
  const [serviceIdx, setServiceIdx] = useState(() => {
    const idx = SERVICE_PRESETS.findIndex((s) => s.name === existing?.serviceName);
    return idx >= 0 ? idx : 0;
  });
  const [unitPrice, setUnitPrice] = useState(
    existing?.unitPrice ? String(existing.unitPrice) : String(SERVICE_PRESETS[0].unitPrice),
  );
  const [treatments, setTreatments] = useState(existing?.treatmentsTotal ? String(existing.treatmentsTotal) : "10");
  const [expiresAt, setExpiresAt] = useState(existing?.expiresAt ?? addMonths(todayISO(), 12));
  const [message, setMessage] = useState(existing?.message ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const numericAmount = Math.max(0, Number(amount) || 0);
  const numericUnitPrice = Math.max(0, Number(unitPrice) || 0);
  const numericTreatments = Math.max(0, Math.round(Number(treatments) || 0));
  const serviceName = SERVICE_PRESETS[serviceIdx].name;

  const previewCard = useMemo(() => {
    if (existing) return existing;
    return {
      type,
      design,
      title: title.trim() || (type === "gift" ? "שובר מתנה" : `כרטיסיית ${serviceName}`),
      recipientName: recipientName.trim() || "שם המקבלת",
      code: autoCode,
      balance: type === "gift" ? numericAmount : 0,
      initialValue: type === "gift" ? numericAmount : 0,
      treatmentsLeft: type === "service" ? numericTreatments : undefined,
      treatmentsTotal: type === "service" ? numericTreatments : undefined,
      serviceName: type === "service" ? serviceName : undefined,
      expiresAt,
      message,
      cancelled: false,
    };
  }, [existing, type, design, title, recipientName, autoCode, numericAmount, numericTreatments, serviceName, expiresAt, message]);

  function chooseCustomer(id: string) {
    setCustomerId(id);
    const c = state.customers.find((x) => x.id === id);
    if (c) setRecipientName(fullName(c));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!recipientName.trim()) errs.recipientName = "יש להזין שם מקבלת";
    if (!existing) {
      if (type === "gift" && numericAmount <= 0) errs.amount = "יש להזין סכום לשובר";
      if (type === "service" && numericTreatments <= 0) errs.treatments = "יש להזין מספר טיפולים";
      if (!expiresAt) errs.expires = "יש לבחור תוקף";
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const finalTitle = title.trim() || (type === "gift" ? "שובר מתנה" : `כרטיסיית ${serviceName}`);

    if (existing) {
      updateGiftCard(existing.id, {
        design,
        recipientName: recipientName.trim(),
        customerId: customerId || undefined,
        title: finalTitle,
        expiresAt,
        message: message.trim() || undefined,
      });
      onClose();
      return;
    }

    const created = addGiftCard({
      type,
      design,
      recipientName: recipientName.trim(),
      customerId: customerId || undefined,
      title: finalTitle,
      initialValue: type === "gift" ? numericAmount : undefined,
      unitPrice: type === "service" ? numericUnitPrice : undefined,
      treatmentsTotal: type === "service" ? numericTreatments : undefined,
      serviceName: type === "service" ? serviceName : undefined,
      message: message.trim() || undefined,
      expiresAt,
      code: autoCode,
    });
    onClose();
    navigate(`/cards?card=${created.id}`);
  }

  return (
    <Modal
      onClose={onClose}
      size="2xl"
      icon={<Gift size={20} />}
      title={existing ? "עריכת כרטיס" : "הנפקת כרטיס חדש"}
      subtitle={
        existing
          ? "עדכני עיצוב, נמענת, תוקף והודעה אישית. היתרה והמימושים אינם משתנים."
          : "שובר מתנה או כרטיסיית טיפולים — עם תצוגה חיה לפני ההנפקה."
      }
      footer={
        <>
          <p className="text-[12px] text-ink-faint">
            {existing ? `קוד כרטיס: ${existing.code}` : `קוד הכרטיס שיונפק: ${autoCode}`}
          </p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="gift-card-form" variant="primary">
              <Check size={16} />
              {existing ? "שמירת שינויים" : "הנפקת הכרטיס"}
            </Button>
          </div>
        </>
      }
    >
      <form id="gift-card-form" onSubmit={submit} className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,380px)_1fr]">
        {/* תצוגה חיה */}
        <aside className="h-fit lg:sticky lg:top-0">
          <div className="mb-3 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-faint">
            <Sparkles size={12} className="text-gold" />
            תצוגה חיה
          </div>
          <div className="rounded-[26px] bg-gradient-to-b from-[#f6efe8] to-[#efe5dc] p-4">
            <GiftCardVisual card={previewCard} />
            {previewCard.message && (
              <div className="mt-4 rounded-[16px] border border-white bg-white/70 px-4 py-3 text-center">
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-faint">הודעה אישית</div>
                <p className="mt-1 font-display text-[15px] italic leading-relaxed text-ink">״{previewCard.message}״</p>
              </div>
            )}
          </div>
          <div className="mt-4 rounded-[18px] bg-rose-soft/70 px-4 py-3 text-[12px] leading-relaxed text-rose-dark">
            הכרטיס יישמר מיד ויופיע בעמוד הכרטיסים. אפשר להדפיס, לשלוח בוואטסאפ או לממש אותו בכרטיס הלקוחה.
          </div>
        </aside>

        <div className="space-y-5">
          {!existing && (
            <div>
              <span className="label">סוג הכרטיס</span>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { value: "gift" as const, title: "שובר מתנה", desc: "יתרה כספית לשימוש חופשי בסלון" },
                    { value: "service" as const, title: "כרטיסיית טיפולים", desc: "חבילת טיפולים במחיר מוזל" },
                  ]
                ).map((opt) => {
                  const active = type === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setType(opt.value)}
                      className={cn(
                        "rounded-[18px] border p-4 text-right transition-all",
                        active
                          ? "border-rose bg-rose-soft/70 shadow-[inset_0_0_0_1px_#a9586c]"
                          : "border-line bg-white hover:border-[#d6c5bb]",
                      )}
                    >
                      <div className={cn("text-[14px] font-bold", active ? "text-rose-dark" : "text-ink")}>{opt.title}</div>
                      <div className="mt-1 text-[11.5px] leading-relaxed text-ink-soft">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {type === "gift" ? (
            <FieldGroup title="פרטי השובר">
              <FormField label="סכום השובר (₪)" required error={errors.amount}>
                <div className="relative">
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-display text-[18px] font-bold text-ink-soft">₪</span>
                  <input
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value.replace(/[^\d.]/g, ""));
                      setErrors((er) => ({ ...er, amount: "" }));
                    }}
                    inputMode="decimal"
                    disabled={Boolean(existing)}
                    className="field !h-[52px] pr-10 text-left font-display !text-[24px] font-bold disabled:bg-cream disabled:opacity-70"
                    dir="ltr"
                  />
                </div>
                {!existing && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[250, 500, 750, 1000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          setAmount(String(v));
                          setErrors((er) => ({ ...er, amount: "" }));
                        }}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition",
                          numericAmount === v
                            ? "border-rose bg-rose text-white"
                            : "border-line bg-white text-ink-soft hover:border-rose hover:text-rose-dark",
                        )}
                      >
                        {formatILS(v)}
                      </button>
                    ))}
                  </div>
                )}
              </FormField>
            </FieldGroup>
          ) : (
            <FieldGroup title="פרטי הכרטיסייה">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField label="סוג הטיפול" className="sm:col-span-3">
                  <Select
                    value={serviceIdx}
                    onChange={(e) => {
                      const idx = Number(e.target.value);
                      setServiceIdx(idx);
                      setUnitPrice(String(SERVICE_PRESETS[idx].unitPrice));
                    }}
                    disabled={Boolean(existing)}
                  >
                    {SERVICE_PRESETS.map((s, i) => (
                      <option key={s.name} value={i}>
                        {s.name} · {formatILS(s.unitPrice)} לטיפול
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="מספר טיפולים" required error={errors.treatments}>
                  <Input
                    value={treatments}
                    onChange={(e) => {
                      setTreatments(e.target.value.replace(/[^\d]/g, ""));
                      setErrors((er) => ({ ...er, treatments: "" }));
                    }}
                    inputMode="numeric"
                    disabled={Boolean(existing)}
                    dir="ltr"
                    className="text-right"
                  />
                </FormField>
                <FormField label="שווי טיפול (₪)" hint="משמש לחישוב שווי הכרטיסייה.">
                  <Input
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value.replace(/[^\d.]/g, ""))}
                    inputMode="decimal"
                    disabled={Boolean(existing)}
                    dir="ltr"
                    className="text-right"
                  />
                </FormField>
                <div className="flex flex-col justify-center rounded-[16px] bg-white px-4 py-3">
                  <span className="text-[11px] font-medium text-ink-faint">שווי כולל</span>
                  <span className="font-display text-[22px] font-bold text-ink">
                    {formatILS(numericUnitPrice * numericTreatments)}
                  </span>
                </div>
              </div>
            </FieldGroup>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="לקוחה משויכת" hint="אופציונלי — משייכת את הכרטיס לכרטיס הלקוחה.">
              <Select value={customerId} onChange={(e) => chooseCustomer(e.target.value)}>
                <option value="">ללא שיוך ללקוחה</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {fullName(c)} · {c.city}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="שם המקבלת" required error={errors.recipientName}>
              <Input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="למי השובר מיועד?"
              />
            </FormField>
            <FormField label="כותרת הכרטיס" hint="אם תישאר ריקה — תיווצר כותרת אוטומטית.">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={type === "gift" ? "שובר מתנה" : `כרטיסיית ${serviceName}`}
              />
            </FormField>
            <FormField label="בתוקף עד" error={errors.expires}>
              <Input type="date" value={expiresAt} min={existing ? undefined : todayISO()} onChange={(e) => setExpiresAt(e.target.value)} />
            </FormField>
          </div>

          <FormField label="הודעה אישית" hint="תוצג בתצוגת הכרטיס וניתן לצרף אותו למשלוח.">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="לדוגמה: מזל טוב ליום ההולדת — שתמיד תאירי!"
              className="!min-h-[70px]"
            />
          </FormField>

          <div>
            <span className="label">עיצוב הכרטיס</span>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {DESIGNS.map((key) => {
                const d = GIFT_CARD_DESIGNS[key];
                const active = design === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDesign(key)}
                    className={cn(
                      "group relative overflow-hidden rounded-[16px] border-2 p-2.5 text-right transition-all",
                      active ? "border-ink" : "border-transparent hover:border-line",
                    )}
                  >
                    <div
                      className="relative h-[56px] w-full overflow-hidden rounded-[11px] shadow-sm"
                      style={{ background: d.bg }}
                    >
                      <div className="pattern-dots absolute inset-0 opacity-40" />
                      <span
                        className="absolute bottom-1.5 right-2.5 font-display text-[17px] font-bold"
                        style={{ color: d.ink }}
                      >
                        ש
                      </span>
                      <span
                        className="absolute left-2.5 top-2 h-2 w-2 rounded-full"
                        style={{ backgroundColor: d.accent }}
                      />
                      {active && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/10">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-ink shadow">
                            <Check size={14} strokeWidth={3} />
                          </span>
                        </span>
                      )}
                    </div>
                    <div className={cn("mt-1.5 text-center text-[11.5px] font-semibold", active ? "text-ink" : "text-ink-soft")}>
                      {d.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
