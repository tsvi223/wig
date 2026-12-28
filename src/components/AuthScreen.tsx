import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Store,
  UserRound,
} from "lucide-react";
import { BRAND } from "../lib/constants";
import { ApiError, checkHealth } from "../lib/api";
import { useApp } from "../store/AppStore";
import { Button, FormField, Input } from "./ui";

type Mode = "login" | "register";
type Health = "checking" | "up" | "down";

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`relative flex items-center justify-center rounded-[15px] bg-gradient-to-br from-[#e6c79c] to-[#b4863f] font-display font-bold text-[#2a1c22] shadow-[0_8px_22px_-8px_rgba(180,134,63,0.8)] ${
          compact ? "h-11 w-11 text-[23px]" : "h-14 w-14 text-[30px]"
        }`}
      >
        ש
        <span className="absolute -bottom-1 -left-1 h-3 w-3 rounded-full border-2 border-[#2a1c22] bg-rose" />
      </span>
      <span>
        <span
          className={`font-display block font-bold leading-none tracking-tight text-white ${
            compact ? "text-[25px]" : "text-[34px]"
          }`}
        >
          {BRAND.name}
        </span>
        <span className="mt-1.5 block text-[10px] font-semibold tracking-[0.24em] text-[#c9b3ad]">
          SHEITEL · {BRAND.tagline}
        </span>
      </span>
    </div>
  );
}

