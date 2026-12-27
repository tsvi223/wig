import { useMemo, useState, type FormEvent } from "react";
import {
  Banknote,
  Building2,
  Check,
  CreditCard,
  FileText,
  ReceiptText,
  Smartphone,
  Ticket,
  Wallet,
} from "lucide-react";
import { useApp } from "../../store/AppStore";
import type { Payment, PaymentMethod } from "../../types";
import { CARD_BRAND_META, PAYMENT_METHODS } from "../../lib/constants";
import {
  cn,
  formatILS,
  formatPhone,
  fullName,
  todayISO,
} from "../../lib/format";
import { customerBalance, customerPaid, customerTotal, orderBalance, orderPaid } from "../../lib/selectors";
import { Button, FormField, Input, Modal, Select, Textarea } from "../ui";

const METHOD_ICONS: Record<PaymentMethod, typeof CreditCard> = {
  "מזומן": Banknote,
  "כרטיס אשראי": CreditCard,
  "צ׳ק": FileText,
  "העברה בנקאית": Building2,
  "ביט": Smartphone,
  "שובר מתנה": Ticket,
};

export function PaymentModal({
  customerId,
  orderId,
  cardId: initialCardId,
  onClose,
}: {
  customerId?: string;
  orderId?: string;
  cardId?: string;
  onClose: () => void;
}) {
  const { state, addPayment } = useApp();
  const initialCard = initialCardId ? state.savedCards.find((c) => c.id === initialCardId) : undefined;
  const [customerIdState, setCustomerIdState] = useState(
    customerId || initialCard?.customerId || state.customers[0]?.id || "",
  );
  const [orderIdState, setOrderIdState] = useState(orderId || "");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>(initialCard ? "כרטיס אשראי" : "כרטיס אשראי");
  const [date, setDate] = useState(todayISO());
  const [status, setStatus] = useState<Payment["status"]>("שולם");
  const [installments, setInstallments] = useState("1");
  const [cardId, setCardId] = useState(initialCard?.id ?? "");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const customer = state.customers.find((c) => c.id === customerIdState);
  const customerSavedCards = state.savedCards.filter((c) => c.customerId === customerIdState);
  const openOrders = useMemo(
    () =>
      state.orders
        .filter((o) => o.customerId === customerIdState && o.status !== "בוטלה" && orderBalance(state, o) > 0)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [state, customerIdState],
  );

  const selectedOrder = state.orders.find((o) => o.id === orderIdState);
  const totalAll = customerIdState ? customerTotal(state, customerIdState) : 0;
  const paidAll = customerIdState ? customerPaid(state, customerIdState) : 0;
  const balanceAll = customerIdState ? customerBalance(state, customerIdState) : 0;

  const numericAmount = Math.max(0, Number(amount) || 0);
  const orderTotal = selectedOrder?.price ?? 0;
  const orderPaidAmount = selectedOrder ? orderPaid(state, selectedOrder.id) : 0;
  const orderRemaining = selectedOrder ? Math.max(0, orderTotal - orderPaidAmount) : 0;
  const afterBalance = Math.max(0, balanceAll - numericAmount);
  const overpay = numericAmount > 0 && (selectedOrder ? numericAmount > orderRemaining : numericAmount > balanceAll);
  const selectedCard = customerSavedCards.find((c) => c.id === cardId);

  function changeCustomer(id: string) {
    setCustomerIdState(id);
    setOrderIdState("");
    setCardId("");
    if (id !== customerIdState) setAmount("");
  }

  function chooseAmount(value: number) {
    setAmount(String(Math.max(0, Math.round(value))));
    setErrors((e) => ({ ...e, amount: "" }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!customerIdState) errs.customer = "יש לבחור לקוחה";
    if (numericAmount <= 0) errs.amount = "יש להזין סכום גדול מאפס";
    if (!date) errs.date = "יש לבחור תאריך";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    addPayment({
      customerId: customerIdState,
      orderId: orderIdState || undefined,
      amount: numericAmount,
      method,
      date,
      status,
      installments: method === "כרטיס אשראי" ? Number(installments) : undefined,
      cardId: method === "כרטיס אשראי" && cardId ? cardId : undefined,
      cardLast4: method === "כרטיס אשראי" && selectedCard ? selectedCard.last4 : undefined,
      reference: reference.trim() || undefined,
      note: note.trim() || undefined,
    });
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      size="xl"
      icon={<ReceiptText size={20} />}
      title={selectedCard ? "חיוב בכרטיס שמור" : "רישום תשלום"}
      subtitle={
        selectedCard
          ? `${selectedCard.brand} •••• ${selectedCard.last4} · בתוקף עד ${selectedCard.expiry}`
          : "רישום תשלום חדש יוריד אוטומטית את היתרה בכרטיס הלקוחה."
      }
      footer={
        <>
          <div className="text-[12px] text-ink-faint">
            {selectedOrder ? `הזמנה #${selectedOrder.number}` : "תשלום על חשבון כללי"}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="payment-form" variant="primary">
              <Check size={16} />
              רישום תשלום של {formatILS(numericAmount)}
            </Button>
          </div>
        </>
      }
    >
      <form id="payment-form" onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_270px]">
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="לקוחה" required error={errors.customer}>
              <Select value={customerIdState} onChange={(e) => changeCustomer(e.target.value)}>
                <option value="">בחירת לקוחה…</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {fullName(c)} · {formatPhone(c.phone)}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="שיוך להזמנה" hint="אפשר להשאיר כללי או לבחור הזמנה פתוחה.">
              <Select
                value={orderIdState}
                onChange={(e) => {
                  setOrderIdState(e.target.value);
                  const o = openOrders.find((x) => x.id === e.target.value);
                  if (o) chooseAmount(orderBalance(state, o));
                  else setAmount("");
                }}
                disabled={!customerIdState}
              >
                <option value="">תשלום על חשבון כללי</option>
                {openOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    #{o.number} · {o.title} · יתרה {formatILS(orderBalance(state, o))}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField label="סכום לתשלום" required error={errors.amount}>
            <div className="relative">
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-display text-[20px] font-bold text-ink-soft">
                ₪
              </span>
              <input
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.replace(/[^\d.]/g, ""));
                  setErrors((er) => ({ ...er, amount: "" }));
                }}
                inputMode="decimal"
                placeholder="0"
                className="field !h-[58px] pr-11 text-left font-display !text-[28px] font-bold tracking-tight"
                dir="ltr"
                autoFocus
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {selectedOrder ? (
                <button
                  type="button"
                  onClick={() => chooseAmount(orderRemaining)}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition hover:border-rose hover:text-rose-dark"
                >
                  מלוא יתרת ההזמנה · {formatILS(orderRemaining)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => chooseAmount(balanceAll)}
                  disabled={balanceAll <= 0}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition hover:border-rose hover:text-rose-dark disabled:opacity-40"
                >
                  מלוא היתרה הפתוחה · {formatILS(balanceAll)}
                </button>
              )}
              {[250, 500, 1000].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => chooseAmount(v)}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition hover:border-rose hover:text-rose-dark"
                >
                  {formatILS(v)}
                </button>
              ))}
            </div>
            {overpay && (
              <p className="mt-2 rounded-xl bg-gold-soft px-3 py-2 text-[12px] leading-relaxed text-[#7d5a23]">
                הסכום גבוה מהיתרה הפתוחה. התוספת תישמר כזכות בכרטיס הלקוחה.
              </p>
            )}
          </FormField>

          <div>
            <span className="label">אמצעי תשלום</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PAYMENT_METHODS.map((m) => {
                const Icon = METHOD_ICONS[m];
                const active = method === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMethod(m);
                      if (m !== "כרטיס אשראי") setCardId("");
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-[14px] border px-3 py-2.5 text-right text-[12.5px] font-semibold transition-all",
                      active
                        ? "border-ink bg-ink text-cream shadow-[0_8px_20px_-12px_rgba(36,26,29,0.7)]"
                        : "border-line bg-white text-ink-soft hover:border-[#d6c5bb] hover:text-ink",
                    )}
                  >
                    <Icon size={16} className={active ? "text-[#f3d7a8]" : "text-ink-faint"} />
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          {method === "כרטיס אשראי" && (
            <div className="grid grid-cols-1 gap-4 rounded-[18px] border border-line-soft bg-[#fcf9f6] p-4 sm:grid-cols-2">
              <FormField label="כרטיס שמור של הלקוחה" hint="המספר המלא אינו נשמר במערכת.">
                <Select
                  value={cardId}
                  onChange={(e) => setCardId(e.target.value)}
                  disabled={!customerIdState || customerSavedCards.length === 0}
                >
                  <option value="">
                    {customerSavedCards.length === 0 ? "אין כרטיסים שמורים" : "ללא כרטיס שמור (קופה / מסוף)"}
                  </option>
                  {customerSavedCards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.brand} •••• {c.last4} · {c.expiry}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="מספר תשלומים">
                <Select value={installments} onChange={(e) => setInstallments(e.target.value)}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n === 1 ? "תשלום אחד" : `${n} תשלומים`}
                    </option>
                  ))}
                </Select>
              </FormField>
              {cardId && selectedCard && (
                <div className="flex items-center gap-3 rounded-[14px] bg-white px-3 py-2.5 sm:col-span-2">
                  <span
                    className="flex h-9 w-12 items-center justify-center rounded-lg text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: CARD_BRAND_META[selectedCard.brand].color }}
                  >
                    {CARD_BRAND_META[selectedCard.brand].mark}
                  </span>
                  <div className="flex-1">
                    <div className="text-[12.5px] font-semibold text-ink" dir="ltr">
                      •••• •••• •••• {selectedCard.last4}
                    </div>
                    <div className="text-[11px] text-ink-faint">
                      {selectedCard.holderName} · בתוקף עד {selectedCard.expiry}
                    </div>
                  </div>
                  <span className="rounded-full bg-sage-soft px-2.5 py-1 text-[10.5px] font-bold text-sage">
                    כרטיס מאומת
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="תאריך תשלום" error={errors.date}>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </FormField>
            <FormField label="סטטוס">
              <Select value={status} onChange={(e) => setStatus(e.target.value as Payment["status"])}>
                <option value="שולם">שולם</option>
                <option value="ממתין">ממתין (המחאה / חיוב עתידי)</option>
              </Select>
            </FormField>
            <FormField label="אסמכתא / מספר שיק">
              <Input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="לדוגמה: צ׳ק 108"
              />
            </FormField>
          </div>

          <FormField label="הערה">
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="לדוגמה: מקדמה עבור הזמנה אישית"
              className="!min-h-[70px]"
            />
          </FormField>
        </div>

        {/* סיכום */}
        <aside className="relative h-fit overflow-hidden rounded-[22px] bg-gradient-to-br from-[#322128] via-[#3c2730] to-[#55313f] p-5 text-cream">
          <div className="pattern-dots pointer-events-none absolute inset-0 opacity-40" />
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#e7c79a]">
            <Wallet size={14} />
            סיכום תשלום
          </div>
          <div className="mt-4 font-display text-[36px] font-bold leading-none tracking-tight">
            {formatILS(numericAmount)}
          </div>
          <div className="mt-1 text-[12px] text-[#d9c5c9]">
            {customer ? fullName(customer) : "טרם נבחרה לקוחה"}
            {method ? ` · ${method}` : ""}
          </div>

          <div className="my-4 h-px bg-white/15" />
          {selectedOrder ? (
            <div className="space-y-2.5 text-[12.5px]">
              <div className="flex justify-between">
                <span className="text-[#d9c5c9]">סכום הזמנה #{selectedOrder.number}</span>
                <span className="font-semibold">{formatILS(orderTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#d9c5c9]">שולם עד כה</span>
                <span className="font-semibold">{formatILS(orderPaidAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#d9c5c9]">יתרה לפני התשלום</span>
                <span className="font-semibold">{formatILS(orderRemaining)}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 text-[12.5px]">
              <div className="flex justify-between">
                <span className="text-[#d9c5c9]">סה״כ הזמנות</span>
                <span className="font-semibold">{formatILS(totalAll)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#d9c5c9]">שולם עד כה</span>
                <span className="font-semibold">{formatILS(paidAll)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#d9c5c9]">יתרה פתוחה</span>
                <span className="font-semibold">{formatILS(balanceAll)}</span>
              </div>
            </div>
          )}

          <div className="mt-4 rounded-[16px] bg-white/10 p-4">
            <div className="text-[11px] font-medium text-[#d9c5c9]">יתרה פתוחה אחרי התשלום</div>
            <div className="mt-1 font-display text-[26px] font-bold">
              {formatILS(selectedOrder ? Math.max(0, orderRemaining - numericAmount) : afterBalance)}
            </div>
            {selectedOrder && overpay && (
              <div className="mt-1 text-[11px] text-[#f3d7a8]">יתרת זכות: {formatILS(numericAmount - orderRemaining)}</div>
            )}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[#d9c5c9]/80">
            {status === "ממתין"
              ? "התשלום יסומן כממתין ולא יופחת מהיתרה עד לאישור."
              : "התשלום ייכלל בהכנסות החודש ויופחת מהיתרה הפתוחה."}
          </p>
        </aside>
      </form>
    </Modal>
  );
}
