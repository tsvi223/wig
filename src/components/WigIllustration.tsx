import { useId } from "react";
import type { Wig } from "../types";
import { rgba, shade } from "../lib/format";

type Variant = Wig["artVariant"];

export function WigIllustration({
  variant = "long-wavy",
  color = "#B77A4B",
  className,
  plain = false,
}: {
  variant?: Variant;
  color?: string;
  className?: string;
  plain?: boolean;
}) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const hair = `hair-${id}`;
  const hairLight = `hairL-${id}`;
  const bust = `bust-${id}`;
  const glow = `glow-${id}`;

  const light = shade(color, 0.24);
  const shine = rgba(shade(color, 0.55), 0.55);
  const clip = "#C9A46A";
  const skinLine = "#D9C2B4";

  return (
    <svg
      viewBox="0 0 240 240"
      className={className}
      role="img"
      aria-label="איור פאה"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={hair} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(color, 0.2)} />
          <stop offset="0.45" stopColor={color} />
          <stop offset="1" stopColor={shade(color, -0.28)} />
        </linearGradient>
        <linearGradient id={hairLight} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.7" stopColor={color} />
          <stop offset="1" stopColor={shade(color, -0.12)} />
        </linearGradient>
        <linearGradient id={bust} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FDF7F1" />
          <stop offset="1" stopColor="#EAD9CC" />
        </linearGradient>
        <radialGradient id={glow} cx="0.5" cy="0.42" r="0.6">
          <stop offset="0" stopColor={rgba(color, 0.22)} />
          <stop offset="1" stopColor={rgba(color, 0)} />
        </radialGradient>
      </defs>

      {!plain && (
        <>
          <circle cx="120" cy="112" r="108" fill={`url(#${glow})`} />
          <circle cx="120" cy="112" r="88" fill="none" stroke={rgba(color, 0.24)} strokeWidth="1" strokeDasharray="3 7" />
          <path d="M36 52 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill={rgba(color, 0.5)} />
          <circle cx="204" cy="64" r="3.5" fill={rgba(color, 0.42)} />
          <circle cx="196" cy="182" r="2.2" fill={rgba(color, 0.35)} />
        </>
      )}

      <ellipse cx="120" cy="219" rx="58" ry="9" fill="rgba(36,26,29,0.08)" />

      {/* כתפיים ובסיס בובה */}
      <path
        d="M103 163 L137 163 L137 184 C148 189 164 197 170 214 L70 214 C76 197 92 189 103 184 Z"
        fill={`url(#${bust})`}
        stroke={skinLine}
        strokeWidth="1.2"
      />
      <path d="M110 190 C115 197 125 197 130 190" fill="none" stroke={skinLine} strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
      <path d="M70 214 L170 214" stroke={skinLine} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M103 163 Q120 173 137 163" fill="none" stroke="rgba(36,26,29,0.1)" strokeWidth="5" />

      {/* שיער אחורי */}
      {variant === "long-wavy" && (
        <path
          d="M76 114 C70 82 80 54 100 44 C110 39 130 39 140 44 C160 54 170 82 164 114 C168 140 172 166 162 190 C156 203 145 204 140 192 C136 183 138 171 134 160 C130 152 126 152 120 152 C114 152 110 152 106 160 C102 171 104 183 100 192 C95 204 84 203 78 190 C68 166 72 140 76 114 Z"
          fill={`url(#${hair})`}
        />
      )}
      {variant === "long-straight" && (
        <path
          d="M76 112 C70 80 82 54 102 44 C112 38 128 38 138 44 C158 54 170 80 164 112 L173 201 C156 211 92 213 67 201 Z"
          fill={`url(#${hair})`}
        />
      )}
      {variant === "bob" && (
        <path
          d="M76 110 C70 80 84 52 106 44 C114 40 126 40 134 44 C156 52 170 80 164 110 L169 148 C170 168 154 178 138 172 L136 142 L104 142 L102 172 C86 178 70 168 71 148 Z"
          fill={`url(#${hair})`}
        />
      )}
      {variant === "curly" && (
        <g fill={`url(#${hair})`}>
          <circle cx="120" cy="66" r="38" />
          <circle cx="88" cy="84" r="31" />
          <circle cx="152" cy="84" r="31" />
          <circle cx="76" cy="118" r="25" />
          <circle cx="164" cy="118" r="25" />
          <circle cx="84" cy="150" r="23" />
          <circle cx="156" cy="150" r="23" />
          <circle cx="102" cy="168" r="18" />
          <circle cx="138" cy="168" r="18" />
        </g>
      )}
      {variant === "updo" && (
        <>
          <circle cx="120" cy="48" r="24" fill={`url(#${hair})`} />
          <path
            d="M82 112 C76 82 88 58 108 50 C114 47 126 47 132 50 C152 58 164 82 158 112 L160 132 C150 144 138 146 120 146 C102 146 90 144 80 132 Z"
            fill={`url(#${hair})`}
          />
        </>
      )}
      {variant === "topper" && (
        <path
          d="M84 110 C78 80 94 58 120 58 C146 58 162 80 156 110 C152 120 144 122 140 112 C136 102 128 96 120 96 C112 96 104 102 100 112 C96 122 88 120 84 110 Z"
          fill={`url(#${hair})`}
        />
      )}

      {/* ראש בובה */}
      <ellipse cx="120" cy="111" rx="33" ry="41" fill={`url(#${bust})`} stroke={skinLine} strokeWidth="1.2" />
      <path d="M101 135 C108 146 132 146 139 135" fill="none" stroke={skinLine} strokeWidth="1" opacity="0.65" />
      <path d="M96 110 C96 92 104 78 120 76" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="88" cy="128" r="3.2" fill="#FFF9F3" stroke="#D8C2B2" strokeWidth="1" />
      <circle cx="152" cy="128" r="3.2" fill="#FFF9F3" stroke="#D8C2B2" strokeWidth="1" />

      {/* שיער קדמי */}
      {variant === "long-wavy" && (
        <g>
          <path
            d="M100 50 C84 62 78 88 82 116 C84 134 80 150 88 170 C94 152 92 136 95 122 C98 102 98 80 110 64 Z"
            fill={`url(#${hairLight})`}
          />
          <path
            d="M140 50 C156 62 162 88 158 116 C156 134 160 150 152 170 C146 152 148 136 145 122 C142 102 142 80 130 64 Z"
            fill={`url(#${hairLight})`}
          />
          <path d="M94 86 C86 106 92 124 86 148" fill="none" stroke={shine} strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
          <path d="M105 72 C98 92 102 112 98 128" fill="none" stroke={shine} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          <path d="M146 86 C154 106 148 124 154 148" fill="none" stroke={shade(color, -0.35)} strokeWidth="2.2" strokeLinecap="round" opacity="0.3" />
          <path d="M128 70 C138 84 140 102 138 122" fill="none" stroke={shine} strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
        </g>
      )}
      {variant === "long-straight" && (
        <g>
          <path
            d="M96 52 C112 44 134 48 147 60 C159 72 162 94 158 122 C156 144 158 168 159 192 C151 176 150 152 149 130 C148 104 143 84 128 72 C116 63 104 62 96 62 Z"
            fill={`url(#${hairLight})`}
          />
          <path
            d="M98 56 C84 68 80 94 84 122 C86 140 86 156 84 172 C92 156 93 138 94 122 C95 100 97 82 104 68 Z"
            fill={`url(#${hairLight})`}
          />
          <path d="M102 70 C118 66 134 74 142 90" fill="none" stroke={shine} strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
          <path d="M90 98 C88 118 91 136 88 156" fill="none" stroke={shine} strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
          <path d="M154 100 C155 126 153 152 156 178" fill="none" stroke={shade(color, -0.4)} strokeWidth="2" strokeLinecap="round" opacity="0.28" />
        </g>
      )}
      {variant === "bob" && (
        <g>
          <path
            d="M98 52 C84 64 80 92 84 120 C86 134 88 142 94 152 C106 142 102 124 102 106 C102 86 106 70 110 60 Z"
            fill={`url(#${hairLight})`}
          />
          <path
            d="M142 52 C156 64 160 92 156 120 C154 134 152 142 146 152 C134 142 138 124 138 106 C138 86 134 70 130 60 Z"
            fill={`url(#${hairLight})`}
          />
          <path d="M92 86 C88 104 92 122 90 138" fill="none" stroke={shine} strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
          <path d="M148 88 C152 106 148 124 150 138" fill="none" stroke={shine} strokeWidth="2" strokeLinecap="round" opacity="0.42" />
          <path d="M106 64 C122 58 138 62 146 72" fill="none" stroke={shine} strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
        </g>
      )}
      {variant === "curly" && (
        <g>
          <g fill={`url(#${hairLight})`}>
            <circle cx="94" cy="70" r="17" />
            <circle cx="111" cy="57" r="15" />
            <circle cx="130" cy="55" r="15" />
            <circle cx="147" cy="68" r="16" />
            <circle cx="160" cy="86" r="14" />
            <circle cx="82" cy="90" r="14" />
          </g>
          <g fill="none" stroke={shine} strokeWidth="2" strokeLinecap="round" opacity="0.55">
            <path d="M88 66 C94 62 100 66 102 72" />
            <path d="M112 54 C118 49 124 52 127 58" />
            <path d="M140 58 C146 56 150 62 151 68" />
            <path d="M80 94 C76 100 80 106 86 106" />
            <path d="M152 84 C158 88 160 96 156 102" />
          </g>
          <g fill={shade(color, -0.25)} opacity="0.5">
            <circle cx="76" cy="118" r="4" />
            <circle cx="164" cy="122" r="4" />
            <circle cx="90" cy="148" r="4.5" />
            <circle cx="152" cy="150" r="4.5" />
            <circle cx="104" cy="166" r="3.5" />
            <circle cx="137" cy="166" r="3.5" />
          </g>
        </g>
      )}
      {variant === "updo" && (
        <g>
          <path
            d="M98 56 C86 74 84 104 90 128 C94 140 100 146 104 150 C100 132 99 114 102 98 C105 82 111 70 118 60 Z"
            fill={`url(#${hairLight})`}
          />
          <path
            d="M142 56 C154 74 156 104 150 128 C146 140 140 146 136 150 C140 132 141 114 138 98 C135 82 129 70 122 60 Z"
            fill={`url(#${hairLight})`}
          />
          <path d="M108 48 C100 54 94 62 90 72" fill="none" stroke={shine} strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
          <path d="M132 48 C140 54 146 62 150 72" fill="none" stroke={shine} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          <path d="M103 44 C114 36 128 38 138 46" fill="none" stroke={shine} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          <circle cx="120" cy="48" r="13" fill="none" stroke={rgba(shade(color, 0.35), 0.55)} strokeWidth="2" />
          <circle cx="120" cy="48" r="6" fill="none" stroke={rgba(shade(color, 0.35), 0.4)} strokeWidth="1.6" />
        </g>
      )}
      {variant === "topper" && (
        <g>
          <path d="M92 96 C96 76 108 64 120 64 C132 64 144 76 148 96" fill="none" stroke={shine} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          <path d="M104 86 C112 78 128 78 136 86" fill="none" stroke={shine} strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
          <rect x="79" y="106" width="13" height="5" rx="2.5" transform="rotate(-16 85 108)" fill={clip} />
          <rect x="148" y="102" width="13" height="5" rx="2.5" transform="rotate(16 155 104)" fill={clip} />
          <circle cx="86" cy="109" r="1.5" fill={shade(clip, -0.35)} />
          <circle cx="155" cy="105" r="1.5" fill={shade(clip, -0.35)} />
          <path d="M92 116 C100 124 140 124 148 116" fill="none" stroke={rgba(skinLine, 0.7)} strokeWidth="1" strokeDasharray="2 3" />
        </g>
      )}

      {/* זוהר עדין */}
      <path d="M104 70 C118 62 134 68 142 82" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
