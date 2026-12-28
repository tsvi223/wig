import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  FilePlus2,
  Gift,
  Info,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  UserPlus,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import { BRAND } from "../lib/constants";
import {
  cn,
  formatILS,
  formatPhone,
  fullName,
  hebrewFullDate,
  relativeDay,
  todayISO,
} from "../lib/format";
import { debtors } from "../lib/selectors";
import { Avatar, Button } from "./ui";

/* ---------------- Sidebar ---------------- */

const NAV_ITEMS = [
  { to: "/", label: "סקירה", icon: LayoutDashboard, end: true },
  { to: "/customers", label: "לקוחות", icon: UsersRound },
  { to: "/cards", label: "כרטיסים", icon: Gift },
  { to: "/calendar", label: "יומן תורים", icon: CalendarDays },
  { to: "/orders", label: "הזמנות וטיפולים", icon: ClipboardList },
  { to: "/inventory", label: "מלאי פאות", icon: Layers },
  { to: "/finance", label: "כספים ותשלומים", icon: Wallet },
];

const ROLE_LABELS: Record<string, string> = {
  owner: "בעלת הסלון",
  stylist: "מעצבת שיער",
  cashier: "קופאית / קבלה",
};

function userName(auth: ReturnType<typeof useApp>["auth"]): string {
  return auth?.user.name?.trim() || BRAND.owner;
}

function userInitials(auth: ReturnType<typeof useApp>["auth"]): string {
  const parts = userName(auth).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "רל";
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join("");
}

function userRoleLabel(auth: ReturnType<typeof useApp>["auth"]): string {
  if (!auth || auth.mode === "demo") return "בעלת הסלון · מנהלת";
  return ROLE_LABELS[auth.user.role ?? "owner"] ?? "צוות הסלון";
}

