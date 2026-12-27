import { useState, type FormEvent } from "react";
import { Check, Gem, Sparkles } from "lucide-react";
import { useApp } from "../../store/AppStore";
import type { Wig } from "../../types";
import {
  CAP_SIZES,
  CONSTRUCTIONS,
  HAIR_TYPES,
  TEXTURES,
  VENDORS,
  WIG_COLORS,
  WIG_STATUSES,
  WIG_STATUS_META,
  WIG_TYPES,
} from "../../lib/constants";
import { cn, formatILS, fullName, todayISO } from "../../lib/format";
import { Button, FormField, Input, Modal, Select, Textarea } from "../ui";
import { WigIllustration } from "../WigIllustration";

function deriveArt(type: Wig["type"], texture: Wig["texture"], length: number): Wig["artVariant"] {
  if (type === "טופרס") return "topper";
  if (texture === "מתולתל" || texture === "פריז") return "curly";
  if (length > 0 && length <= 32) return "bob";
  if (texture === "גלי") return "long-wavy";
  return "long-straight";
}

export function WigFormModal({
  wigId,
  customerId: initialCustomerId,
  onClose,
}: {
  wigId?: string;
  customerId?: string;
  onClose: () => void;
}) {
  const { state, addWig, updateWig } = useApp();
  const existing = wigId ? state.wigs.find((w) => w.id === wigId) : undefined;
  const defaultColor = WIG_COLORS[3];

  const [model, setModel] = useState(existing?.model ?? "");
  const [code, setCode] = useState(existing?.code ?? "");
  const [vendor, setVendor] = useState(existing?.vendor ?? VENDORS[0]);
  const [customerId, setCustomerId] = useState(existing?.customerId ?? initialCustomerId ?? "");
  const [type, setType] = useState<Wig["type"]>(existing?.type ?? "פאה מלאה");
  const [hairType, setHairType] = useState<Wig["hairType"]>(existing?.hairType ?? "שיער טבעי");
  const [colorName, setColorName] = useState(existing?.colorName ?? defaultColor.name);
  const [colorHex, setColorHex] = useState(existing?.colorHex ?? defaultColor.hex);
  const [length, setLength] = useState(existing ? String(existing.length) : "45");
  const [capSize, setCapSize] = useState<Wig["capSize"]>(existing?.capSize ?? "M");
  const [texture, setTexture] = useState<Wig["texture"]>(existing?.texture ?? "גלי");
  const [construction, setConstruction] = useState<Wig["construction"]>(existing?.construction ?? "לייס פרונט");
  const [status, setStatus] = useState<Wig["status"]>(existing?.status ?? (initialCustomerId ? "אצל הלקוחה" : "במלאי"));
  const [price, setPrice] = useState(existing ? String(existing.price) : "");
  const [cost, setCost] = useState(existing ? String(existing.cost) : "");
  const [receivedAt, setReceivedAt] = useState(existing?.receivedAt ?? todayISO());
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const numericLength = Number(length) || 0;
  const numericPrice = Number(price) || 0;
  const numericCost = Number(cost) || 0;
  const artVariant = deriveArt(type, texture, numericLength);
  const margin = numericPrice - numericCost;

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!model.trim()) errs.model = "יש להזין שם דגם";
    if (numericLength <= 0) errs.length = "יש להזין אורך בס״מ";
    if (price !== "" && numericPrice < 0) errs.price = "מחיר אינו תקין";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      model: model.trim(),
      code: code.trim() || existing?.code || "",
      vendor,
      customerId: customerId || undefined,
      type,
      hairType,
      colorName,
      colorHex,
      length: numericLength,
      capSize,
      texture,
      construction,
      status,
      price: numericPrice,
      cost: numericCost,
      receivedAt,
      notes: notes.trim(),
      artVariant,
    };

    if (existing) {
      updateWig(existing.id, payload);
    } else {
      addWig({ ...payload, code: payload.code || undefined });
    }
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      size="xl"
      icon={<Gem size={20} />}
      title={existing ? `עריכת פאה ${existing.code}` : "הוספת פאה"}
      subtitle={
        existing
          ? "עדכני פרטים מקצועיים, סטטוס ושיוך ללקוחה."
          : "הוסיפי פאה למלאי או שייכי אותה ישירות לכרטיס לקוחה."
      }
      footer={
        <>
          <p className="text-[12px] text-ink-faint">
            {existing ? existing.code : "קוד פאה יוקצה אוטומטית אם יישאר ריק"}
          </p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="wig-form" variant="primary">
              <Check size={16} />
              {existing ? "שמירת שינויים" : "הוספת הפאה"}
            </Button>
          </div>
        </>
      }
    >
      <form id="wig-form" onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_270px]">
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="שם הדגם" required error={errors.model} className="sm:col-span-2">
              <Input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="לדוגמה: גלים רכים · Soft Waves"
                autoFocus
              />
            </FormField>
            <FormField label="קוד פאה" hint={existing ? "אפשר לעדכן את הקוד הייחודי." : "אופציונלי — יוקצה אוטומטית."}>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={existing ? existing.code : "SH-1054"}
                dir="ltr"
                className="text-right font-mono"
              />
            </FormField>
            <FormField label="ספק / מותג">
              <Select value={vendor} onChange={(e) => setVendor(e.target.value)}>
                {VENDORS.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <FormField label="סוג מוצר">
              <Select value={type} onChange={(e) => setType(e.target.value as Wig["type"])}>
                {WIG_TYPES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="סוג שיער">
              <Select value={hairType} onChange={(e) => setHairType(e.target.value as Wig["hairType"])}>
                {HAIR_TYPES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="מרקם">
              <Select value={texture} onChange={(e) => setTexture(e.target.value as Wig["texture"])}>
                {TEXTURES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="גוון">
              <Select
                value={colorName}
                onChange={(e) => {
                  const c = WIG_COLORS.find((x) => x.name === e.target.value);
                  if (c) {
                    setColorName(c.name);
                    setColorHex(c.hex);
                  }
                }}
              >
                {WIG_COLORS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="אורך (ס״מ)" required error={errors.length}>
              <Input
                value={length}
                onChange={(e) => setLength(e.target.value.replace(/[^\d.]/g, ""))}
                inputMode="decimal"
                dir="ltr"
                className="text-right"
              />
            </FormField>
            <FormField label="מידת כובע">
              <Select value={capSize} onChange={(e) => setCapSize(e.target.value as Wig["capSize"])}>
                {CAP_SIZES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="מבנה הבסיס" className="col-span-2 sm:col-span-1">
              <Select value={construction} onChange={(e) => setConstruction(e.target.value as Wig["construction"])}>
                {CONSTRUCTIONS.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="סטטוס">
              <Select value={status} onChange={(e) => setStatus(e.target.value as Wig["status"])}>
                {WIG_STATUSES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="שיוך ללקוחה">
              <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">לא משויכת — במלאי</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {fullName(c)}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <FormField label="מחיר מכירה (₪)" error={errors.price}>
              <Input
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))}
                inputMode="decimal"
                placeholder="0"
                dir="ltr"
                className="text-right"
              />
            </FormField>
            <FormField label="עלות רכש (₪)">
              <Input
                value={cost}
                onChange={(e) => setCost(e.target.value.replace(/[^\d.]/g, ""))}
                inputMode="decimal"
                placeholder="0"
                dir="ltr"
                className="text-right"
              />
            </FormField>
            <FormField label="תאריך קבלה">
              <Input type="date" value={receivedAt} onChange={(e) => setReceivedAt(e.target.value)} />
            </FormField>
          </div>

          <FormField label="הערות">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="מאפיינים מיוחדים, מצב הפאה, היסטוריית טיפולים"
              className="!min-h-[72px]"
            />
          </FormField>
        </div>

        {/* תצוגה חיה */}
        <aside className="h-fit rounded-[24px] border border-line bg-gradient-to-b from-[#fbf5f0] to-[#f4ece5] p-4">
          <div className="mb-1 flex items-center justify-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-faint">
            <Sparkles size={12} className="text-gold" />
            תצוגה חיה
          </div>
          <div className="relative mx-auto flex aspect-square w-full max-w-[220px] items-center justify-center">
            <WigIllustration variant={artVariant} color={colorHex} className="h-full w-full" />
          </div>
          <div className="mt-1 text-center">
            <div className="font-display text-[19px] font-bold leading-tight text-ink">
              {model.trim() || "שם הדגם יופיע כאן"}
            </div>
            <div className="mt-1 text-[12px] text-ink-soft">
              {colorName} · {texture} · {numericLength || "—"} ס״מ
            </div>
          </div>
          <div className="mt-4 space-y-2 rounded-[16px] bg-white/80 p-3.5 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-ink-faint">סוג</span>
              <span className="font-semibold text-ink">{type}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-faint">מידה</span>
              <span className="font-semibold text-ink">{capSize}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-faint">סטטוס</span>
              <span
                className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: WIG_STATUS_META[status].soft, color: WIG_STATUS_META[status].color }}
              >
                {status}
              </span>
            </div>
            <div className="h-px bg-line-soft" />
            <div className="flex items-center justify-between">
              <span className="text-ink-faint">מחיר מכירה</span>
              <span className="font-bold text-ink">{numericPrice ? formatILS(numericPrice) : "—"}</span>
            </div>
            {numericCost > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-ink-faint">רווח גולמי</span>
                <span className={cn("font-bold", margin >= 0 ? "text-sage" : "text-[#a84e4e]")}>
                  {formatILS(margin)}
                </span>
              </div>
            )}
          </div>
        </aside>
      </form>
    </Modal>
  );
}
