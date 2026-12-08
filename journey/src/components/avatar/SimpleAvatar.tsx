"use client";

import { useId } from "react";
import { type MiiConfig, toSimpleConfig } from "./miiData";

interface SimpleAvatarProps {
  config: MiiConfig;
  size?: number;
  className?: string;
  title?: string;
}

/** Octagon crop, the one decorative shape in the KFUPM identity. */
const OCTAGON = "21,1 139,1 159,21 159,139 139,159 21,159 1,139 1,21";

const INK = "#1E2226";
const HAIRLINE = "#D5DBE2";
const WHITE = "#FFFFFF";
const GOLD = "#DAC961";

const ROBE: Record<MiiConfig["outfit"], string> = {
  "bisht-black": "#1D2022",
  "bisht-brown": "#6E4E37",
  "gown-black": "#1F2428",
  "gown-petrol": "#003E51",
};

const SHOULDERS =
  "M 22 160 L 27 134 C 30 121 47 115 63 113 L 97 113 C 113 115 130 121 133 134 L 138 160 Z";

/**
 * simple-avatar variant (issue 30). Flat fills, hairline edges, no shading.
 * One wardrobe per gender: thobe, bisht, white shmagh or ghutra with black agal;
 * or gown, college sash, black hijab and cap.
 */