function HeroPanel() {
  const features = [
    {
      icon: Database,
      title: "נתונים בענן, מסונכרנים",
      text: "לקוחות, הזמנות, פאות, כרטיסים ותשלומים נשמרים בבסיס נתונים מרכזי ומעודכנים לכל הצוות.",
    },
    {
      icon: ShieldCheck,
      title: "התחברות מאובטחת",
      text: "סיסמאות מוצפנות, הפעלת חשבונות צוות והרשאות בעלים — המידע של הסלון מוגן.",
    },
    {
      icon: Sparkles,
      title: "אותה חוויית פרימיום",
      text: "כל המסכים, היומן, לוח ההזמנות והמתנות — בדיוק כמו שאת מכירה, רק עם שרת אמיתי מאחור.",
    },
  ];
  return (
    <div className="relative hidden overflow-hidden bg-[#2a1c22] p-10 text-[#f5ebe4] lg:flex lg:flex-col lg:justify-between xl:p-14">
      <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full bg-[#7b4053]/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#b4863f]/20 blur-3xl" />
      <div className="pattern-arc pointer-events-none absolute inset-x-0 bottom-0 h-72 opacity-60" />

      <div className="relative z-10">
        <BrandMark />
      </div>

      <div className="relative z-10 my-10 max-w-[480px]">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11.5px] font-semibold text-[#e7cda0]">
          <LockKeyhole size={13} />
          גרסת ענן עם MongoDB והתחברות מאובטחת
        </p>
        <h2 className="font-display text-[36px] font-bold leading-[1.2] text-white xl:text-[42px]">
          הסלון שלך,
          <br />
          מסודר ומדויק. בכל מקום.
        </h2>
        <p className="mt-4 text-[14.5px] leading-relaxed text-[#d9c8c2]">
          כל הצוות עובד על אותם נתונים בזמן אמת — מכל מחשב או טלפון. פתחי חשבון לסלון שלך
          והתחילי לנהל לקוחות, פאות, תורים ותשלומים במקום אחד.
        </p>
        <ul className="mt-8 space-y-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <li key={f.title} className="flex items-start gap-3.5">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white/[0.07] text-[#e7cda0]">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="block text-[14px] font-semibold text-white">{f.title}</span>
                  <span className="mt-1 block text-[12.5px] leading-relaxed text-[#c9b3ad]">{f.text}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="relative z-10 flex items-center gap-2 text-[11.5px] text-[#bfa8a0]">
        <CheckCircle2 size={14} className="text-[#7fc59a]" />
        הנתונים נשמרים בשרת מאובטח · ללא תלות בדפדפן אחד
      </div>
    </div>
  );
}

export function AuthScreen() {
  const { login, register, enterDemo, authNotice, dismissAuthNotice, apiConfigured } = useApp();

  const [mode, setMode] = useState<Mode>("login");
  const [form, setForm] = useState({
    name: "",
    salonName: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [health, setHealth] = useState<Health>(apiConfigured ? "checking" : "down");
  const [healthTick, setHealthTick] = useState(0);

  useEffect(() => {
    if (!apiConfigured) return;
    let alive = true;
    setHealth("checking");
    checkHealth().then((ok) => {
      if (alive) setHealth(ok ? "up" : "down");
    });
    return () => {
      alive = false;
    };
  }, [apiConfigured, healthTick]);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
    setError("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (busy) return;

    const errs: Record<string, string> = {};
    if (!form.email.trim()) errs.email = "יש להזין כתובת אימייל";
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = "כתובת האימייל אינה תקינה";
    if (!form.password) errs.password = "יש להזין סיסמה";

    if (mode === "register") {
      if (!form.name.trim()) errs.name = "יש להזין שם מלא";
      if (!form.salonName.trim()) errs.salonName = "יש להזין שם לסלון";
      if (form.password && form.password.length < 8) errs.password = "הסיסמה צריכה להכיל לפחות 8 תווים";
      if (form.confirm !== form.password) errs.confirm = "הסיסמאות אינן תואמות";
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      if (mode === "login") {
        await login(form.email.trim(), form.password);
      } else {
        await register({
          name: form.name.trim(),
          salonName: form.salonName.trim(),
          email: form.email.trim(),
          password: form.password,
        });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "אירעה שגיאה — נסי שוב");
    } finally {
      setBusy(false);
    }
  }

  function retryHealth() {
    setHealthTick((n) => n + 1);
  }

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[1.05fr_1fr]">
      <HeroPanel />

      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:min-h-0 lg:justify-center lg:px-12 xl:px-20">
        {/* Mobile brand header */}
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <div className="relative overflow-hidden rounded-[26px] bg-[#2a1c22] px-6 py-5 shadow-[0_20px_45px_-24px_rgba(36,26,29,0.7)]">
            <div className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-[#7b4053]/40 blur-2xl" />
            <div className="relative z-10">
              <BrandMark compact />
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[420px] animate-rise">
          <div className="mb-7">
            <h1 className="font-display text-[30px] font-bold leading-tight text-ink">
              {!apiConfigured
                ? "ברוכות הבאות לסלון"
                : health === "up"
                  ? mode === "login"
                    ? "ברוכות השבות"
                    : "פתיחת חשבון לסלון"
                  : "רגע אחד..."}
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">
              {!apiConfigured
                ? "הגרסה הסטטית הזו נטענה ללא חיבור לשרת. אפשר להיכנס למצב דמו ולצלול למערכת."
                : health === "up"
                  ? mode === "login"
                    ? "התחברי לחשבון הסלון שלך כדי להמשיך לעבוד."
                    : "מלאי את הפרטים — נפתח חשבון בעלת סלון עם נתוני דוגמה מלאים."
                  : health === "checking"
                    ? "מתחברות לשרת..."
                    : "השרת לא זמין כרגע."}
            </p>
          </div>

          {authNotice && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-[14px] bg-gold-soft px-4 py-3 text-[12.5px] font-medium text-[#7a5a24]">
              <span className="flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {authNotice}
              </span>
              <button
                type="button"
                onClick={dismissAuthNotice}
                className="shrink-0 text-[11.5px] font-semibold underline underline-offset-2"
              >
                סגירה
              </button>
            </div>
          )}

          {!apiConfigured ? (
            <div className="rounded-[26px] border border-line bg-paper p-6 shadow-[0_24px_60px_-32px_rgba(36,26,29,0.35)] sm:p-7">
              <div className="flex items-start gap-3 rounded-[16px] bg-cream px-4 py-3.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-dark">
                  <Store size={17} />
                </span>
                <div className="text-[12.5px] leading-relaxed text-ink-soft">
                  <strong className="font-semibold text-ink">מצב תצוגה סטטי</strong> — בגרסה הזו (ללא שרת)
                  הנתונים נשמרים רק בדפדפן שלך. לחיבור מלא ל-MongoDB, לחשבונות צוות ולסנכרון בין מכשירים,
                  יש להפעיל את שרת ה-API ולהגדיר את כתובתו.
                </div>
              </div>
              <Button
                type="button"
                variant="rose"
                size="lg"
                className="mt-5 w-full"
                onClick={enterDemo}
              >
                כניסה למצב דמו
                <ArrowLeft size={17} />
              </Button>
              <p className="mt-3 text-center text-[11.5px] text-ink-faint">
                נתוני הדמו.{BRAND.name} נשמרים אוטומטית בדפדפן ומתאפסים מהתפריט האישי.
              </p>
            </div>
          ) : health === "checking" ? (
            <div className="flex flex-col items-center justify-center rounded-[26px] border border-line bg-paper px-6 py-14 shadow-[0_24px_60px_-32px_rgba(36,26,29,0.35)]">
              <Loader2 size={26} className="animate-spin text-rose" />
              <p className="mt-3 text-[13px] text-ink-soft">בודקות חיבור לשרת...</p>
            </div>
          ) : health === "down" ? (
            <div className="rounded-[26px] border border-line bg-paper p-6 shadow-[0_24px_60px_-32px_rgba(36,26,29,0.35)] sm:p-7">
              <div className="flex items-start gap-3 rounded-[16px] bg-[#faeaea] px-4 py-3.5 text-[12.5px] leading-relaxed text-[#984343]">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <div>
                  <strong className="block font-semibold">לא הצלחנו להתחבר לשרת הנתונים</strong>
                  ייתכן שהאינטרנט לא זמין או ששרת ה-API כבוי כרגע. אפשר לנסות שוב, או להיכנס למצב דמו
                  מקומי כדי להתרשם מהמערכת.
                </div>
              </div>
              <div className="mt-5 flex flex-col gap-2.5">
                <Button type="button" variant="primary" size="lg" onClick={retryHealth}>
                  ניסיון חיבור מחדש
                </Button>
                <Button type="button" variant="secondary" size="lg" onClick={enterDemo}>
                  כניסה למצב דמו (ללא שרת)
                  <ArrowLeft size={16} />
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-[26px] border border-line bg-paper p-6 shadow-[0_24px_60px_-32px_rgba(36,26,29,0.35)] sm:p-7">
              <div className="mb-5 grid grid-cols-2 rounded-[14px] bg-cream p-1">
                {(["login", "register"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMode(m);
                      setErrors({});
                      setError("");
                    }}
                    className={`h-10 rounded-[11px] text-[13px] font-semibold transition ${
                      mode === m ? "bg-paper text-ink shadow-sm" : "text-ink-soft hover:text-ink"
                    }`}
                  >
                    {m === "login" ? "התחברות" : "הרשמה"}
                  </button>
                ))}
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2.5 rounded-[14px] bg-[#faeaea] px-3.5 py-3 text-[12.5px] font-medium text-[#984343]">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <form onSubmit={submit} className="space-y-4" noValidate>
                {mode === "register" && (
                  <>
                    <FormField label="שם מלא" error={errors.name}>
                      <div className="relative">
                        <UserRound
                          size={16}
                          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                        />
                        <Input
                          value={form.name}
                          onChange={(e) => set("name", e.target.value)}
                          placeholder="לדוגמה: רותי לוי"
                          className="!pr-10"
                          autoComplete="name"
                        />
                      </div>
                    </FormField>
                    <FormField label="שם הסלון" error={errors.salonName}>
                      <div className="relative">
                        <Store
                          size={16}
                          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                        />
                        <Input
                          value={form.salonName}
                          onChange={(e) => set("salonName", e.target.value)}
                          placeholder="לדוגמה: סלון שייטל · תל אביב"
                          className="!pr-10"
                          autoComplete="organization"
                        />
                      </div>
                    </FormField>
                  </>
                )}

                <FormField label="כתובת אימייל" error={errors.email}>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                    />
                    <Input
                      type="email"
                      dir="ltr"
                      value={form.email}
                      onChange={(e) => set("email", e.target.value)}
                      placeholder="name@example.com"
                      className="!pr-10 !text-left"
                      autoComplete="email"
                    />
                  </div>
                </FormField>

                <FormField label="סיסמה" error={errors.password}>
                  <div className="relative">
                    <LockKeyhole
                      size={16}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                    />
                    <Input
                      type="password"
                      dir="ltr"
                      value={form.password}
                      onChange={(e) => set("password", e.target.value)}
                      placeholder={mode === "register" ? "לפחות 8 תווים" : "••••••••"}
                      className="!pr-10 !text-left"
                      autoComplete={mode === "register" ? "new-password" : "current-password"}
                    />
                  </div>
                </FormField>

                {mode === "register" && (
                  <FormField label="אימות סיסמה" error={errors.confirm}>
                    <div className="relative">
                      <LockKeyhole
                        size={16}
                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                      />
                      <Input
                        type="password"
                        dir="ltr"
                        value={form.confirm}
                        onChange={(e) => set("confirm", e.target.value)}
                        placeholder="הקלידי שוב את הסיסמה"
                        className="!pr-10 !text-left"
                        autoComplete="new-password"
                      />
                    </div>
                  </FormField>
                )}

                <Button type="submit" variant="rose" size="lg" className="mt-2 w-full" disabled={busy}>
                  {busy ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      {mode === "login" ? "מתחברות..." : "פותחות את הסלון..."}
                    </>
                  ) : (
                    <>
                      {mode === "login" ? "התחברות" : "פתיחת חשבון"}
                      <ArrowLeft size={17} />
                    </>
                  )}
                </Button>
              </form>

              <p className="mt-4 text-center text-[12px] text-ink-faint">
                {mode === "login" ? "אין לך עדיין חשבון? " : "כבר יש לך חשבון? "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "login" ? "register" : "login");
                    setErrors({});
                    setError("");
                  }}
                  className="font-semibold text-rose-dark underline-offset-2 hover:underline"
                >
                  {mode === "login" ? "הרשמה לסלון חדש" : "התחברות"}
                </button>
              </p>

              {mode === "register" && (
                <p className="mt-4 rounded-[12px] bg-cream px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-soft">
                  עם פתיחת החשבון ייווצרו נתוני דוגמה עשירים (לקוחות, פאות, הזמנות, תורים, כרטיסים
                  ותשלומים) כדי שתוכלי להתחיל מיד. אפשר לאפס אותם בכל רגע.
                </p>
              )}
            </div>
          )}

          <p className="mt-6 text-center text-[11.5px] text-ink-faint lg:hidden">
            {BRAND.name} · {BRAND.salon}
          </p>
        </div>
      </div>
    </div>
  );
}
