import type { GiftCard } from "../types";
import { BRAND, GIFT_CARD_DESIGNS } from "../lib/constants";
import { formatDayMonth, formatILS } from "../lib/format";

export function GiftCardVisual({
  card,
  className = "",
  showStatus = false,
  statusLabel,
}: {
  card: Pick<
    GiftCard,
    | "type"
    | "design"
    | "title"
    | "recipientName"
    | "code"
    | "balance"
    | "initialValue"
    | "treatmentsLeft"
    | "treatmentsTotal"
    | "serviceName"
    | "expiresAt"
    | "message"
    | "cancelled"
  >;
  className?: string;
  showStatus?: boolean;
  statusLabel?: string;
}) {
  const d = GIFT_CARD_DESIGNS[card.design];
  const isGift = card.type === "gift";

  return (
    <div
      className={`group relative aspect-[1.62/1] w-full select-none overflow-hidden rounded-[22px] p-5 shadow-[0_18px_38px_-20px_rgba(36,26,29,0.55)] transition-transform duration-300 ${className}`}
      style={{ background: d.bg, color: d.ink }}
    >
      {/* קישוטים */}
      <div
        className="pointer-events-none absolute -left-14 -top-20 h-52 w-52 rounded-full"
        style={{ background: d.pattern }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-12 h-56 w-56 rounded-full border"
        style={{ borderColor: d.pattern, background: "transparent" }}
      />
      <div
        className="pointer-events-none absolute -bottom-10 right-8 h-36 w-36 rounded-full"
        style={{ background: d.pattern, opacity: 0.55 }}
      />
      <div className="pattern-dots pointer-events-none absolute inset-0 opacity-40" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(115deg, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.06) 32%, transparent 45%, transparent 100%)",
        }}
      />

      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full font-display text-[15px] font-bold"
              style={{ background: d.accent, color: "#FFF9F3" }}
            >
              ש
            </span>
            <div className="leading-none">
              <div className="text-[13px] font-bold tracking-tight" style={{ color: d.ink }}>
                {BRAND.name}
              </div>
              <div className="mt-0.5 text-[8.5px] font-semibold tracking-[0.22em]" style={{ color: d.muted }}>
                SHEITEL
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span
              className="rounded-full px-2.5 py-1 text-[10px] font-bold"
              style={{ background: d.chip, color: d.accent }}
            >
              {isGift ? "שובר מתנה" : "כרטיסיית טיפולים"}
            </span>
            {showStatus && statusLabel && (
              <span
                className="rounded-full px-2 py-0.5 text-[9.5px] font-bold"
                style={{ background: d.ink, color: d.bg.includes("gradient") ? "#FFF9F3" : d.chip }}
              >
                {statusLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: d.muted }}>
              {isGift ? "יתרה פתוחה" : isGift ? "" : (card.serviceName ?? "טיפולים")}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              {isGift ? (
                <>
                  <span className="font-display text-[34px] font-bold leading-none tracking-tight sm:text-[38px]">
                    {formatILS(card.balance)}
                  </span>
                  {card.initialValue > 0 && card.balance < card.initialValue && (
                    <span className="text-[11px] font-medium" style={{ color: d.muted }}>
                      מתוך {formatILS(card.initialValue)}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="font-display text-[34px] font-bold leading-none tracking-tight sm:text-[38px]">
                    {card.treatmentsLeft ?? 0}
                  </span>
                  <span className="text-[13px] font-semibold" style={{ color: d.muted }}>
                    מתוך {card.treatmentsTotal ?? 0} טיפולים
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="hidden shrink-0 text-left sm:block">
            <div className="text-[9px] font-semibold uppercase tracking-[0.16em]" style={{ color: d.muted }}>
              בתוקף עד
            </div>
            <div className="mt-1 text-[11.5px] font-bold">{formatDayMonth(card.expiresAt)}</div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-[12.5px] font-bold">עבור {card.recipientName}</div>
            <div className="mt-0.5 text-[9.5px] font-medium" style={{ color: d.muted }}>
              {isGift ? card.title : `כרטיסיית ${card.serviceName ?? "טיפולים"}`}
            </div>
          </div>
          <div
            className="shrink-0 rounded-lg px-2.5 py-1 font-mono text-[10.5px] font-bold tracking-[0.08em]"
            style={{ background: "rgba(255,255,255,0.3)", color: d.ink }}
            dir="ltr"
          >
            {card.code}
          </div>
        </div>
      </div>

      {card.cancelled && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-ink/55 backdrop-blur-[1.5px]">
          <span className="rotate-[-6deg] rounded-xl border-2 border-white/80 px-4 py-1.5 text-[15px] font-extrabold text-white">
            מבוטל
          </span>
        </div>
      )}
    </div>
  );
}
