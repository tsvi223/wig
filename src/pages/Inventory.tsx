import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  Layers,
  PackagePlus,
  Palette,
  Pencil,
  Plus,
  Ruler,
  Search,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import type { Wig } from "../types";
import {
  CONSTRUCTIONS,
  TEXTURES,
  VENDORS,
  WIG_STATUSES,
  WIG_STATUS_META,
  WIG_TYPES,
} from "../lib/constants";
import { formatDateHe, formatILS, fullName, relativeDay, todayISO } from "../lib/format";
import { Button, EmptyState, Input, Pill, Segmented, Select } from "../components/ui";
import { WigIllustration } from "../components/WigIllustration";

type StatusFilter = "הכל" | Wig["status"];
type SortKey = "newest" | "price-desc" | "price-asc" | "code";

export function Inventory() {
  const { state, openModal } = useApp();
  const today = todayISO();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("הכל");
  const [typeFilter, setTypeFilter] = useState<"all" | Wig["type"]>("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const stats = useMemo(() => {
    const inStock = state.wigs.filter((w) => w.status === "במלאי");
    const atCustomers = state.wigs.filter((w) => w.status === "אצל הלקוחה");
    const inProgress = state.wigs.filter((w) => w.status === "בטיפול" || w.status === "הוזמנה" || w.status === "שמורה");
    return {
      total: state.wigs.length,
      inStock: inStock.length,
      stockValue: inStock.reduce((s, w) => s + w.price, 0),
      stockCost: inStock.reduce((s, w) => s + w.cost, 0),
      atCustomers: atCustomers.length,
      inProgress: inProgress.length,
      totalValue: state.wigs.reduce((s, w) => s + w.price, 0),
    };
  }, [state.wigs]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      הכל: state.wigs.length,
      במלאי: 0,
      "אצל הלקוחה": 0,
      בטיפול: 0,
      הוזמנה: 0,
      שמורה: 0,
    };
    state.wigs.forEach((w) => {
      counts[w.status] += 1;
    });
    return counts;
  }, [state.wigs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const collator = new Intl.Collator("he");
    return state.wigs
      .filter((w) => {
        if (statusFilter !== "הכל" && w.status !== statusFilter) return false;
        if (typeFilter !== "all" && w.type !== typeFilter) return false;
        if (!q) return true;
        const customer = state.customers.find((c) => c.id === w.customerId);
        const hay = [
          w.code,
          w.model,
          w.colorName,
          w.vendor,
          w.type,
          w.construction,
          w.texture,
          customer ? fullName(customer) : "",
          ...(customer?.tags ?? []),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (sort === "price-desc") return b.price - a.price;
        if (sort === "price-asc") return a.price - b.price;
        if (sort === "code") return collator.compare(a.code, b.code);
        return b.receivedAt.localeCompare(a.receivedAt);
      });
  }, [state.wigs, state.customers, query, statusFilter, typeFilter, sort]);

  const hasFilter = query.trim() !== "" || statusFilter !== "הכל" || typeFilter !== "all";
  const stockMargin = stats.stockValue - stats.stockCost;

  return (
    <div className="space-y-6">
      {/* כותרת */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-rose-soft/80 px-3 py-1 text-[11.5px] font-bold text-rose-dark">
            <Layers size={12} />
            מלאי הסלון
          </div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]">
            מלאי פאות
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            כל הפאות של הסלון ושל הלקוחות — מלאי זמין למכירה, פאות בטיפול, הזמנות אישיות ופאות שנמצאות אצל הלקוחות.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => openModal({ type: "wig" })}>
            <PackagePlus size={16} />
            פאה חדשה למלאי
          </Button>
        </div>
      </div>

      {/* מדדים */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2e1e25] via-[#3d2731] to-[#573240] p-5 text-cream shadow-[0_22px_45px_-24px_rgba(46,30,37,0.8)]">
          <div className="pointer-events-none absolute -left-10 -top-14 h-40 w-40 rounded-full bg-[#b5687d]/30 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-8 h-36 w-36 rounded-full bg-[#b4863f]/20 blur-2xl" />
          <div className="pattern-dots pointer-events-none absolute inset-0 opacity-35" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#d9c5c9]">שווי מלאי זמין</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-white/10 text-[#f3d7a8]">
                <Wallet size={17} />
              </span>
            </div>
            <div className="mt-2 font-display text-[28px] font-bold leading-none sm:text-[32px]">{formatILS(stats.stockValue)}</div>
            <div className="mt-2 text-[11.5px] text-[#d9c5c9]/85">
              {stats.inStock} פאות במלאי · עלות {formatILS(stats.stockCost)} · מרווח פוטנציאלי {formatILS(stockMargin)}
            </div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-sage-soft text-sage">
            <CheckCircle2 size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">במלאי — מוכנות למכירה</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{stats.inStock}</div>
            <div className="text-[11px] text-ink-faint">מתוך {stats.total} פאות במערכת</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-rose-soft text-rose-dark">
            <UserRound size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">אצל הלקוחות</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{stats.atCustomers}</div>
            <div className="text-[11px] text-ink-faint">פאות אישיות בכרטיסי הלקוחות</div>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gold-soft text-gold">
            <Sparkles size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-ink-soft">בטיפול, הוזמנו או שמורות</div>
            <div className="font-display text-[26px] font-bold leading-tight text-ink">{stats.inProgress}</div>
            <div className="text-[11px] text-ink-faint">בתהליך עבודה או ממתינות להגעה</div>
          </div>
        </div>
      </div>

      {/* סינון */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-[360px]">
            <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש לפי קוד, דגם, גוון, ספק או לקוחה…"
              className="pr-10"
              aria-label="חיפוש פאות"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="no-scrollbar -mx-1 max-w-full overflow-x-auto px-1">
              <Segmented<StatusFilter>
                value={statusFilter}
                onChange={setStatusFilter}
                size="sm"
                options={[
                  { value: "הכל", label: "הכל", count: statusCounts["הכל"] },
                  ...WIG_STATUSES.map((s) => ({ value: s as StatusFilter, label: s, count: statusCounts[s] })),
                ]}
              />
            </div>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "all" | Wig["type"])}
              className="!h-9 w-auto min-w-[120px] !rounded-xl !text-[12.5px]"
              aria-label="סוג פאה"
            >
              <option value="all">כל הסוגים</option>
              {WIG_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="!h-9 w-auto min-w-[130px] !rounded-xl !text-[12.5px]"
              aria-label="מיון"
            >
              <option value="newest">התקבלו לאחרונה</option>
              <option value="price-desc">מחיר (גבוה לנמוך)</option>
              <option value="price-asc">מחיר (נמוך לגבוה)</option>
              <option value="code">לפי קוד פאה</option>
            </Select>
          </div>
        </div>
        {hasFilter && (
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-3 text-[12.5px] text-ink-soft">
            <span>
              מציג {filtered.length} מתוך {state.wigs.length} פאות
              {statusFilter !== "הכל" ? ` · סטטוס ״${statusFilter}״` : ""}
              {typeFilter !== "all" ? ` · ${typeFilter}` : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStatusFilter("הכל");
                setTypeFilter("all");
              }}
              className="font-semibold text-rose-dark transition hover:text-rose"
            >
              ניקוי סינון
            </button>
          </div>
        )}
      </div>

      {/* גריד פאות */}
      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Layers size={26} />}
            title={state.wigs.length === 0 ? "המלאי ריק" : "לא נמצאו פאות מתאימות"}
            description={
              state.wigs.length === 0
                ? "הוסיפי את הפאה הראשונה למלאי — דגם, גוון, מידת חבישה, ספק ומחיר, והכול יתועד בכרטיס הפאה."
                : "אפשר לשנות את הסינון או לחפש לפי קוד, גוון או שם לקוחה."
            }
            action={
              state.wigs.length === 0 ? (
                <Button variant="primary" onClick={() => openModal({ type: "wig" })}>
                  <PackagePlus size={16} />
                  פאה חדשה למלאי
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setStatusFilter("הכל");
                    setTypeFilter("all");
                  }}
                >
                  ניקוי סינון
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((w) => {
            const statusMeta = WIG_STATUS_META[w.status];
            const customer = w.customerId ? state.customers.find((c) => c.id === w.customerId) : undefined;
            const margin = w.price - w.cost;
            const marginPct = w.price > 0 ? Math.round((margin / w.price) * 100) : 0;
            const recent = w.receivedAt >= today.slice(0, 8) + "01";
            return (
              <article
                key={w.id}
                className="card group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_42px_-24px_rgba(36,26,29,0.3)]"
              >
                <div
                  className="relative flex h-[200px] items-center justify-center overflow-hidden"
                  style={{ background: `linear-gradient(160deg, ${w.colorHex}26 0%, #f8f3ee 58%, #f1e9e2 100%)` }}
                >
                  <div
                    className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full opacity-30 blur-2xl"
                    style={{ backgroundColor: w.colorHex }}
                  />
                  <WigIllustration
                    variant={w.artVariant}
                    color={w.colorHex}
                    className="h-[186px] w-[186px] drop-shadow-[0_14px_18px_rgba(36,26,29,0.14)] transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute right-3 top-3">
                    <Pill color={statusMeta.color} bg={statusMeta.soft} dot>
                      {w.status}
                    </Pill>
                  </div>
                  <span
                    className="absolute left-3 top-3 rounded-full bg-white/75 px-2.5 py-1 font-mono text-[10.5px] font-bold text-ink-soft backdrop-blur"
                    dir="ltr"
                  >
                    {w.code}
                  </span>
                  <span className="absolute bottom-3 right-3 rounded-full bg-white/70 px-2.5 py-1 text-[10.5px] font-semibold text-ink-soft backdrop-blur">
                    {w.type} · {w.hairType}
                  </span>
                  {recent && w.status === "במלאי" && (
                    <span className="absolute bottom-3 left-3 rounded-full bg-[#fbe9e4] px-2.5 py-1 text-[10.5px] font-bold text-[#b35a43]">
                      חדש במלאי
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[15px] font-bold leading-snug text-ink">{w.model}</h3>
                    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-cream px-2 py-0.5 text-[11px] font-medium text-ink-soft">
                      <span
                        className="h-3 w-3 rounded-full border border-black/10"
                        style={{ backgroundColor: w.colorHex }}
                      />
                      {w.colorName}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="rounded-[12px] bg-[#fcf9f6] px-2.5 py-2 text-center">
                      <Ruler size={13} className="mx-auto text-ink-faint" />
                      <div className="mt-1 text-[12.5px] font-bold leading-none text-ink">{w.length} ס״מ</div>
                      <div className="mt-1 text-[10px] text-ink-faint">אורך</div>
                    </div>
                    <div className="rounded-[12px] bg-[#fcf9f6] px-2.5 py-2 text-center">
                      <Layers size={13} className="mx-auto text-ink-faint" />
                      <div className="mt-1 text-[12.5px] font-bold leading-none text-ink">{w.capSize}</div>
                      <div className="mt-1 text-[10px] text-ink-faint">מידת חבישה</div>
                    </div>
                    <div className="rounded-[12px] bg-[#fcf9f6] px-2.5 py-2 text-center">
                      <Palette size={13} className="mx-auto text-ink-faint" />
                      <div className="mt-1 truncate text-[12.5px] font-bold leading-none text-ink">{w.texture}</div>
                      <div className="mt-1 text-[10px] text-ink-faint">מרקם</div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-soft">
                    <span className="inline-flex items-center gap-1">
                      <Building2 size={12} className="text-ink-faint" />
                      {w.vendor}
                    </span>
                    <span>{w.construction}</span>
                  </div>

                  <div className="mt-3 rounded-[14px] border border-line-soft bg-white px-3 py-2.5">
                    {customer ? (
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/customers/${customer.id}`}
                          className="flex min-w-0 items-center gap-2 text-[12px] font-semibold text-ink transition hover:text-rose-dark"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-soft text-[10px] font-bold text-rose-dark">
                            {customer.firstName.charAt(0)}
                            {customer.lastName.charAt(0)}
                          </span>
                          <span className="truncate">{fullName(customer)}</span>
                        </Link>
                        <span className="shrink-0 text-[10.5px] text-ink-faint">{relativeDay(w.receivedAt)}</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="inline-flex items-center gap-1.5 text-ink-faint">
                          <UserRound size={13} />
                          לא משויכת ללקוחה
                        </span>
                        <span className="shrink-0 text-[10.5px] text-ink-faint">נקלטה {formatDateHe(w.receivedAt, { year: false })}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3.5 flex items-end justify-between gap-3">
                    <div>
                      <div className="font-display text-[22px] font-bold leading-none text-ink">{formatILS(w.price)}</div>
                      <div className="mt-1 text-[11px] text-ink-faint">
                        עלות {formatILS(w.cost)} · מרווח {formatILS(margin)} ({marginPct}%)
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openModal({ type: "wig", wigId: w.id })}
                        aria-label={`עריכת פאה ${w.code}`}
                      >
                        <Pencil size={13} />
                        עריכה
                      </Button>
                      <Button
                        variant="primary"
                        size="icon-sm"
                        onClick={() => openModal({ type: "order", wigId: w.id, customerId: w.customerId })}
                        aria-label={`פתיחת הזמנה לפאה ${w.code}`}
                        title="הזמנה חדשה לפאה"
                      >
                        <Plus size={15} />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* טיפים */}
      <section className="relative overflow-hidden rounded-[24px] border border-line bg-paper p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-gold-soft text-gold">
              <Sparkles size={19} />
            </span>
            <div>
              <h3 className="font-display text-[19px] font-bold text-ink">סוגי פאות במלאי</h3>
              <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-ink-soft">
                המלאי כולל פאות מלאות, טופרס, פאות שיער וכיסויי ראש. כל פאה נושאת קוד ייחודי (SH-XXXX), ספק, עלות, מחיר
                מכירה, מידת חבישה, סוג הבנייה (לייס פרונט, טופ לייס, סקין טופ או בסיס תחרה) והערות טיפול. כשפאה משויכת
                ללקוחה או נכנסת להזמנה, הסטטוס שלה מתעדכן אוטומטית.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[...VENDORS.slice(0, 3), ...CONSTRUCTIONS.slice(0, 2)].map((item) => (
                  <span key={item} className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-medium text-ink-soft">
                    {item}
                  </span>
                ))}
                <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-medium text-ink-soft">{TEXTURES.slice(0, 3).join(" · ")}</span>
              </div>
            </div>
          </div>
          <Button variant="primary" onClick={() => openModal({ type: "wig" })} className="shrink-0">
            <Plus size={16} />
            הוספת פאה למלאי
          </Button>
        </div>
      </section>
    </div>
  );
}
