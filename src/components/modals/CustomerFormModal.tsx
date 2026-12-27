import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Ruler, UserRoundPen, UserPlus } from "lucide-react";
import { useApp } from "../../store/AppStore";
import type { Customer } from "../../types";
import {
  CUSTOMER_STATUSES,
  CUSTOMER_STATUS_META,
  PART_SIDES,
  PREF_COLORS,
  PREF_LENGTHS,
  PREF_TEXTURES,
  TAG_OPTIONS,
} from "../../lib/constants";
import { cn } from "../../lib/format";
import { Avatar, Button, FieldGroup, FormField, Input, Modal, Select, Textarea } from "../ui";

const EMPTY: Omit<Customer, "id"> = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  city: "",
  address: "",
  joinedAt: "",
  birthday: "",
  status: "חדשה",
  tags: [],
  notes: "",
  preferences: { color: "דבש טבעי", length: "בינוני", texture: "גלי", partSide: "מרכז", notes: "" },
  measurements: { circumference: "", frontToNape: "", earToEar: "", nape: "", size: "M" },
  avatarTone: 0,
};

export function CustomerFormModal({ customerId, onClose }: { customerId?: string; onClose: () => void }) {
  const { state, addCustomer, updateCustomer } = useApp();
  const navigate = useNavigate();
  const existing = customerId ? state.customers.find((c) => c.id === customerId) : undefined;

  const [form, setForm] = useState<Omit<Customer, "id">>(() =>
    existing ? { ...existing } : { ...EMPTY, joinedAt: new Date().toISOString().slice(0, 10) },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  function set<K extends keyof Omit<Customer, "id">>(key: K, value: Omit<Customer, "id">[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  function setPref(key: keyof Customer["preferences"], value: string) {
    setForm((f) => ({ ...f, preferences: { ...f.preferences, [key]: value } }));
  }
  function setMeasure(key: keyof Customer["measurements"], value: string) {
    setForm((f) => ({ ...f, measurements: { ...f.measurements, [key]: value } }));
  }
  function toggleTag(tag: string) {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.firstName.trim()) errs.firstName = "יש להזין שם פרטי";
    if (!form.lastName.trim()) errs.lastName = "יש להזין שם משפחה";
    const digits = form.phone.replace(/\D/g, "");
    if (!form.phone.trim()) errs.phone = "יש להזין טלפון";
    else if (digits.length < 9) errs.phone = "מספר הטלפון אינו תקין";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "כתובת האימייל אינה תקינה";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (existing) {
      updateCustomer(existing.id, form);
      onClose();
    } else {
      const created = addCustomer(form);
      onClose();
      navigate(`/customers/${created.id}`);
    }
  }

  return (
    <Modal
      onClose={onClose}
      size="xl"
      icon={existing ? <UserRoundPen size={20} /> : <UserPlus size={20} />}
      title={existing ? "עריכת כרטיס לקוחה" : "כרטיס לקוחה חדש"}
      subtitle={
        existing
          ? "עדכני פרטים, העדפות ומדידות — כל השינויים נשמרים בכרטיס."
          : "מלאי את הפרטים החשובים, ואפשר להשלים השאר בהמשך."
      }
      footer={
        <>
          <p className="text-[12px] text-ink-faint">שדות המסומנים בכוכבית הם שדות חובה</p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              ביטול
            </Button>
            <Button type="submit" form="customer-form" variant="primary">
              <Check size={16} />
              {existing ? "שמירת שינויים" : "יצירת כרטיס לקוחה"}
            </Button>
          </div>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="space-y-5">
        {/* כותרת זהות */}
        <div className="flex flex-col items-center gap-4 rounded-[22px] bg-gradient-to-l from-[#fbf1f2] via-[#fdf8f5] to-[#fbf6ef] p-5 sm:flex-row">
          <Avatar
            firstName={form.firstName || "?"}
            lastName={form.lastName}
            tone={form.avatarTone}
            size="xl"
            className="!ring-4 !ring-white shadow-md"
          />
          <div className="flex-1 text-center sm:text-right">
            <div className="font-display text-[22px] font-bold text-ink">
              {form.firstName || form.lastName ? `${form.firstName} ${form.lastName}`.trim() : "לקוחה חדשה"}
            </div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
              כל פאה, הזמנה, תור ותשלום יתחברו אוטומטית לכרטיס הזה.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
              {CUSTOMER_STATUSES.map((s) => {
                const meta = CUSTOMER_STATUS_META[s];
                const active = form.status === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => set("status", s)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all",
                      active ? "ring-2 ring-offset-1 ring-offset-white" : "opacity-65 hover:opacity-100",
                    )}
                    style={{
                      backgroundColor: meta.soft,
                      color: meta.color,
                      boxShadow: active ? `0 0 0 1.5px ${meta.color}` : undefined,
                    }}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <FieldGroup title="פרטי קשר">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="שם פרטי" required error={errors.firstName}>
              <Input
                value={form.firstName}
                onChange={(e) => set("firstName", e.target.value)}
                placeholder="לדוגמה: שרה"
                autoFocus
              />
            </FormField>
            <FormField label="שם משפחה" required error={errors.lastName}>
              <Input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} placeholder="לדוגמה: כהן" />
            </FormField>
            <FormField label="טלפון נייד" required error={errors.phone}>
              <Input
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="050-000-0000"
                inputMode="tel"
                dir="ltr"
                className="text-right"
              />
            </FormField>
            <FormField label="דוא״ל" error={errors.email}>
              <Input
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="name@example.com"
                type="email"
                dir="ltr"
                className="text-right"
              />
            </FormField>
            <FormField label="עיר">
              <Input value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="תל אביב" />
            </FormField>
            <FormField label="תאריך לידה">
              <Input type="date" value={form.birthday ?? ""} onChange={(e) => set("birthday", e.target.value)} />
            </FormField>
            <FormField label="כתובת מלאה" className="sm:col-span-2">
              <Input value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="רחוב, מספר, עיר" />
            </FormField>
          </div>
        </FieldGroup>

        <FieldGroup title="העדפות פאה">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <FormField label="גוון מועדף">
              <Select value={form.preferences.color} onChange={(e) => setPref("color", e.target.value)}>
                {PREF_COLORS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="אורך">
              <Select value={form.preferences.length} onChange={(e) => setPref("length", e.target.value)}>
                {PREF_LENGTHS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="מרקם">
              <Select value={form.preferences.texture} onChange={(e) => setPref("texture", e.target.value)}>
                {PREF_TEXTURES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="צד פרידה">
              <Select value={form.preferences.partSide} onChange={(e) => setPref("partSide", e.target.value)}>
                {PART_SIDES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </FormField>
          </div>
          <FormField label="העדפות נוספות" className="mt-4">
            <Input
              value={form.preferences.notes}
              onChange={(e) => setPref("notes", e.target.value)}
              placeholder="לדוגמה: נפח עדין, גוון חם, בלי פרינג׳"
            />
          </FormField>
        </FieldGroup>

        <FieldGroup title="מדידות ראש">
          <div className="mb-4 flex items-center gap-2 text-[12px] text-ink-soft">
            <Ruler size={14} className="text-rose-dark" />
            כל המדידות בסנטימטרים. אפשר להשלים גם בפגישה הבאה.
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <FormField label="היקף ראש">
              <Input
                value={form.measurements.circumference}
                onChange={(e) => setMeasure("circumference", e.target.value)}
                placeholder="55"
                inputMode="decimal"
              />
            </FormField>
            <FormField label="מצח לעורף">
              <Input
                value={form.measurements.frontToNape}
                onChange={(e) => setMeasure("frontToNape", e.target.value)}
                placeholder="34"
                inputMode="decimal"
              />
            </FormField>
            <FormField label="אוזן לאוזן">
              <Input
                value={form.measurements.earToEar}
                onChange={(e) => setMeasure("earToEar", e.target.value)}
                placeholder="36"
                inputMode="decimal"
              />
            </FormField>
            <FormField label="עורף">
              <Input
                value={form.measurements.nape}
                onChange={(e) => setMeasure("nape", e.target.value)}
                placeholder="12.5"
                inputMode="decimal"
              />
            </FormField>
            <FormField label="מידת כובע">
              <Select value={form.measurements.size} onChange={(e) => setMeasure("size", e.target.value)}>
                {["XS", "S", "M", "L", "XL", "מידה אישית"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </FormField>
          </div>
        </FieldGroup>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <FieldGroup title="תיוגים">
            <div className="flex flex-wrap gap-2">
              {TAG_OPTIONS.map((tag) => {
                const active = form.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-all",
                      active
                        ? "border-rose bg-rose text-white shadow-[0_6px_14px_-8px_rgba(169,88,108,0.8)]"
                        : "border-line bg-white text-ink-soft hover:border-[#d6c5bb] hover:text-ink",
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </FieldGroup>
          <FormField label="הערות פנימיות" hint="ההערות גלויות רק לצוות הסלון.">
            <Textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="מה חשוב לזכור לפני הטיפול הבא?"
              className="min-h-[110px]"
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
