import { useEffect, useState, type FormEvent } from "react";
import { Loader2, ShieldCheck, Trash2, UserPlus, UsersRound } from "lucide-react";
import * as api from "../../lib/api";
import { ApiError, type TeamUser, type UserRole } from "../../lib/api";
import { useApp } from "../../store/AppStore";
import { cn } from "../../lib/format";
import { Button, FormField, Input, Modal, Select } from "../ui";

const ROLE_LABELS: Record<UserRole, string> = {
  owner: "בעלת הסלון",
  stylist: "מעצבת שיער",
  cashier: "קופאית / קבלה",
};

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  owner: "גישה מלאה כולל ניהול צוות ואיפוס נתונים",
  stylist: "עבודה מלאה עם לקוחות, תורים, פאות והזמנות",
  cashier: "עבודה מלאה עם לקוחות, תשלומים וכרטיסים",
};

function roleLabel(role: UserRole): string {
  return ROLE_LABELS[role] ?? role;
}

export function TeamModal({ onClose }: { onClose: () => void }) {
  const { auth, toast } = useApp();
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "stylist" as UserRole });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const isOwner = auth?.mode === "api" && auth.user.role === "owner";
  const currentUserId = auth?.user.id;

  async function loadUsers() {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.listUsers();
      setUsers(res.users);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "לא הצלחנו לטעון את הצוות");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    void loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner]);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
    setFormError("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "יש להזין שם מלא";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = "כתובת האימייל אינה תקינה";
    if (form.password.length < 8) errs.password = "הסיסמה צריכה להכיל לפחות 8 תווים";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    setFormError("");
    try {
      const res = await api.createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      setUsers((prev) => [...prev, res.user]);
      setForm({ name: "", email: "", password: "", role: "stylist" });
      setShowForm(false);
      toast(`המשתמשת ${res.user.name} נוספה לצוות בהצלחה`);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "יצירת המשתמשת נכשלה");
    } finally {
      setSaving(false);
    }
  }

  async function removeUser(user: TeamUser) {
    if (busyId) return;
    if (!window.confirm(`להסיר את ${user.name} (${user.email}) מהצוות? הגישה שלה תפסיק מיד.`)) return;
    setBusyId(user.id);
    try {
      await api.deleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      toast(`${user.name} הוסרה מהצוות`, "info");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "ההסרה נכשלה", "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Modal
      onClose={onClose}
      size="lg"
      icon={<UsersRound size={20} />}
      title="ניהול צוות הסלון"
      subtitle="כל המשתמשות רואות ועובדות על אותם נתונים של הסלון"
    >
      {!isOwner ? (
        <div className="rounded-[16px] bg-cream px-4 py-5 text-center text-[13px] leading-relaxed text-ink-soft">
          רק בעלת הסלון יכולה לנהל משתמשות צוות.
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-ink-soft">
          <Loader2 size={24} className="animate-spin text-rose" />
          <p className="mt-3 text-[13px]">טוענת את הצוות...</p>
        </div>
      ) : loadError ? (
        <div className="rounded-[16px] bg-[#faeaea] px-4 py-3.5 text-[13px] text-[#984343]">
          {loadError}
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="mr-2 font-semibold underline underline-offset-2"
          >
            ניסיון נוסף
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2">
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              return (
                <div
                  key={u.id}
                  className="flex items-center gap-3 rounded-[16px] border border-line-soft bg-cream/50 px-3.5 py-3"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f6e3e5] to-[#e1a9b6] text-[13px] font-bold text-[#5d2e3d]">
                    {u.name.trim().charAt(0) || "?"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[13.5px] font-bold text-ink">{u.name}</span>
                      {isSelf && (
                        <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10.5px] font-bold text-rose-dark">
                          את
                        </span>
                      )}
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                          u.role === "owner"
                            ? "bg-gold-soft text-[#7a5a24]"
                            : "bg-sage-soft text-sage",
                        )}
                      >
                        {roleLabel(u.role)}
                      </span>
                    </div>
                    <div dir="ltr" className="mt-0.5 truncate text-left text-[11.5px] text-ink-faint">
                      {u.email}
                    </div>
                  </div>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => void removeUser(u)}
                      disabled={busyId === u.id}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-[#faeaea] hover:text-[#a84e4e] disabled:opacity-40"
                      aria-label={`הסרת ${u.name}`}
                      title="הסרה מהצוות"
                    >
                      {busyId === u.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {!showForm ? (
            <Button type="button" variant="secondary" onClick={() => setShowForm(true)}>
              <UserPlus size={16} />
              הוספת משתמשת צוות
            </Button>
          ) : (
            <form
              onSubmit={submit}
              noValidate
              className="space-y-3.5 rounded-[20px] border border-line bg-paper p-4 shadow-[0_14px_34px_-24px_rgba(36,26,29,0.4)]"
            >
              <div className="flex items-center gap-2 text-[13px] font-bold text-ink">
                <ShieldCheck size={15} className="text-rose-dark" />
                פרטי החשבון החדש
              </div>
              {formError && (
                <div className="rounded-[12px] bg-[#faeaea] px-3 py-2.5 text-[12.5px] font-medium text-[#984343]">
                  {formError}
                </div>
              )}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <FormField label="שם מלא" error={errors.name} required>
                  <Input
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                    placeholder="לדוגמה: מיכל אזולאי"
                    autoComplete="off"
                  />
                </FormField>
                <FormField label="תפקיד" required>
                  <Select value={form.role} onChange={(e) => set("role", e.target.value as UserRole)}>
                    {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
              <p className="-mt-1.5 text-[11.5px] text-ink-faint">{ROLE_DESCRIPTIONS[form.role]}</p>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <FormField label="כתובת אימייל" error={errors.email} required>
                  <Input
                    type="email"
                    dir="ltr"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    placeholder="name@example.com"
                    className="!text-left"
                    autoComplete="off"
                  />
                </FormField>
                <FormField label="סיסמה ראשונית" error={errors.password} required>
                  <Input
                    type="password"
                    dir="ltr"
                    value={form.password}
                    onChange={(e) => set("password", e.target.value)}
                    placeholder="לפחות 8 תווים"
                    className="!text-left"
                    autoComplete="new-password"
                  />
                </FormField>
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setShowForm(false);
                    setErrors({});
                    setFormError("");
                  }}
                >
                  ביטול
                </Button>
                <Button type="submit" variant="rose" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      יוצרת חשבון...
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} />
                      יצירת חשבון
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </Modal>
  );
}