export default function SimpleAvatar({
  config: raw,
  size = 96,
  className = "",
  title = "شخصية الخريج",
}: SimpleAvatarProps) {
  const uid = useId().replace(/:/g, "");
  const clipId = `simple-clip-${uid}`;
  const patternId = `simple-shemagh-${uid}`;
  const config = toSimpleConfig(raw);
  const female = config.gender === "f";
  const round = config.faceShape === "round";
  const faceRx = round ? 26 : 23;
  const faceRy = round ? 26 : 28;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      role="img"
      aria-label={title}
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <clipPath id={clipId}>
          <polygon points={OCTAGON} />
        </clipPath>
        <pattern id={patternId} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill={WHITE} />
          <path d="M 0 5 L 5 0 L 10 5 L 5 10 Z" stroke="#E4E8EC" strokeWidth="1" />
        </pattern>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect width="160" height="160" fill={config.bgTint} />
        {/* College pennant */}
        <polygon points="122,0 138,0 138,22 130,28 122,22" fill={config.sashColor} />

        {female ? (
          <>
            {/* Hijab, back */}
            <path
              d="M 46 66 C 46 26 114 26 114 66 L 122 126 C 108 134 52 134 38 126 Z"
              fill={INK}
            />
            {/* Gown */}
            <path d={SHOULDERS} fill={ROBE[config.outfit]} />
            {/* Hijab drape over the shoulders */}
            <path d="M 50 104 L 110 104 L 104 128 C 92 134 68 134 56 128 Z" fill={INK} />
            {/* College sash */}
            <polygon points="50,116 62,114 70,160 56,160" fill={config.sashColor} />
            <polygon points="110,116 98,114 90,160 104,160" fill={config.sashColor} />
            {/* Face */}
            <ellipse cx="80" cy="74" rx={faceRx - 1} ry={faceRy - 1} fill={config.skinTone} />
            {/* Hijab band across the forehead */}
            <path
              d="M 54 66 C 54 40 106 40 106 66 C 100 54 92 50 80 50 C 68 50 60 54 54 66 Z"
              fill={INK}
            />
          </>
        ) : (
          <>
            {/* Shmagh or ghutra, back drape */}
            <path
              d="M 50 60 C 50 28 110 28 110 60 L 120 130 L 100 124 L 98 94 L 62 94 L 60 124 L 40 130 Z"
              fill={config.headwear === "shemagh-white" ? `url(#${patternId})` : WHITE}
              stroke={HAIRLINE}
              strokeWidth="1.2"
            />
            {/* Bisht */}
            <path d={SHOULDERS} fill={ROBE[config.outfit]} />
            {/* Thobe */}
            <polygon points="66,113 94,113 90,160 70,160" fill={WHITE} />
            <line x1="80" y1="116" x2="80" y2="136" stroke={HAIRLINE} strokeWidth="1.2" />
            {/* Zari trim, kept thin */}
            <polygon points="63,113 66,113 70,160 67,160" fill={GOLD} />
            <polygon points="97,113 94,113 90,160 93,160" fill={GOLD} />
            {/* Neck */}
            <rect x="71" y="94" width="18" height="20" fill={config.skinTone} />
            {/* Face */}
            <ellipse cx="80" cy="72" rx={faceRx} ry={faceRy} fill={config.skinTone} />
            {/* Beard */}
            {config.beard === "trimmed" && (
              <path
                d={`M ${80 - faceRx + 1} 76 C ${80 - faceRx + 3} 94 70 ${72 + faceRy} 80 ${72 + faceRy} C 90 ${72 + faceRy} ${80 + faceRx - 3} 94 ${80 + faceRx - 1} 76 C ${80 + faceRx - 6} 86 92 90 80 90 C 68 90 ${80 - faceRx + 6} 86 ${80 - faceRx + 1} 76 Z`}
                fill={config.hairColor}
              />
            )}
            {config.beard === "full" && (
              <path
                d={`M ${80 - faceRx} 70 C ${80 - faceRx} 96 68 ${78 + faceRy} 80 ${78 + faceRy} C 92 ${78 + faceRy} ${80 + faceRx} 96 ${80 + faceRx} 70 C ${80 + faceRx - 6} 82 92 86 80 86 C 68 86 ${80 - faceRx + 6} 82 ${80 - faceRx} 70 Z`}
                fill={config.hairColor}
              />
            )}
            {config.beard !== "none" && (
              <path d="M 70 85 Q 80 81 90 85" stroke={config.hairColor} strokeWidth="3" strokeLinecap="round" />
            )}
            {/* Shmagh or ghutra, front frame */}
            <path
              d="M 52 66 C 52 34 108 34 108 66 C 102 52 92 48 80 48 C 68 48 58 52 52 66 Z"
              fill={config.headwear === "shemagh-white" ? `url(#${patternId})` : WHITE}
              stroke={HAIRLINE}
              strokeWidth="1.2"
            />
            {/* Black agal */}
            <path d="M 55 41 Q 80 34 105 41" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 56 35.5 Q 80 28.5 104 35.5" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          </>
        )}

        {/* Eyebrows */}
        <path d="M 64 63 L 74 62" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M 96 63 L 86 62" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />

        {/* Eyes */}
        {config.eyes === "happy" ? (
          <>
            <path d="M 65 73 Q 69 68 73 73" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M 87 73 Q 91 68 95 73" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="69" cy="72" r="3.2" fill={INK} />
            <circle cx="91" cy="72" r="3.2" fill={INK} />
          </>
        )}

        {/* Mouth */}
        <path
          d="M 74 89 Q 80 93 86 89"
          stroke={!female && config.beard !== "none" ? WHITE : "#8B4A3E"}
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Glasses */}
        {config.glasses === "round" && (
          <g stroke="#262B30" strokeWidth="1.8">
            <circle cx="69" cy="72" r="8" />
            <circle cx="91" cy="72" r="8" />
            <line x1="77" y1="72" x2="83" y2="72" />
          </g>
        )}
        {config.glasses === "rect" && (
          <g stroke="#262B30" strokeWidth="1.8">
            <rect x="60" y="66" width="18" height="12" rx="2" />
            <rect x="82" y="66" width="18" height="12" rx="2" />
            <line x1="78" y1="71" x2="82" y2="71" />
          </g>
        )}

        {/* Mortarboard, women only (men wear the shmagh) */}
        {female && config.cap && (
          <g>
            <path d="M 58 42 L 102 42 L 100 31 L 60 31 Z" fill="#14171A" />
            <polygon points="80,14 122,27 80,40 38,27" fill={INK} stroke="#3A4148" strokeWidth="1" />
            <circle cx="80" cy="27" r="2.4" fill={GOLD} />
            <path d="M 80 27 L 114 32 L 114 48" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
            <rect x="111.5" y="47" width="5" height="9" fill={GOLD} />
          </g>
        )}
      </g>

      {/* Hairline frame */}
      <polygon points={OCTAGON} stroke="#DDE1E6" strokeWidth="1.5" />
    </svg>
  );
}
