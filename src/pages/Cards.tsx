import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  Ban,
  Check,
  Copy,
  CreditCard,
  Eye,
  Gift,
  MessageCircle,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import type { GiftCard, SavedCard } from "../types";
import { BRAND, CARD_BRAND_META, GIFT_CARD_DESIGNS } from "../lib/constants";
import {
  cn,
  formatDateHe,
  formatDayMonth,
  formatILS,
  fullName,
  giftCardLabel,
  giftCardRemainingValue,
  giftCardStatus,
  relativeDay,
  todayISO,
  whatsappLink,
} from "../lib/format";
import { Button, EmptyState, Input, Modal, Pill, Segmented, Select } from "../components/ui";
import { GiftCardVisual } from "../components/GiftCardVisual";

type TabKey = "gift" | "saved";
type GiftStatusFilter = "הכל" | "פעיל" | "מומש חלקית" | "מומש" | "פג תוקף" | "בוטל";
type GiftTypeFilter = "all" | "gift" | "service";

const GIFT_STATUS_TONE: Record<string, { color: string; soft: string }> = {
  פעיל: { color: "#5E7F6B", soft: "#E8F0EA" },
  "מומש חלקית": { color: "#B4863F", soft: "#F7EFE0" },
  מומש: { color: "#7D7276", soft: "#F0ECEA" },
  "פג תוקף": { color: "#A84E4E", soft: "#F8E5E5" },
  בוטל: { color: "#A84E4E", soft: "#F8E5E5" },
};

const TX_KIND_META = {
  issue: { label: "הנפקה", color: "#5C7B98", soft: "#E8F0F6" },
  redeem: { label: "מימוש", color: "#A9586C", soft: "#F7E7EA" },
  topup: { label: "טעינה", color: "#5E7F6B", soft: "#E8F0EA" },
  cancel: { label: "ביטול", color: "#A84E4E", soft: "#F8E5E5" },
} as const;

function isRedeemable(card: GiftCard): boolean {
  const st = giftCardStatus(card);
  return st === "פעיל" || st === "מומש חלקית";
}

function shareText(card: GiftCard): string {
  if (card.type === "gift") {
    return `היי ${card.recipientName}! ${card.message ? `${card.message} ` : ""}קיבלת שובר מתנה מסלון ${BRAND.name} על סך ${formatILS(card.balance)}. קוד השובר: ${card.code}. בתוקף עד ${formatDayMonth(card.expiresAt)}. נתראה! ${BRAND.owner}`;
  }
  return `היי ${card.recipientName}! ${card.message ? `${card.message} ` : ""}כרטיסיית "${card.serviceName ?? card.title}" מסלון ${BRAND.name} מחכה לך — ${giftCardLabel(card)}. קוד הכרטיסייה: ${card.code}. בתוקף עד ${formatDayMonth(card.expiresAt)}. ${BRAND.owner}`;
}

function shareHref(card: GiftCard, phone?: string): string {
  const text = shareText(card);
  if (phone) return whatsappLink(phone, text);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function SavedCardVisual({
  card,
  ownerName,
  active,
  onClick,
}: {
  card: SavedCard;
  ownerName: string;
  active: boolean;
  onClick: () => void;
}) {
  const brand = CARD_BRAND_META[card.brand];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative aspect-[1.62/1] w-full overflow-hidden rounded-[22px] p-5 text-right shadow-[0_18px_38px_-20px_rgba(36,26,29,0.55)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_44px_-20px_rgba(36,26,29,0.6)]",
        active && "ring-2 ring-rose ring-offset-2 ring-offset-cream",
      )}
      style={{
        background: `linear-gradient(135deg, #2b1e24 0%, #3f2933 46%, ${brand.color} 130%)`,
        color: "#FBF2E9",
      }}
    >
      <div
        className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full opacity-25"
        style={{ background: brand.color }}
      />
      <div className="pattern-dots pointer-events-none absolute inset-0 opacity-25" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.15)_0%,rgba(255,255,255,0.03)_32%,transparent_46%)]" />

      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#e6c79c] to-[#b4863f] font-display text-[15px] font-bold text-[#2a1c22]">
              ש
            </span>
            <div className="leading-none">
              <div className="text-[12px] font-bold">שייטל</div>
              <div className="mt-0.5 text-[8px] font-semibold tracking-[0.22em] text-white/55">SHEITEL PAY</div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            {card.isDefault && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold text-[#f3d7a8] backdrop-blur">
                <Star size={9} fill="currentColor" />
                ברירת מחדל
              </span>
            )}
            <span
              className="rounded-lg px-2 py-1 text-[10.5px] font-extrabold tracking-wide"
              style={{ backgroundColor: brand.soft, color: brand.color }}
              dir="ltr"
            >
              {brand.mark}
            </span>
          </div>
        </div>

        <div>
          <div className="mb-2.5 flex items-center gap-2">
            <span className="relative h-7 w-9 overflow-hidden rounded-md bg-gradient-to-br from-[#e8c98f] via-[#c9a25a] to-[#9c7538]">
              <span className="absolute inset-x-0 top-1/2 h-px bg-black/20" />
              <span className="absolute inset-y-0 left-1/2 w-px bg-black/20" />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">Debit · Credit</span>
          </div>
          <div className="font-mono text-[17px] font-semibold tracking-[0.14em] text-white/95 sm:text-[19px]" dir="ltr">
            •••• •••• •••• {card.last4}
          </div>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-white/50">בעלת הכרטיס</div>
            <div className="mt-0.5 truncate text-[12px] font-bold">{card.holderName || ownerName}</div>
          </div>
          <div className="shrink-0 text-left">
            <div className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-white/50">תוקף</div>
            <div className="mt-0.5 font-mono text-[12px] font-bold" dir="ltr">
              {card.expiry}
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}