function Sidebar({ onNavigate, onClose }: { onNavigate?: () => void; onClose?: () => void }) {
  const { state, auth } = useApp();
  const location = useLocation();

  const activeOrders = state.orders.filter(
    (o) => !["נמסרה", "בוטלה"].includes(o.status),
  ).length;
  const activeCards = state.giftCards.filter((g) => !g.cancelled).length;

  const counts: Record<string, number> = {
    "/orders": activeOrders,
    "/cards": activeCards,
  };

  return (
    <aside className="relative flex h-full w-[268px] shrink-0 flex-col overflow-hidden bg-[#2a1c22] text-[#f5ebe4]">
      {/* רקע דקורטיבי */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#7b4053]/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#b4863f]/15 blur-3xl" />
      <div className="pattern-arc pointer-events-none absolute inset-x-0 bottom-0 h-64 opacity-60" />

      <div className="relative z-10 flex items-center justify-between px-6 pb-5 pt-7">
        <Link to="/" onClick={onNavigate} className="flex items-center gap-3">
          <span className="relative flex h-11 w-11 items-center justify-center rounded-[15px] bg-gradient-to-br from-[#e6c79c] to-[#b4863f] font-display text-[23px] font-bold text-[#2a1c22] shadow-[0_8px_22px_-8px_rgba(180,134,63,0.8)]">
            ש
            <span className="absolute -bottom-1 -left-1 h-3 w-3 rounded-full border-2 border-[#2a1c22] bg-rose" />
          </span>
          <span>
            <span className="font-display block text-[25px] font-bold leading-none tracking-tight text-white">
              {BRAND.name}
            </span>
            <span className="mt-1 block text-[10px] font-semibold tracking-[0.24em] text-[#c9b3ad]">
              SHEITEL · {BRAND.tagline}
            </span>
          </span>
        </Link>
        {onClose && (
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 lg:hidden"
            aria-label="סגירת תפריט"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="relative z-10 mx-6 mb-5 h-px bg-gradient-to-l from-transparent via-white/15 to-transparent" />

      <nav className="relative z-10 flex-1 overflow-y-auto px-4 pb-4">
        <p className="mb-2.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#bfa8a0]/70">
          ניהול הסלון
        </p>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.end
              ? location.pathname === item.to
              : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-[14px] font-medium transition-all duration-200",
                    active
                      ? "bg-[#f7efe9] font-semibold text-[#2a1c22] shadow-[0_10px_24px_-14px_rgba(0,0,0,0.7)]"
                      : "text-[#e7d8d2]/80 hover:bg-white/[0.07] hover:text-white",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-[10px] transition-colors",
                      active ? "bg-rose-soft text-rose-dark" : "bg-white/[0.06] text-[#e0c9c1] group-hover:bg-white/10",
                    )}
                  >
                    <Icon size={16.5} strokeWidth={active ? 2.3 : 1.9} />
                  </span>
                  <span className="flex-1">{item.label}</span>
                  {counts[item.to] ? (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                        active ? "bg-rose text-white" : "bg-white/10 text-[#f1e1db]",
                      )}
                    >
                      {counts[item.to]}
                    </span>
                  ) : null}
                  {active && <span className="absolute -right-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-l-full bg-rose" />}
                </NavLink>
              </li>
            );
          })}
        </ul>

        <div className="relative mt-6 overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.055] p-4">
          <div className="absolute -left-5 -top-5 h-20 w-20 rounded-full bg-[#b4863f]/20 blur-xl" />
          <div className="relative flex items-center gap-2 text-[12px] font-bold text-[#f3d7a8]">
            <Sparkles size={14} />
            טיפ היומי
          </div>
          <p className="relative mt-1.5 text-[12px] leading-relaxed text-[#d9c8c2]">
            לפני חגים כדאי לבדוק יתרות פתוחות ולשלוח תזכורת בוואטסאפ בלחיצה אחת.
          </p>
          <Link
            to="/finance"
            onClick={onNavigate}
            className="relative mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#f3d7a8] transition hover:text-white"
          >
            למעבר לגבייה
            <span aria-hidden>←</span>
          </Link>
        </div>
      </nav>

      <div className="relative z-10 border-t border-white/10 px-4 py-4">
        <div className="flex items-center gap-3 rounded-[16px] bg-white/[0.055] px-3 py-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f6e3e5] to-[#e1a9b6] text-[14px] font-bold text-[#5d2e3d] ring-2 ring-white/20">
            {userInitials(auth)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-white">{userName(auth)}</div>
            <div className="truncate text-[11px] text-[#c9b3ad]">
              {auth?.mode === "demo" ? "מצב דמו · " : ""}
              {userRoleLabel(auth)}
            </div>
          </div>
          <span className="h-2 w-2 rounded-full bg-[#7fc59a] shadow-[0_0_0_3px_rgba(127,197,154,0.18)]" />
        </div>
      </div>
    </aside>
  );
}

/* ---------------- Global Search ---------------- */

