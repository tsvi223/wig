import { useEffect, type ButtonHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { AVATAR_TONES } from "../lib/constants";
import { cn, initials } from "../lib/format";

/* ---------------- Button ---------------- */

type ButtonVariant = "primary" | "rose" | "secondary" | "ghost" | "soft" | "danger" | "dark-outline";
type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon" | "icon-sm";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-cream hover:bg-plum active:bg-plum-deep shadow-[0_10px_24px_-12px_rgba(36,26,29,0.65)]",
  rose: "bg-rose text-white hover:bg-rose-dark shadow-[0_12px_26px_-14px_rgba(169,88,108,0.8)]",
  secondary: "bg-paper text-ink border border-line hover:border-[#d6c5bb] hover:bg-[#fbf7f3]",
  ghost: "bg-transparent text-ink-soft hover:bg-cream-deep/70 hover:text-ink",
  soft: "bg-rose-soft text-rose-dark hover:bg-[#f2d9de]",
  danger: "bg-[#a84e4e] text-white hover:bg-[#933f3f]",
  "dark-outline": "bg-white/5 text-cream border border-white/20 hover:bg-white/10",
};

const buttonSizes: Record<ButtonSize, string> = {
  xs: "h-8 px-3 text-[12px] gap-1.5 rounded-[10px]",
  sm: "h-9 px-3.5 text-[13px] gap-1.5 rounded-xl",
  md: "h-11 px-5 text-[14px] gap-2 rounded-[14px]",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-2xl",
  icon: "h-11 w-11 rounded-[14px]",
  "icon-sm": "h-9 w-9 rounded-xl",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
}

export function Button({ variant = "primary", size = "md", className, children, ...rest }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex select-none items-center justify-center font-semibold transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------------- Pill / Badge ---------------- */

export function Pill({
  children,
  color = "#6d5d62",
  bg = "#f2ebe5",
  dot = false,
  className,
}: {
  children: ReactNode;
  color?: string;
  bg?: string;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("chip", className)} style={{ color, backgroundColor: bg }}>
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />}
      {children}
    </span>
  );
}

/* ---------------- Avatar ---------------- */

export function Avatar({
  firstName,
  lastName,
  tone = 0,
  size = "md",
  className,
}: {
  firstName: string;
  lastName?: string;
  tone?: number;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const t = AVATAR_TONES[tone % AVATAR_TONES.length];
  const sizes = {
    xs: "h-7 w-7 text-[10px]",
    sm: "h-9 w-9 text-[12px]",
    md: "h-11 w-11 text-[14px]",
    lg: "h-14 w-14 text-[18px]",
    xl: "h-20 w-20 text-[26px]",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-2 ring-white/70",
        sizes[size],
        className,
      )}
      style={{ background: t.bg, color: t.ink }}
      aria-hidden="true"
    >
      {initials(firstName, lastName ?? "")}
    </span>
  );
}

/* ---------------- Form fields ---------------- */

export function FormField({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label && (
        <span className="label">
          {label}
          {required && <span className="mr-0.5 text-rose">*</span>}
        </span>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-[12px] font-medium text-[#a84e4e]">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("field", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn("field", className)} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("field", className)} {...rest} />;
}

/* ---------------- Segmented ---------------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = "md",
}: {
  options: { value: T; label: string; icon?: ReactNode; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      className={cn(
        "inline-flex flex-wrap items-center rounded-[14px] border border-line bg-[#f3ede7] p-1",
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] font-semibold transition-all duration-200",
              size === "sm" ? "h-8 px-3 text-[12px]" : "h-9 px-3.5 text-[13px]",
              active
                ? "bg-paper text-ink shadow-[0_2px_8px_rgba(36,26,29,0.1)]"
                : "text-ink-soft hover:text-ink",
            )}
          >
            {opt.icon}
            {opt.label}
            {typeof opt.count === "number" && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                  active ? "bg-rose-soft text-rose-dark" : "bg-white/70 text-ink-faint",
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Modal / Drawer ---------------- */

const modalWidths = {
  sm: "max-w-[420px]",
  md: "max-w-[540px]",
  lg: "max-w-[680px]",
  xl: "max-w-[860px]",
  "2xl": "max-w-[1040px]",
};

export function Modal({
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  size = "lg",
  drawer = false,
}: {
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof modalWidths;
  drawer?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[90] flex",
        drawer ? "items-stretch justify-start" : "items-center justify-center p-4 sm:p-6",
      )}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 animate-fade-in bg-[#1b1215]/45 backdrop-blur-[3px]"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative flex flex-col overflow-hidden bg-paper shadow-[0_30px_80px_-20px_rgba(28,16,20,0.5)]",
          drawer
            ? "h-full w-full max-w-[600px] animate-drawer rounded-l-none rounded-r-[28px] border-l-0"
            : cn("max-h-[92vh] w-full animate-scale-in rounded-[28px]", modalWidths[size]),
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line-soft px-6 py-5 sm:px-7">
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-soft text-rose-dark">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="font-display truncate text-[22px] font-bold leading-tight text-ink sm:text-[24px]">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגירה"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-ink-soft transition hover:bg-cream-deep hover:text-ink"
          >
            <X size={17} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-7">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line-soft bg-[#fdfaf7] px-6 py-4 sm:px-7">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- Small helpers ---------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[22px] bg-rose-soft text-rose-dark">
        {icon}
      </div>
      <h3 className="font-display text-xl font-bold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-ink-soft">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  color = "#a9586c",
  track = "#f2e7e3",
  className,
}: {
  value: number;
  color?: string;
  track?: string;
  className?: string;
}) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full", className)} style={{ backgroundColor: track }}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function FieldGroup({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cn("rounded-[20px] border border-line-soft bg-[#fcf9f6] p-5", className)}>
      <legend className="px-2 text-[12px] font-bold uppercase tracking-[0.12em] text-ink-faint">{title}</legend>
      {children}
    </fieldset>
  );
}