export function Cards() {
  const {
    state,
    openModal,
    toast,
    cancelGiftCard,
    removeSavedCard,
    setDefaultSavedCard,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const openCardId = searchParams.get("card");

  const [tab, setTab] = useState<TabKey>("gift");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<GiftStatusFilter>("הכל");
  const [typeFilter, setTypeFilter] = useState<GiftTypeFilter>("all");
  const [savedQuery, setSavedQuery] = useState("");
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const today = todayISO();

  useEffect(() => {
    if (openCardId) setTab("gift");
  }, [openCardId]);

  const openCard = openCardId ? state.giftCards.find((g) => g.id === openCardId) : undefined;
  const activeSaved = activeSavedId ? state.savedCards.find((c) => c.id === activeSavedId) : undefined;

  function openCardDrawer(id: string) {
    const next = new URLSearchParams(searchParams);
    next.set("card", id);
    setSearchParams(next, { replace: false });
  }

  function closeCardDrawer() {
    const next = new URLSearchParams(searchParams);
    next.delete("card");
    setSearchParams(next, { replace: true });
  }

  const stats = useMemo(() => {
    const monthPrefix = today.slice(0, 7);
    let activeCount = 0;
    let liability = 0;
    let issuedThisMonth = 0;
    let redeemedThisMonth = 0;
    let activeGiftCount = 0;
    let activeServiceCount = 0;
    state.giftCards.forEach((g) => {
      const st = giftCardStatus(g);
      if (st === "פעיל" || st === "מומש חלקית") {
        activeCount += 1;
        if (g.type === "gift") activeGiftCount += 1;
        else activeServiceCount += 1;
      }
      if (st !== "בוטל") liability += giftCardRemainingValue(g);
      if (g.issuedAt.startsWith(monthPrefix)) issuedThisMonth += 1;
      g.transactions.forEach((tx) => {
        if (tx.kind === "redeem" && tx.date.startsWith(monthPrefix)) {
          redeemedThisMonth += g.type === "gift" ? (tx.amount ?? 0) : (tx.units ?? 0) * (g.unitPrice ?? 0);
        }
      });
    });
    return {
      total: state.giftCards.length,
      activeCount,
      activeGiftCount,
      activeServiceCount,
      liability,
      issuedThisMonth,
      redeemedThisMonth,
    };
  }, [state.giftCards, today]);

  const statusCounts = useMemo(() => {
    const counts: Record<GiftStatusFilter, number> = {
      הכל: state.giftCards.length,
      פעיל: 0,
      "מומש חלקית": 0,
      מומש: 0,
      "פג תוקף": 0,
      בוטל: 0,
    };
    state.giftCards.forEach((g) => {
      counts[giftCardStatus(g)] += 1;
    });
    return counts;
  }, [state.giftCards]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.giftCards
      .filter((g) => {
        if (typeFilter !== "all" && g.type !== typeFilter) return false;
        if (statusFilter !== "הכל" && giftCardStatus(g) !== statusFilter) return false;
        if (!q) return true;
        const customer = state.customers.find((c) => c.id === g.customerId);
        return [g.code, g.title, g.recipientName, g.serviceName ?? "", customer ? fullName(customer) : ""]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const rank = (g: GiftCard) => {
          const st = giftCardStatus(g);
          return st === "פעיל" ? 0 : st === "מומש חלקית" ? 1 : st === "מומש" ? 2 : st === "פג תוקף" ? 3 : 4;
        };
        return rank(a) - rank(b) || b.issuedAt.localeCompare(a.issuedAt);
      });
  }, [state.giftCards, state.customers, query, statusFilter, typeFilter]);

  const filteredSaved = useMemo(() => {
    const q = savedQuery.trim().toLowerCase();
    return state.savedCards
      .map((card) => ({ card, customer: state.customers.find((c) => c.id === card.customerId) }))
      .filter(({ card, customer }) => {
        if (!q) return true;
        return [card.last4, card.brand, card.holderName, card.expiry, customer ? fullName(customer) : "", customer?.phone ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const cA = a.customer ? fullName(a.customer) : "";
        const cB = b.customer ? fullName(b.customer) : "";
        return cA.localeCompare(cB, "he") || Number(b.card.isDefault) - Number(a.card.isDefault);
      });
  }, [state.savedCards, state.customers, savedQuery]);

  const savedCustomerCount = useMemo(
    () => new Set(state.savedCards.map((c) => c.customerId)).size,
    [state.savedCards],
  );

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      toast(`הקוד ${code} הועתק ללוח`);
    } catch {
      toast("לא ניתן להעתיק את הקוד מהדפדפן", "error");
    }
  }

  function handleCancel(card: GiftCard) {
    if (window.confirm(`לבטל את הכרטיס ${card.code}? היתרה הפתוחה (${giftCardLabel(card)}) תאבד ולא ניתן יהיה לממש אותו.`)) {
      cancelGiftCard(card.id);
    }
  }

  function handleRemoveSaved(card: SavedCard) {
    const customer = state.customers.find((c) => c.id === card.customerId);
    if (window.confirm(`להסיר את הכרטיס ${card.brand} •••• ${card.last4} של ${customer ? fullName(customer) : "הלקוחה"}?`)) {
      removeSavedCard(card.id);
      if (activeSavedId === card.id) setActiveSavedId(null);
    }
  }

  const drawerCard = openCard;

  return (
    <div className="space-y-6">
      {/* כותרת */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-[11.5px] font-bold text-gold">
            <Gift size={12} />
            ארנק הכרטיסים
          </div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]">
            כרטיסים ומתנות
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            הנפקה, מימוש וטעינה של שוברי מתנה וכרטיסיות טיפולים, וניהול כרטיסי האשראי השמורים של הלקוחות.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => openModal({ type: "saved-card" })}>
            <CreditCard size={16} />
            כרטיס אשראי חדש
          </Button>
          <Button variant="primary" onClick={() => openModal({ type: "gift-card" })}>
            <Plus size={16} />
            הנפקת כרטיס
          </Button>
        </div>
      </div>

      {/* טאבים ראשיים */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<TabKey>
          value={tab}
          onChange={setTab}
          options={[
            {
              value: "gift",
              label: "שוברי מתנה וכרטיסיות",
              icon: <Gift size={15} />,
              count: stats.total,
            },
            {
              value: "saved",
              label: "כרטיסי אשראי שמורים",
              icon: <CreditCard size={15} />,
              count: state.savedCards.length,
            },
          ]}
        />
        <div className="text-[12px] text-ink-faint">
          {tab === "gift" ? "יתרה פתוחה כוללת: " : "לקוחות עם כרטיס שמור: "}
          <span className="font-bold text-ink">
            {tab === "gift" ? formatILS(stats.liability) : savedCustomerCount}
          </span>
        </div>
      </div>

      {tab === "gift" && (
        <>
          {/* מדדים */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2e1e25] via-[#3d2731] to-[#573240] p-5 text-cream shadow-[0_22px_45px_-24px_rgba(46,30,37,0.8)]">
              <div className="pointer-events-none absolute -left-10 -top-14 h-40 w-40 rounded-full bg-[#b5687d]/30 blur-2xl" />
              <div className="pattern-dots pointer-events-none absolute inset-0 opacity-35" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-[#d9c5c9]">התחייבות פתוחה</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-white/10 text-[#f3d7a8]">
                    <Wallet size={17} />
                  </span>
                </div>
                <div className="mt-2 font-display text-[28px] font-bold leading-none sm:text-[32px]">{formatILS(stats.liability)}</div>
                <div className="mt-2 text-[11.5px] text-[#d9c5c9]/80">יתרות שוברים וטיפולים שטרם מומשו</div>
              </div>
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink-soft">כרטיסים פעילים</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-sage-soft text-sage">
                  <BadgeCheck size={17} />
                </span>
              </div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{stats.activeCount}</div>
              <div className="mt-2 text-[11.5px] text-ink-faint">
                {stats.activeGiftCount} שוברי מתנה · {stats.activeServiceCount} כרטיסיות
              </div>
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink-soft">הונפקו החודש</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-[#E8F0F6] text-[#5C7B98]">
                  <Sparkles size={17} />
                </span>
              </div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{stats.issuedThisMonth}</div>
              <div className="mt-2 text-[11.5px] text-ink-faint">כרטיסים חדשים שנוצרו החודש</div>
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink-soft">מומשו החודש</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-rose-soft text-rose-dark">
                  <ReceiptText size={17} />
                </span>
              </div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{formatILS(stats.redeemedThisMonth)}</div>
              <div className="mt-2 text-[11.5px] text-ink-faint">שווי מימושים בכרטיסים החודש</div>
            </div>
          </div>

          {/* סינון */}
          <div className="card p-4 sm:p-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="relative w-full xl:max-w-[340px]">
                <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="חיפוש לפי קוד, שם מקבלת או כותרת…"
                  className="pr-10"
                  aria-label="חיפוש כרטיסים"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="no-scrollbar -mx-1 max-w-full overflow-x-auto px-1">
                  <Segmented<GiftStatusFilter>
                    value={statusFilter}
                    onChange={setStatusFilter}
                    size="sm"
                    options={[
                      { value: "הכל", label: "הכל", count: statusCounts["הכל"] },
                      { value: "פעיל", label: "פעיל", count: statusCounts["פעיל"] },
                      { value: "מומש חלקית", label: "מומש חלקית", count: statusCounts["מומש חלקית"] },
                      { value: "מומש", label: "מומש", count: statusCounts["מומש"] },
                      { value: "פג תוקף", label: "פג תוקף", count: statusCounts["פג תוקף"] },
                      ...(statusCounts["בוטל"] > 0 ? [{ value: "בוטל" as const, label: "בוטל", count: statusCounts["בוטל"] }] : []),
                    ]}
                  />
                </div>
                <Select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as GiftTypeFilter)}
                  className="!h-9 w-auto min-w-[132px] !rounded-xl !text-[12.5px]"
                  aria-label="סוג כרטיס"
                >
                  <option value="all">כל הסוגים</option>
                  <option value="gift">שוברי מתנה</option>
                  <option value="service">כרטיסיות טיפולים</option>
                </Select>
              </div>
            </div>
            {(query || statusFilter !== "הכל" || typeFilter !== "all") && (
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-3 text-[12.5px] text-ink-soft">
                <span>
                  מציג {filteredCards.length} מתוך {state.giftCards.length} כרטיסים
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

          {/* גריד כרטיסים */}
          {filteredCards.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<Gift size={26} />}
                title={state.giftCards.length === 0 ? "עדיין לא הונפקו כרטיסים" : "לא נמצאו כרטיסים מתאימים"}
                description={
                  state.giftCards.length === 0
                    ? "שוברי מתנה וכרטיסיות טיפולים הם מתנה מושלמת לחגים, ימי הולדת ולכלות. אפשר להנפיק כרטיס ראשון בלחיצה."
                    : "אפשר לשנות את הסינון או לחפש לפי קוד, שם או כותרת."
                }
                action={
                  state.giftCards.length === 0 ? (
                    <Button variant="primary" onClick={() => openModal({ type: "gift-card" })}>
                      <Plus size={16} />
                      הנפקת כרטיס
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
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredCards.map((card) => {
                const st = giftCardStatus(card);
                const tone = GIFT_STATUS_TONE[st];
                const customer = state.customers.find((c) => c.id === card.customerId);
                const redeemable = isRedeemable(card);
                const design = GIFT_CARD_DESIGNS[card.design];
                return (
                  <article key={card.id} className="card flex flex-col p-4">
                    <button
                      type="button"
                      onClick={() => openCardDrawer(card.id)}
                      className="block w-full text-right transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose focus-visible:ring-offset-2 focus-visible:ring-offset-paper rounded-[22px]"
                      aria-label={`פתיחת פרטי הכרטיס ${card.title} עבור ${card.recipientName}`}
                    >
                      <GiftCardVisual card={card} showStatus statusLabel={st} />
                    </button>

                    <div className="mt-4 flex items-start justify-between gap-3 px-1">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Pill color={tone.color} bg={tone.soft} dot>
                            {st}
                          </Pill>
                          <span className="text-[11px] text-ink-faint">
                            בתוקף עד {formatDayMonth(card.expiresAt)}
                            {st === "פעיל" || st === "מומש חלקית" ? ` · ${relativeDay(card.expiresAt)}` : ""}
                          </span>
                        </div>
                        <div className="mt-1.5 text-[13px] font-semibold text-ink">
                          {card.type === "gift" ? `שובר מתנה · ${card.recipientName}` : `כרטיסיית ${card.serviceName ?? "טיפולים"} · ${card.recipientName}`}
                        </div>
                        {customer ? (
                          <Link
                            to={`/customers/${customer.id}`}
                            className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-faint transition hover:text-rose-dark"
                          >
                            משויך ל־{fullName(customer)}
                            <span aria-hidden>←</span>
                          </Link>
                        ) : (
                          <div className="mt-0.5 text-[11.5px] text-ink-faint">ללא לקוחה משויכת</div>
                        )}
                      </div>
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: `${design.accent}1a`, color: design.accent }}
                        title={`עיצוב ${design.label}`}
                      >
                        <Gift size={14} />
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-3.5">
                      {redeemable ? (
                        <Button variant="primary" size="sm" onClick={() => openModal({ type: "redeem-card", cardId: card.id })}>
                          <ReceiptText size={14} />
                          מימוש
                        </Button>
                      ) : st === "פג תוקף" ? (
                        <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#f8e5e5] px-3 text-[12px] font-semibold text-[#a84e4e]">
                          <Ban size={13} />
                          פג תוקף
                        </span>
                      ) : (
                        <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-cream px-3 text-[12px] font-semibold text-ink-faint">
                          <Check size={13} />
                          {st === "מומש" ? "מומש במלואו" : "בוטל"}
                        </span>
                      )}
                      {card.type === "gift" && st !== "בוטל" && st !== "פג תוקף" && (
                        <Button variant="secondary" size="sm" onClick={() => openModal({ type: "topup-card", cardId: card.id })}>
                          <Plus size={14} />
                          טעינה
                        </Button>
                      )}
                      <a
                        href={shareHref(card, customer?.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sage-soft px-3 text-[12.5px] font-semibold text-sage transition hover:bg-sage hover:text-white"
                        title="שליחת הכרטיס בוואטסאפ"
                      >
                        <Send size={13} />
                        שליחה
                      </a>
                      <div className="mr-auto flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openModal({ type: "gift-card", cardId: card.id })}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink-soft transition hover:bg-cream-deep hover:text-ink"
                          aria-label={`עריכת ${card.title}`}
                          title="עריכת כרטיס"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openCardDrawer(card.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink-soft transition hover:bg-cream-deep hover:text-ink"
                          aria-label={`פרטי ${card.title}`}
                          title="פרטים מלאים"
                        >
                          <Eye size={15} />
                        </button>
                        {st !== "בוטל" && (
                          <button
                            type="button"
                            onClick={() => handleCancel(card)}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink-faint transition hover:bg-[#f8e5e5] hover:text-[#a84e4e]"
                            aria-label={`ביטול ${card.title}`}
                            title="ביטול כרטיס"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* כרטיסיית מידע */}
          <section className="relative overflow-hidden rounded-[24px] border border-[#ead9c2] bg-gradient-to-br from-[#fbf4e8] via-[#f8efe0] to-[#f3e3ce] p-5 sm:p-6">
            <div className="pointer-events-none absolute -left-8 -top-10 h-36 w-36 rounded-full bg-[#e7c79a]/45 blur-2xl" />
            <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#b4863f] text-white shadow-[0_10px_20px_-10px_rgba(180,134,63,0.9)]">
                  <Ticket size={19} />
                </span>
                <div>
                  <h3 className="font-display text-[19px] font-bold text-ink">איך זה עובד?</h3>
                  <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-soft">
                    שובר מתנה נטען ביתרה כספית וניתן לממש אותו בחלקים או במלואו, גם כנגד הזמנה פתוחה. כרטיסיית טיפולים
                    נספרת ביחידות טיפול — כל מימוש מוריד טיפול אחד מהיתרה. מימוש בשובר כנגד הזמנה נרשם אוטומטית כתשלום בכרטיס הלקוחה.
                  </p>
                </div>
              </div>
              <Button variant="primary" onClick={() => openModal({ type: "gift-card" })} className="shrink-0">
                <Plus size={16} />
                הנפקת כרטיס חדש
              </Button>
            </div>
          </section>
        </>
      )}

      {tab === "saved" && (
        <>
          {/* מדדים */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink-soft">כרטיסים שמורים</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-rose-soft text-rose-dark">
                  <CreditCard size={17} />
                </span>
              </div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{state.savedCards.length}</div>
              <div className="mt-2 text-[11.5px] text-ink-faint">אמצעי תשלום זמינים לחיוב מהיר</div>
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink-soft">לקוחות עם כרטיס</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-sage-soft text-sage">
                  <Wallet size={17} />
                </span>
              </div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">{savedCustomerCount}</div>
              <div className="mt-2 text-[11.5px] text-ink-faint">מתוך {state.customers.length} לקוחות</div>
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink-soft">ברירות מחדל</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-gold-soft text-gold">
                  <Star size={17} />
                </span>
              </div>
              <div className="mt-2 font-display text-[30px] font-bold leading-none text-ink">
                {state.savedCards.filter((c) => c.isDefault).length}
              </div>
              <div className="mt-2 text-[11.5px] text-ink-faint">כרטיסים מועדפים לחיוב</div>
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink-soft">אבטחת מידע</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-[#E8F0F6] text-[#5C7B98]">
                  <ShieldCheck size={17} />
                </span>
              </div>
              <div className="mt-2 font-display text-[24px] font-bold leading-none text-ink">PCI מוקשח</div>
              <div className="mt-2 text-[11.5px] text-ink-faint">נשמרות רק 4 הספרות האחרונות</div>
            </div>
          </div>

          <div className="card p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-[340px]">
                <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
                <Input
                  value={savedQuery}
                  onChange={(e) => setSavedQuery(e.target.value)}
                  placeholder="חיפוש לפי לקוחה, 4 ספרות אחרונות או סוג כרטיס…"
                  className="pr-10"
                  aria-label="חיפוש כרטיסי אשראי"
                />
              </div>
              <Button variant="primary" size="sm" onClick={() => openModal({ type: "saved-card" })}>
                <Plus size={15} />
                הוספת כרטיס אשראי
              </Button>
            </div>
          </div>

          {filteredSaved.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<CreditCard size={26} />}
                title={state.savedCards.length === 0 ? "אין כרטיסי אשראי שמורים" : "לא נמצאו כרטיסים"}
                description={
                  state.savedCards.length === 0
                    ? "שמירת כרטיס אשראי מאפשרת חיוב מהיר של הלקוחות ללא הזנה חוזרת של פרטי הכרטיס."
                    : "אפשר לנסות חיפוש אחר לפי שם הלקוחה או 4 הספרות האחרונות."
                }
                action={
                  state.savedCards.length === 0 ? (
                    <Button variant="primary" onClick={() => openModal({ type: "saved-card" })}>
                      <Plus size={16} />
                      הוספת כרטיס אשראי
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={() => setSavedQuery("")}>
                      ניקוי חיפוש
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {filteredSaved.map(({ card, customer }) => (
                  <div key={card.id} className="space-y-3">
                    <SavedCardVisual
                      card={card}
                      ownerName={customer ? fullName(customer) : card.holderName}
                      active={activeSavedId === card.id}
                      onClick={() => setActiveSavedId(card.id)}
                    />
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className="min-w-0">
                        {customer ? (
                          <Link
                            to={`/customers/${customer.id}`}
                            className="block truncate text-[13px] font-semibold text-ink transition hover:text-rose-dark"
                          >
                            {fullName(customer)}
                          </Link>
                        ) : (
                          <span className="block truncate text-[13px] font-semibold text-ink">לקוחה לא מזוהה</span>
                        )}
                        <span className="block truncate text-[11.5px] text-ink-faint">
                          {card.brand} •••• {card.last4} · נוסף {formatDateHe(card.addedAt, { year: false })}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {!card.isDefault && (
                          <button
                            type="button"
                            onClick={() => setDefaultSavedCard(card.id)}
                            title="קביעה כברירת מחדל"
                            aria-label={`קביעת הכרטיס ${card.last4} כברירת מחדל`}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink-faint transition hover:bg-gold-soft hover:text-gold"
                          >
                            <Star size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openModal({ type: "charge-card", cardId: card.id })}
                          title="חיוב בכרטיס"
                          aria-label={`חיוב בכרטיס ${card.last4}`}
                          className="flex h-8 items-center gap-1 rounded-full bg-ink px-3 text-[11.5px] font-semibold text-cream transition hover:bg-plum"
                        >
                          <Wallet size={13} />
                          חיוב
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSaved(card)}
                          title="הסרת כרטיס"
                          aria-label={`הסרת הכרטיס ${card.last4}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink-faint transition hover:bg-[#f8e5e5] hover:text-[#a84e4e]"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* פאנל צד */}
              <aside className="space-y-4">
                {activeSaved && (
                  <section className="card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-[20px] font-bold text-ink">פרטי הכרטיס</h3>
                        <p className="mt-0.5 text-[12.5px] text-ink-soft">מידע מאובטח — רק 4 הספרות האחרונות נשמרות</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveSavedId(null)}
                        aria-label="סגירת פרטי הכרטיס"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink-faint transition hover:text-ink"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <dl className="mt-4 space-y-2.5 text-[13px]">
                      {[
                        { label: "לקוחה", value: state.customers.find((c) => c.id === activeSaved.customerId) ? fullName(state.customers.find((c) => c.id === activeSaved.customerId)!) : "—" },
                        { label: "רשת", value: activeSaved.brand },
                        { label: "מספר כרטיס", value: `•••• •••• •••• ${activeSaved.last4}`, dir: "ltr" as const },
                        { label: "בעלת הכרטיס", value: activeSaved.holderName },
                        { label: "תוקף", value: activeSaved.expiry, dir: "ltr" as const },
                        { label: "נוסף למערכת", value: formatDateHe(activeSaved.addedAt, { year: true }) },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center justify-between gap-3 border-b border-line-soft pb-2.5 last:border-0 last:pb-0">
                          <dt className="text-ink-faint">{row.label}</dt>
                          <dd className="truncate font-semibold text-ink" dir={row.dir}>
                            {row.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button variant="primary" size="sm" onClick={() => openModal({ type: "charge-card", cardId: activeSaved.id })}>
                        <Wallet size={14} />
                        חיוב חדש בכרטיס
                      </Button>
                      {!activeSaved.isDefault && (
                        <Button variant="secondary" size="sm" onClick={() => setDefaultSavedCard(activeSaved.id)}>
                          <Star size={14} />
                          קביעה כברירת מחדל
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => handleRemoveSaved(activeSaved)}>
                        <Trash2 size={14} />
                        הסרה
                      </Button>
                    </div>
                  </section>
                )}

                <section className="relative overflow-hidden rounded-[24px] border border-line bg-paper p-5">
                  <div className="flex items-center gap-2 text-[12px] font-bold text-ink">
                    <ShieldCheck size={15} className="text-sage" />
                    שמירה מאובטחת של כרטיסי אשראי
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">
                    בהתאם לתקן PCI-DSS, המערכת אינה שומרת מספרי כרטיס מלאים או קוד CVV. נשמרים רק סוג הכרטיס, 4 הספרות
                    האחרונות, תוקף ושם בעלת הכרטיס — בדיוק מה שצריך כדי לזהות את הכרטיס ולחייב אותו במהירות.
                  </p>
                </section>
              </aside>
            </div>
          )}
        </>
      )}

      {/* מגירת פרטי כרטיס */}
      {drawerCard && (
        <Modal
          onClose={closeCardDrawer}
          drawer
          title={drawerCard.title}
          subtitle={`${drawerCard.type === "gift" ? "שובר מתנה" : "כרטיסיית טיפולים"} · ${drawerCard.recipientName}`}
          icon={drawerCard.type === "gift" ? <Gift size={20} /> : <Ticket size={20} />}
          footer={
            <>
              <div className="flex flex-wrap items-center gap-2">
                {isRedeemable(drawerCard) && (
                  <Button variant="primary" size="sm" onClick={() => openModal({ type: "redeem-card", cardId: drawerCard.id })}>
                    <ReceiptText size={14} />
                    מימוש בכרטיס
                  </Button>
                )}
                {drawerCard.type === "gift" && isRedeemable(drawerCard) && (
                  <Button variant="secondary" size="sm" onClick={() => openModal({ type: "topup-card", cardId: drawerCard.id })}>
                    <Plus size={14} />
                    טעינת יתרה
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => openModal({ type: "gift-card", cardId: drawerCard.id })}>
                  <Pencil size={14} />
                  עריכה
                </Button>
              </div>
              <Button variant="ghost" size="sm" onClick={closeCardDrawer}>
                סגירה
              </Button>
            </>
          }
        >
          <div className="space-y-5">
            <div className="mx-auto max-w-[460px]">
              <GiftCardVisual card={drawerCard} showStatus statusLabel={giftCardStatus(drawerCard)} />
            </div>

            {/* קוד ושיתוף */}
            <div className="flex flex-col gap-3 rounded-[20px] border border-line-soft bg-[#fcf9f6] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">קוד הכרטיס</div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono text-[19px] font-bold tracking-[0.08em] text-ink" dir="ltr">
                    {drawerCard.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCode(drawerCard.code)}
                    aria-label="העתקת קוד הכרטיס"
                    title="העתקת קוד"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-paper text-ink-soft ring-1 ring-line transition hover:bg-cream hover:text-ink"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isRedeemable(drawerCard) && drawerCard.type === "gift" && (
                  <Button variant="secondary" size="sm" onClick={() => openModal({ type: "topup-card", cardId: drawerCard.id })}>
                    <Plus size={14} />
                    טעינה
                  </Button>
                )}
                <a
                  href={shareHref(
                    drawerCard,
                    state.customers.find((c) => c.id === drawerCard.customerId)?.phone,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sage px-3.5 text-[13px] font-semibold text-white transition hover:bg-[#4f6f5c]"
                >
                  <MessageCircle size={14} />
                  שליחה בוואטסאפ
                </a>
              </div>
            </div>

            {/* מצב ופרטים */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "סטטוס", value: giftCardStatus(drawerCard) },
                { label: "בתוקף עד", value: formatDateHe(drawerCard.expiresAt, { year: true }) },
                {
                  label: drawerCard.type === "gift" ? "יתרה נוכחית" : "טיפולים שנותרו",
                  value: giftCardLabel(drawerCard),
                },
                {
                  label: drawerCard.type === "gift" ? "שווי מקורי" : "מחיר לטיפול",
                  value:
                    drawerCard.type === "gift"
                      ? formatILS(drawerCard.initialValue)
                      : formatILS(drawerCard.unitPrice ?? 0),
                },
                { label: "הונפק בתאריך", value: formatDateHe(drawerCard.issuedAt, { year: true }) },
                { label: "עיצוב", value: GIFT_CARD_DESIGNS[drawerCard.design].label },
              ].map((item) => (
                <div key={item.label} className="rounded-[16px] border border-line-soft bg-[#fcf9f6] px-4 py-3">
                  <div className="text-[11px] font-medium text-ink-faint">{item.label}</div>
                  <div className="mt-0.5 text-[13.5px] font-bold text-ink">{item.value}</div>
                </div>
              ))}
            </div>

            {/* לקוחה ומקבלת */}
            <div className="rounded-[20px] border border-line-soft bg-[#fcf9f6] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-medium text-ink-faint">מקבלת המתנה</div>
                  <div className="mt-0.5 text-[14px] font-bold text-ink">{drawerCard.recipientName}</div>
                </div>
                {(() => {
                  const customer = state.customers.find((c) => c.id === drawerCard.customerId);
                  return customer ? (
                    <Link
                      to={`/customers/${customer.id}`}
                      onClick={closeCardDrawer}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition hover:border-rose hover:text-rose-dark"
                    >
                      כרטיס הלקוחה: {fullName(customer)}
                      <span aria-hidden>←</span>
                    </Link>
                  ) : (
                    <span className="text-[12px] text-ink-faint">לא משויך לכרטיס לקוחה</span>
                  );
                })()}
              </div>
              {drawerCard.message && (
                <p className="mt-3 rounded-[14px] border border-dashed border-line bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-soft">
                  <span className="font-semibold text-ink">הודעה מצורפת: </span>
                  {drawerCard.message}
                </p>
              )}
            </div>

            {/* היסטוריית פעולות */}
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-[18px] font-bold text-ink">היסטוריית פעולות</h3>
                <span className="text-[11.5px] text-ink-faint">{drawerCard.transactions.length} פעולות</span>
              </div>
              <div className="relative space-y-2">
                {[...drawerCard.transactions].reverse().map((tx) => {
                  const meta = TX_KIND_META[tx.kind];
                  const isPositive = tx.kind === "issue" || tx.kind === "topup";
                  const amountLabel =
                    tx.amount !== undefined
                      ? `${isPositive ? "+" : "−"}${formatILS(tx.amount)}`
                      : tx.units !== undefined
                        ? `${isPositive ? "+" : "−"}${tx.units} טיפולים`
                        : null;
                  return (
                    <div key={tx.id} className="flex items-center gap-3 rounded-[16px] border border-line-soft bg-[#fcf9f6] px-3.5 py-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: meta.soft, color: meta.color }}
                      >
                        {tx.kind === "redeem" ? <ReceiptText size={15} /> : tx.kind === "topup" ? <Plus size={15} /> : tx.kind === "cancel" ? <Ban size={15} /> : <Gift size={15} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-semibold text-ink">{tx.description}</div>
                        <div className="mt-0.5 text-[11.5px] text-ink-faint">{formatDateHe(tx.date, { year: true })}</div>
                      </div>
                      <div className="shrink-0 text-left">
                        {amountLabel && (
                          <div className={cn("text-[12.5px] font-bold", isPositive ? "text-sage" : "text-rose-dark")} dir="ltr">
                            {amountLabel}
                          </div>
                        )}
                        <div className="text-[10.5px] font-semibold" style={{ color: meta.color }}>
                          {meta.label}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {giftCardStatus(drawerCard) !== "בוטל" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#f1d6d6] bg-[#fdf5f5] px-4 py-3">
                <div className="text-[12px] leading-relaxed text-[#8a4a4a]">
                  ביטול הכרטיס יאפס את היתרה הפתוחה ({giftCardLabel(drawerCard)}) ולא ניתן יהיה לשחזר אותו.
                </div>
                <Button variant="danger" size="sm" onClick={() => handleCancel(drawerCard)}>
                  <Trash2 size={14} />
                  ביטול הכרטיס
                </Button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