function GlobalSearch({ onDone }: { onDone?: () => void }) {
  const { state, openModal } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setFocused(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return null;
    const customers = state.customers
      .filter((c) =>
        [c.firstName, c.lastName, `${c.firstName} ${c.lastName}`, c.phone, c.city].some((v) =>
          v.toLowerCase().includes(q),
        ),
      )
      .slice(0, 4);
    const orders = state.orders
      .filter((o) => [o.number, o.title, `#${o.number}`].some((v) => v.toLowerCase().includes(q)))
      .slice(0, 3);
    const cards = state.giftCards
      .filter((g) => [g.code, g.recipientName, g.title].some((v) => v.toLowerCase().includes(q)))
      .slice(0, 3);
    const wigs = state.wigs
      .filter((w) => [w.code, w.model, w.colorName].some((v) => v.toLowerCase().includes(q)))
      .slice(0, 3);
    return { customers, orders, cards, wigs };
  }, [q, state]);

  const hasResults =
    results && (results.customers.length || results.orders.length || results.cards.length || results.wigs.length);

  function close() {
    setFocused(false);
    setQuery("");
    onDone?.();
  }

  function goCustomer(id: string) {
    close();
    navigate(`/customers/${id}`);
  }

  return (
    <div className="relative w-full max-w-[420px]" ref={boxRef}>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          placeholder="חיפוש לקוחה, הזמנה, כרטיס או פאה…"
          className="h-10 w-full rounded-[14px] border border-line bg-paper pr-10 pl-14 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(36,26,29,0.03)] transition placeholder:text-ink-faint focus:border-rose focus:outline-none focus:ring-4 focus:ring-rose/10"
        />
        <kbd className="pointer-events-none absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-cream px-1.5 py-0.5 font-sans text-[10px] font-semibold text-ink-faint sm:block">
          ⌘K
        </kbd>
      </div>

      {focused && q.length > 0 && (
        <div className="absolute right-0 left-0 top-[calc(100%+8px)] z-50 max-h-[440px] overflow-y-auto rounded-[20px] border border-line bg-paper p-2 shadow-[0_24px_60px_-20px_rgba(36,26,29,0.35)] animate-scale-in">
          {!hasResults && (
            <div className="px-4 py-8 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink-faint">
                <Search size={17} />
              </div>
              <p className="text-[13px] font-semibold text-ink">לא נמצאו תוצאות עבור ״{query}״</p>
              <p className="mt-1 text-[12px] text-ink-faint">נסי לחפש לפי שם, טלפון, קוד פאה או מספר הזמנה</p>
            </div>
          )}
          {results && results.customers.length > 0 && (
            <SearchGroup title="לקוחות">
              {results.customers.map((c) => (
                <button
                  key={c.id}
                  onClick={() => goCustomer(c.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-right transition hover:bg-cream"
                >
                  <Avatar firstName={c.firstName} lastName={c.lastName} tone={c.avatarTone} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{fullName(c)}</span>
                    <span className="block truncate text-[11.5px] text-ink-faint">
                      {formatPhone(c.phone)} · {c.city}
                    </span>
                  </span>
                  <UsersRound size={14} className="text-ink-faint" />
                </button>
              ))}
            </SearchGroup>
          )}
          {results && results.orders.length > 0 && (
            <SearchGroup title="הזמנות">
              {results.orders.map((o) => {
                const c = state.customers.find((x) => x.id === o.customerId);
                return (
                  <button
                    key={o.id}
                    onClick={() => {
                      close();
                      navigate("/orders");
                      openModal({ type: "order", orderId: o.id });
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-right transition hover:bg-cream"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-gold-soft text-[11px] font-bold text-gold">
                      #{o.number}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ink">{o.title}</span>
                      <span className="block truncate text-[11.5px] text-ink-faint">
                        {c ? fullName(c) : ""} · {o.status}
                      </span>
                    </span>
                  </button>
                );
              })}
            </SearchGroup>
          )}
          {results && results.cards.length > 0 && (
            <SearchGroup title="כרטיסים">
              {results.cards.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    close();
                    navigate(`/cards?card=${g.id}`);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-right transition hover:bg-cream"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-rose-soft text-rose-dark">
                    <Gift size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">
                      {g.title} · {g.recipientName}
                    </span>
                    <span className="block truncate font-mono text-[11px] text-ink-faint" dir="ltr">
                      {g.code}
                    </span>
                  </span>
                </button>
              ))}
            </SearchGroup>
          )}
          {results && results.wigs.length > 0 && (
            <SearchGroup title="פאות">
              {results.wigs.map((w) => (
                <button
                  key={w.id}
                  onClick={() => {
                    close();
                    navigate("/inventory");
                    openModal({ type: "wig", wigId: w.id });
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-right transition hover:bg-cream"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-[10px]"
                    style={{ backgroundColor: `${w.colorHex}22` }}
                  >
                    <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: w.colorHex }} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">
                      {w.model} · {w.code}
                    </span>
                    <span className="block truncate text-[11.5px] text-ink-faint">
                      {w.colorName} · {w.length} ס״מ · {w.status}
                    </span>
                  </span>
                </button>
              ))}
            </SearchGroup>
          )}
        </div>
      )}
    </div>
  );
}

function SearchGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-1 last:mb-0">
      <div className="px-2.5 pb-1 pt-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-faint">{title}</div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

/* ---------------- Quick add menu ---------------- */

function QuickAdd() {
  const { openModal } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const items = [
    { label: "לקוחה חדשה", icon: UserPlus, color: "#A9586C", bg: "#F7E7EA", action: () => openModal({ type: "customer-form" }) },
    { label: "תור חדש", icon: CalendarPlus, color: "#5C7B98", bg: "#E8F0F6", action: () => openModal({ type: "appointment" }) },
    { label: "הזמנה חדשה", icon: FilePlus2, color: "#B4863F", bg: "#F7EFE0", action: () => openModal({ type: "order" }) },
    { label: "רישום תשלום", icon: CreditCard, color: "#5E7F6B", bg: "#E8F0EA", action: () => openModal({ type: "payment" }) },
    { label: "כרטיס מתנה חדש", icon: Gift, color: "#9A7434", bg: "#F5ECDC", action: () => openModal({ type: "gift-card" }) },
    { label: "פאה חדשה למלאי", icon: PackagePlus, color: "#7B4B60", bg: "#F3E7EB", action: () => openModal({ type: "wig" }) },
  ];

  return (
    <div className="relative" ref={ref}>
      <Button variant="primary" size="sm" onClick={() => setOpen((v) => !v)} className="h-10 rounded-[14px] px-4">
        <Plus size={16} strokeWidth={2.4} />
        <span className="hidden sm:inline">פעולה חדשה</span>
        <ChevronDown size={14} className={cn("transition", open && "rotate-180")} />
      </Button>
      {open && (
        <div className="absolute left-0 top-[calc(100%+10px)] z-50 w-[236px] rounded-[20px] border border-line bg-paper p-2 shadow-[0_24px_60px_-20px_rgba(36,26,29,0.35)] animate-scale-in">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <button
                key={it.label}
                onClick={() => {
                  setOpen(false);
                  it.action();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-right text-[13px] font-medium text-ink transition hover:bg-cream"
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-[10px]"
                  style={{ color: it.color, backgroundColor: it.bg }}
                >
                  <Icon size={15.5} />
                </span>
                {it.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- Notifications ---------------- */

function Notifications() {
  const { state } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const today = todayISO();

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const dueOrders = state.orders.filter(
    (o) => !["נמסרה", "בוטלה"].includes(o.status) && o.dueDate <= today,
  );
  const topDebtors = debtors(state).slice(0, 2);
  const todayAppointments = state.appointments.filter(
    (a) => a.date === today && !["הגיעה", "בוטל"].includes(a.status),
  );

  const total = dueOrders.length + topDebtors.length + (todayAppointments.length ? 1 : 0);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="התראות"
        className="relative flex h-10 w-10 items-center justify-center rounded-[14px] border border-line bg-paper text-ink-soft transition hover:border-[#d6c5bb] hover:text-ink"
      >
        <Bell size={17} />
        {total > 0 && (
          <span className="absolute -left-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-paper bg-rose px-1 text-[9px] font-bold text-white">
            {total}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute left-0 top-[calc(100%+10px)] z-50 w-[330px] overflow-hidden rounded-[22px] border border-line bg-paper shadow-[0_24px_60px_-20px_rgba(36,26,29,0.35)] animate-scale-in">
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-3.5">
            <span className="font-display text-[17px] font-bold text-ink">מה קורה היום</span>
            <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[11px] font-bold text-rose-dark">{total} התראות</span>
          </div>
          <div className="max-h-[360px] overflow-y-auto p-2">
            {todayAppointments.length > 0 && (
              <button
                onClick={() => {
                  setOpen(false);
                  navigate("/calendar");
                }}
                className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-right transition hover:bg-cream"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#E8F0F6] text-[#5C7B98]">
                  <CalendarDays size={15} />
                </span>
                <span>
                  <span className="block text-[12.5px] font-semibold text-ink">
                    {todayAppointments.length} תורים מחכים לך היום
                  </span>
                  <span className="mt-0.5 block text-[11.5px] text-ink-faint">
                    התור הבא: {todayAppointments[0].time} ·{" "}
                    {fullName(state.customers.find((c) => c.id === todayAppointments[0].customerId) ?? { firstName: "", lastName: "" })}
                  </span>
                </span>
              </button>
            )}
            {dueOrders.slice(0, 3).map((o) => {
              const c = state.customers.find((x) => x.id === o.customerId);
              return (
                <button
                  key={o.id}
                  onClick={() => {
                    setOpen(false);
                    navigate("/orders");
                  }}
                  className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-right transition hover:bg-cream"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gold-soft text-gold">
                    <AlertTriangle size={15} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold text-ink">
                      #{o.number} · {o.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-ink-faint">
                      {c ? fullName(c) : ""} · יעד {relativeDay(o.dueDate)}
                    </span>
                  </span>
                </button>
              );
            })}
            {topDebtors.map(({ customer, balance }) => (
              <button
                key={customer.id}
                onClick={() => {
                  setOpen(false);
                  navigate(`/customers/${customer.id}`);
                }}
                className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-right transition hover:bg-cream"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-rose-soft text-rose-dark">
                  <Wallet size={15} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-semibold text-ink">
                    יתרה פתוחה · {fullName(customer)}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] text-ink-faint">
                    {formatILS(balance)} ממתינים לגבייה
                  </span>
                </span>
              </button>
            ))}
            {total === 0 && (
              <div className="px-4 py-8 text-center text-[13px] text-ink-faint">הכל מסודר, אין התראות חדשות ✨</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Profile menu ---------------- */

function ProfileMenu() {
  const { resetDemo, toast, auth, openModal, logout } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const isDemo = !auth || auth.mode === "demo";
  const isOwner = isDemo || auth?.user.role === "owner";
  const name = userName(auth);
  const salon = auth?.salonName || BRAND.salon;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#f6e3e5] to-[#e1a9b6] text-[13px] font-bold text-[#5d2e3d] ring-2 ring-paper transition hover:brightness-105"
        aria-label="תפריט משתמש"
      >
        {userInitials(auth)}
      </button>
      {open && (
        <div className="absolute left-0 top-[calc(100%+10px)] z-50 w-[270px] rounded-[20px] border border-line bg-paper p-2 shadow-[0_24px_60px_-20px_rgba(36,26,29,0.35)] animate-scale-in">
          <div className="flex items-center gap-3 border-b border-line-soft px-2.5 pb-3 pt-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f6e3e5] to-[#e1a9b6] text-[13px] font-bold text-[#5d2e3d]">
              {userInitials(auth)}
            </span>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-bold text-ink">{name}</div>
              <div className="truncate text-[11.5px] text-ink-faint">{salon}</div>
              {auth?.user.email && (
                <div dir="ltr" className="truncate text-left text-[11px] text-ink-faint">
                  {auth.user.email}
                </div>
              )}
            </div>
          </div>

          {isDemo ? (
            <>
              <div className="px-2.5 pb-1 pt-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-faint">
                נתוני הדגמה
              </div>
              <button
                onClick={() => {
                  if (window.confirm("לאפס את כל נתוני הדמו לנתונים ההתחלתיים?")) {
                    resetDemo();
                    setOpen(false);
                  }
                }}
                className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-right text-[13px] font-medium text-ink transition hover:bg-cream"
              >
                <RotateCcw size={15} className="text-rose-dark" />
                איפוס נתוני הדמו
              </button>
              <button
                onClick={() => {
                  setOpen(false);
                  toast("הנתונים נשמרים אוטומטית בדפדפן שלך", "info");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-right text-[13px] font-medium text-ink transition hover:bg-cream"
              >
                <Info size={15} className="text-ink-faint" />
                איך נשמרים הנתונים?
              </button>
            </>
          ) : (
            <>
              <div className="px-2.5 pb-1 pt-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-faint">
                {userRoleLabel(auth)}
              </div>
              {isOwner && (
                <>
                  <button
                    onClick={() => {
                      setOpen(false);
                      openModal({ type: "team" });
                    }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-right text-[13px] font-medium text-ink transition hover:bg-cream"
                  >
                    <UsersRound size={15} className="text-rose-dark" />
                    ניהול צוות הסלון
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm("לאפס את כל נתוני הסלון לנתוני ההתחלתיים? הפעולה תשפיע על כל הצוות.")) {
                        resetDemo();
                        setOpen(false);
                      }
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-right text-[13px] font-medium text-ink transition hover:bg-cream"
                  >
                    <RotateCcw size={15} className="text-rose-dark" />
                    איפוס נתוני הסלון
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  setOpen(false);
                  toast("הנתונים נשמרים בשרת MongoDB ומסונכרנים לכל הצוות בזמן אמת", "info");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-right text-[13px] font-medium text-ink transition hover:bg-cream"
              >
                <Info size={15} className="text-ink-faint" />
                איך נשמרים הנתונים?
              </button>
            </>
          )}

          <div className="mt-1 border-t border-line-soft pt-1">
            <button
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-right text-[13px] font-medium text-[#984343] transition hover:bg-[#faeaea]"
            >
              <LogOut size={15} />
              {isDemo ? "יציאה ממצב דמו" : "התנתקות"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Toasts ---------------- */

function Toasts() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-6 left-4 z-[130] flex w-[calc(100%-2rem)] max-w-[380px] flex-col gap-2 sm:left-6 lg:bottom-6">
      {toasts.map((t) => {
        const Icon = t.tone === "error" ? AlertTriangle : t.tone === "info" ? Info : CheckCircle2;
        const color =
          t.tone === "error" ? "#a84e4e" : t.tone === "info" ? "#5C7B98" : "#5E7F6B";
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex animate-toast items-center gap-3 rounded-[16px] border border-line bg-paper/95 px-4 py-3 shadow-[0_20px_45px_-18px_rgba(36,26,29,0.45)] backdrop-blur-lg"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: `${color}1c`, color }}
            >
              <Icon size={17} />
            </span>
            <p className="flex-1 text-[13px] font-medium leading-snug text-ink">{t.message}</p>
            <button
              onClick={() => dismissToast(t.id)}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-cream hover:text-ink"
              aria-label="סגירת הודעה"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- Mobile bottom nav ---------------- */

function MobileNav() {
  const location = useLocation();
  const items = [
    { to: "/", label: "סקירה", icon: LayoutDashboard, end: true },
    { to: "/customers", label: "לקוחות", icon: UsersRound },
    { to: "/calendar", label: "יומן", icon: CalendarDays },
    { to: "/orders", label: "הזמנות", icon: ClipboardList },
    { to: "/cards", label: "כרטיסים", icon: Gift },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[70] border-t border-line bg-paper/95 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pb-[env(safe-area-inset-bottom)]">
        {items.map((it) => {
          const Icon = it.icon;
          const active = it.end
            ? location.pathname === it.to
            : location.pathname === it.to || location.pathname.startsWith(`${it.to}/`);
          return (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.end}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-semibold transition",
                active ? "text-rose-dark" : "text-ink-faint",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-12 items-center justify-center rounded-full transition",
                  active && "bg-rose-soft",
                )}
              >
                <Icon size={18} strokeWidth={active ? 2.3 : 1.9} />
              </span>
              {it.label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

/* ---------------- Layout ---------------- */

export function Layout() {
  const { auth } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setMobileOpen(false);
    setMobileSearch(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-cream">
      {/* סיידבר קבוע בצד ימין (RTL) */}
      <div className="fixed inset-y-0 right-0 z-40 hidden lg:block">
        <Sidebar />
      </div>

      {/* מגירת ניווט למובייל */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 right-0 shadow-2xl animate-[mobile-drawer_0.35s_cubic-bezier(0.22,1,0.36,1)_both]">
            <Sidebar onNavigate={() => setMobileOpen(false)} onClose={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:mr-[268px]">
        <header className="glass sticky top-0 z-50 border-b border-line/80">
          <div className="mx-auto flex h-[68px] w-full max-w-[1500px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-[14px] border border-line bg-paper text-ink-soft lg:hidden"
              aria-label="פתיחת תפריט"
            >
              <Menu size={19} />
            </button>
            <button
              onClick={() => setMobileSearch((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-[14px] border border-line bg-paper text-ink-soft md:hidden"
              aria-label="חיפוש"
            >
              <Search size={17} />
            </button>

            <div className="hidden min-w-0 md:block">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-rose" />
                {hebrewFullDate()}
              </div>
              <div className="mt-0.5 text-[11px] text-ink-faint">{auth?.salonName || BRAND.salon}</div>
            </div>

            <div className="flex flex-1 items-center justify-center px-1 md:px-4">
              <div className="hidden w-full justify-center md:flex">
                <GlobalSearch />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <QuickAdd />
              <Notifications />
              <ProfileMenu />
            </div>
          </div>

          {mobileSearch && (
            <div className="border-t border-line-soft px-4 py-3 md:hidden">
              <GlobalSearch onDone={() => setMobileSearch(false)} />
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7">
          <Outlet />
        </main>
      </div>

      <MobileNav />
      <Toasts />
    </div>
  );
}
