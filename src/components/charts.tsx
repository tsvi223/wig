import { formatILS, formatNumber } from "../lib/format";

export function RevenueBars({
  data,
}: {
  data: { date: string; label: string; total: number }[];
}) {
  const max = Math.max(1000, ...data.map((d) => d.total));
  const roundedMax = Math.ceil(max / 1000) * 1000;
  const ticks = [roundedMax, Math.round(roundedMax * 0.66), Math.round(roundedMax * 0.33), 0];
  const todayIdx = data.length - 1;

  return (
    <div className="flex h-[248px] w-full gap-3" dir="ltr">
      {/* ציר Y בצד שמאל */}
      <div className="flex h-[200px] w-11 shrink-0 flex-col justify-between pb-0 text-left text-[10.5px] font-medium text-ink-faint">
        {ticks.map((t, i) => (
          <span key={i} className="-translate-y-1/2 first:translate-y-0 last:-translate-y-full">
            ₪{t >= 1000 ? `${Math.round(t / 1000)}k` : t}
          </span>
        ))}
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="relative flex h-[200px] items-end">
          {/* קווי רשת */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {ticks.map((_, i) => (
              <div key={i} className="h-px w-full bg-line-soft" />
            ))}
          </div>
          <div className="relative flex h-full w-full items-end justify-between gap-2 px-1 sm:gap-4">
            {data.map((d, i) => {
              const h = Math.max(4, Math.round((d.total / roundedMax) * 100));
              const isToday = i === todayIdx;
              return (
                <div key={d.date} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                  <div className="pointer-events-none absolute bottom-full z-10 mb-2 hidden -translate-y-1 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-[11px] font-semibold text-cream shadow-lg group-hover:block">
                    {formatILS(d.total)}
                  </div>
                  <div
                    className="w-full max-w-[38px] rounded-t-[10px] transition-all duration-500 ease-out"
                    style={{
                      height: `${h}%`,
                      background: isToday
                        ? "linear-gradient(180deg, #B56076 0%, #8C4355 100%)"
                        : "linear-gradient(180deg, #EAD2D7 0%, #F3E3E5 100%)",
                      boxShadow: isToday ? "0 10px 20px -10px rgba(140,67,85,0.55)" : undefined,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-3 flex justify-between gap-2 px-1 sm:gap-4">
          {data.map((d, i) => (
            <div
              key={d.date}
              className={`flex-1 text-center text-[11px] font-semibold ${
                i === todayIdx ? "text-rose-dark" : "text-ink-faint"
              }`}
            >
              {d.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DonutChart({
  segments,
  centerLabel,
  centerValue,
  size = 168,
  thickness = 16,
}: {
  segments: { label: string; value: number; color: string }[];
  centerLabel?: string;
  centerValue?: string;
  size?: number;
  thickness?: number;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const radius = 50 - thickness / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#F2EAE4" strokeWidth={thickness} />
        {total > 0 &&
          segments.map((seg) => {
            const fraction = seg.value / total;
            const dash = Math.max(0, fraction * circumference - (segments.length > 1 ? 1.4 : 0));
            const el = (
              <circle
                key={seg.label}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
            );
            offset += fraction * circumference;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {centerValue && <span className="font-display text-[24px] font-bold leading-none text-ink">{centerValue}</span>}
        {centerLabel && <span className="mt-1.5 text-[11px] font-medium text-ink-faint">{centerLabel}</span>}
      </div>
    </div>
  );
}

export function MiniSparkline({
  values,
  color = "#A9586C",
  width = 96,
  height = 34,
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - 4 - ((v - min) / range) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const area = `0,${height} ${points.join(" ")} ${width},${height}`;
  const id = `sp-${color.replace("#", "")}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${id})`} />
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={width}
        cy={Number(points[points.length - 1].split(",")[1])}
        r="3"
        fill="#fff"
        stroke={color}
        strokeWidth="2"
      />
    </svg>
  );
}

export function compactNumber(n: number): string {
  return n >= 1000 ? `${formatNumber(Math.round(n / 100) / 10)}k` : formatNumber(n);
}
