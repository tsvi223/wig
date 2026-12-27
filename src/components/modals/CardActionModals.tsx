import { useState, type FormEvent } from "react";
import { AlertCircle, Check, PlusCircle, Ticket } from "lucide-react";
import { useApp } from "../../store/AppStore";
import { cn, formatDayMonth, formatILS, fullName } from "../../lib/format";
import { orderBalance } from "../../lib/selectors";
import { Button, FormField, Input, Modal, Select } from "../ui";
import { GiftCardVisual } from "../GiftCardVisual";

export function RedeemCardModal({ cardId, onClose }: { cardId: string; onClose: () => void }) {
  const { state, redeemGiftCard } = useApp();
  const card = state.giftCards.find((g) => g.id === cardId);
  const customer = card?.customerId ? state.customers.find((c) => c.id === card.customerId) : undefined;
  const isGift = card?.type === "gift";

  const [amount, setAmount] = useState(() => (card && card.type === "gift" ? String(card.balance) : ""));
  const [units, setUnits] = useState("1");
  const [orderId, setOrderId] = useState("");
  const [description, setDescription] = useState(() => {
    if (!card) return "מימוש בכרטיס";
    return card.type === "gift" ? "מימוש שובר מתנה" : `מימוש — ${card.serviceName ?? "טיפול"}`;
  });
  const [error, setError] = useState("");

  if (!card) return null;

  const openOrders = card.customerId
    ? state.orders
        .filter((o) => o.customerId === card.customerId && o.status !== "בוטלה" && orderBalance(state, o) > 0)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    : [];

  const numericAmount = Math.max(0, Number(amount) || 0);
  const numericUnits = Math.max(0, Math.round(Number(units) || 0));
  const afterGift = Math.max(0, card.balance - numericAmount);
  const afterUnits = Math.max(0, (card.treatmentsLeft ?? 0) - numericUnits);
  const paymentValue = isGift ? numericAmount : numericUnits * (card.unitPrice ?? 0);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (isGift && (numericAmount <= 0 || numericAmount > card!.balance)) {
      setError(`יש להזין סכום בין ₪1 ל־${formatILS(card!.balance)}`);
      return;
    }
    if (!isGift && (numericUnits <= 0 || numericUnits > (card!.treatmentsLeft ?? 0))) {
      setError(`אפשר לממש בין טיפול אחד ל־${card!.treatmentsLeft} טיפולים`);
      return;
    }
    const res = redeemGiftCard(card!.id, {
      amount: isGift ? numericAmount : undefined,
      units: isGift ? undefined : numericUnits,
      description: description.trim() || "מימוש בכרטיס",
      orderId: orderId || undefined,
    });
    if (!res.ok) {
      setError(res.error ?? "לא ניתן לממש את הכרטיס");
      return;
    }
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      size="md"
      icon={<Ticket size={20} />}
      title="מימוש בכרטיס"
      subtitle={`${card.title} · ${card.recipientName}`}
      footer={
        <>
          <div className="text-[12px] text-ink-faint">הפעולה תירשם בהיסטוריית הכרטיס</div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="redeem-form" variant="primary">
              <Check size={16} />
              מימוש {isGift ? formatILS(numericAmount) : `${numericUnits} טיפולים`}
            </Button>
          </div>
        </>
      }
    >
      <form id="redeem-form" onSubmit={submit} className="space-y-5">
        <div className="mx-auto max-w-[330px]">
          <GiftCardVisual card={card} />
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-[14px] bg-[#faeaea] px-3.5 py-3 text-[12.5px] font-medium text-[#984343]">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {isGift ? (
          <FormField label="סכום למימוש (₪)">
            <div className="relative">
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-display text-[19px] font-bold text-ink-soft">₪</span>
              <input
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.replace(/[^\d.]/g, ""));
                  setError("");
                }}
                inputMode="decimal"
                className="field !h-[54px] pr-10 text-left font-display !text-[26px] font-bold"
                dir="ltr"
                autoFocus
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAmount(String(card.balance))}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition hover:border-rose hover:text-rose-dark"
              >
                מימוש מלא · {formatILS(card.balance)}
              </button>
              {[100, 250, 500]
                .filter((v) => v < card.balance)
                .map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmount(String(v))}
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
          </FormField>
        ) : (
          <FormField label="מספר טיפולים למימוש">
            <Input
              value={units}
              onChange={(e) => {
                setUnits(e.target.value.replace(/[^\d]/g, ""));
                setError("");
              }}
              inputMode="numeric"
              className="!h-[54px] text-center font-display !text-[24px] font-bold"
              dir="ltr"
              autoFocus
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[1, 2, 3].filter((v) => v < (card.treatmentsLeft ?? 0)).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setUnits(String(v))}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition",
                    numericUnits === v
                      ? "border-rose bg-rose text-white"
                      : "border-line bg-white text-ink-soft hover:border-rose hover:text-rose-dark",
                  )}
                >
                  {v} טיפולים
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUnits(String(card.treatmentsLeft ?? 0))}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition hover:border-rose hover:text-rose-dark"
              >
                כל יתרת הכרטיס ({card.treatmentsLeft})
              </button>
            </div>
          </FormField>
        )}

        <FormField label="תיאור המימוש">
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="לדוגמה: חפיפה וסירוק" />
        </FormField>

        <FormField
          label="שיוך להזמנה פתוחה (אופציונלי)"
          hint={
            card.customerId
              ? "אם תבחרי הזמנה, ייווצר רישום תשלום בשובר המתנה והיתרה בכרטיס הלקוחה תקטן."
              : "הכרטיס אינו משויך ללקוחה — המימוש יתועד בכרטיס בלבד."
          }
        >
          <Select value={orderId} onChange={(e) => setOrderId(e.target.value)} disabled={!card.customerId || openOrders.length === 0}>
            <option value="">ללא שיוך להזמנה — מימוש בקופה</option>
            {openOrders.map((o) => (
              <option key={o.id} value={o.id}>
                #{o.number} · {o.title} · יתרה {formatILS(orderBalance(state, o))}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="grid grid-cols-2 gap-3 rounded-[18px] bg-[#fbf7f3] p-4">
          <div>
            <div className="text-[11px] font-medium text-ink-faint">{isGift ? "יתרה לפני המימוש" : "טיפולים לפני המימוש"}</div>
            <div className="mt-0.5 font-display text-[21px] font-bold text-ink">
              {isGift ? formatILS(card.balance) : card.treatmentsLeft}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-ink-faint">{isGift ? "יתרה אחרי המימוש" : "טיפולים אחרי המימוש"}</div>
            <div className="mt-0.5 font-display text-[21px] font-bold text-rose-dark">
              {isGift ? formatILS(afterGift) : afterUnits}
            </div>
          </div>
          {orderId && paymentValue > 0 && (
            <div className="col-span-2 border-t border-line-soft pt-3 text-[12px] text-ink-soft">
              ישויך תשלום על סך <b className="text-ink">{formatILS(paymentValue)}</b> להזמנה הנבחרת
              {customer ? ` של ${fullName(customer)}` : ""}.
            </div>
          )}
          <div className="col-span-2 text-[11px] text-ink-faint">בתוקף עד {formatDayMonth(card.expiresAt)}</div>
        </div>
      </form>
    </Modal>
  );
}

export function TopUpModal({ cardId, onClose }: { cardId: string; onClose: () => void }) {
  const { state, topUpGiftCard } = useApp();
  const card = state.giftCards.find((g) => g.id === cardId);
  const [amount, setAmount] = useState("250");
  const [error, setError] = useState("");
  if (!card) return null;

  const numeric = Math.max(0, Number(amount) || 0);
  const newBalance = card.balance + numeric;

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (numeric <= 0) {
      setError("יש להזין סכום טעינה גדול מאפס");
      return;
    }
    const res = topUpGiftCard(card!.id, numeric);
    if (!res.ok) {
      setError(res.error ?? "לא ניתן לטעון את הכרטיס");
      return;
    }
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      size="sm"
      icon={<PlusCircle size={20} />}
      title="טעינת יתרה"
      subtitle={`${card.title} · ${card.recipientName}`}
      footer={
        <>
          <div className="text-[12px] text-ink-faint">קוד {card.code}</div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="topup-form" variant="primary">
              <Check size={16} />
              טעינה של {formatILS(numeric)}
            </Button>
          </div>
        </>
      }
    >
      <form id="topup-form" onSubmit={submit} className="space-y-5">
        {error && (
          <div className="flex items-start gap-2.5 rounded-[14px] bg-[#faeaea] px-3.5 py-3 text-[12.5px] font-medium text-[#984343]">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}
        <FormField label="סכום לטעינה (₪)">
          <div className="relative">
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-display text-[19px] font-bold text-ink-soft">₪</span>
            <input
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value.replace(/[^\d.]/g, ""));
                setError("");
              }}
              inputMode="decimal"
              className="field !h-[54px] pr-10 text-left font-display !text-[26px] font-bold"
              dir="ltr"
              autoFocus
            />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {[100, 250, 500, 1000].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAmount(String(v))}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition",
                  numeric === v
                    ? "border-rose bg-rose text-white"
                    : "border-line bg-white text-ink-soft hover:border-rose hover:text-rose-dark",
                )}
              >
                {formatILS(v)}
              </button>
            ))}
          </div>
        </FormField>
        <div className="grid grid-cols-2 gap-3 rounded-[18px] bg-[#fbf7f3] p-4">
          <div>
            <div className="text-[11px] font-medium text-ink-faint">יתרה נוכחית</div>
            <div className="mt-0.5 font-display text-[22px] font-bold text-ink">{formatILS(card.balance)}</div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-ink-faint">יתרה אחרי הטעינה</div>
            <div className="mt-0.5 font-display text-[22px] font-bold text-sage">₪{newBalance.toLocaleString("en-US")}</div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
