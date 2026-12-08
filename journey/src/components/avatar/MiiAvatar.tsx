"use client";

import { useId } from "react";
import { useFlag } from "@/lib/flags";
import SimpleAvatar from "./SimpleAvatar";
import {
  DEFAULT_MII_CONFIG,
  deterministicMiiForGraduate,
  type MiiConfig,
} from "./miiData";

export { DEFAULT_MII_CONFIG, deterministicMiiForGraduate, type MiiConfig };

interface MiiAvatarProps {
  config: MiiConfig;
  size?: number;
  className?: string;
  title?: string;
}

const FACE_PATHS: Record<MiiConfig["faceShape"], string> = {
  oval: "M 51 54 C 51 34, 109 34, 109 54 L 109 78 C 109 98, 94 109, 80 109 C 66 109, 51 98, 51 78 Z",
  round: "M 49 62 C 49 36, 111 36, 111 62 L 111 76 C 111 99, 95 109, 80 109 C 65 109, 49 99, 49 76 Z",
  square: "M 51 53 C 51 35, 109 35, 109 53 L 109 86 C 109 100, 97 107, 80 108 C 63 107, 51 100, 51 86 Z",
  heart: "M 50 56 C 50 35, 110 35, 110 56 L 106 82 C 102 99, 90 109, 80 109 C 70 109, 58 99, 54 82 Z",
};

/**
 * Reusable flat-vector SVG avatar inspired by Nintendo Wii's Mii Channel
 * and tailored for KFUPM Batch 57 graduation attire.
 */
export default function MiiAvatar({
  config,
  size = 96,
  className = "",
  title = "شخصية الخريج",
}: MiiAvatarProps) {
  const simple = useFlag("simple-avatar");
  const uid = useId().replace(/:/g, "");
  const clipId = `mii-clip-${uid}`;
  const shemaghPatternId = `mii-shemagh-${uid}`;

  const isGhutra = config.headwear === "ghutra-white" || config.headwear === "shemagh-white";
  const isShemagh = config.headwear === "shemagh-white";
  const isHijab = config.headwear === "hijab";
  const earsHidden = isGhutra || isHijab;
  const isBisht = config.outfit === "bisht-black" || config.outfit === "bisht-brown";

  if (simple) {
    return <SimpleAvatar config={config} size={size} className={className} title={title} />;
  }

  const robeColor =
    config.outfit === "bisht-black"
      ? "#1D2022"
      : config.outfit === "bisht-brown"
        ? "#6E4E37"
        : config.outfit === "gown-petrol"
          ? "#003E51"
          : "#1F2428";

  const robeShade =
    config.outfit === "bisht-brown"
      ? "#573C29"
      : config.outfit === "gown-petrol"
        ? "#002B38"
        : "#14171A";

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
          <rect x="2" y="2" width="156" height="156" rx="18" />
        </clipPath>
        <pattern id={shemaghPatternId} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#FAFBF9" />
          <path d="M 0 4 L 4 0 L 8 4 L 4 8 Z" fill="#E3E8EC" opacity="0.7" />
        </pattern>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Backdrop */}
        <rect x="2" y="2" width="156" height="156" fill={config.bgTint} />
        <polygon points="158,2 118,2 158,42" fill={config.sashColor} opacity="0.22" />
        <rect x="2" y="148" width="156" height="10" fill={config.sashColor} opacity="0.16" />

        {/* Back layer of headwear */}
        {config.headwear === "long" && (
          <path
            d="M 43 56 C 43 26, 117 26, 117 56 L 122 122 C 122 128, 112 130, 108 124 L 106 86 L 54 86 L 52 124 C 48 130, 38 128, 38 122 Z"
            fill={config.hairColor}
          />
        )}

        {isHijab && (
          <g>
            <path
              d="M 40 60 C 40 26, 120 26, 120 60 L 128 134 C 128 142, 32 142, 32 134 Z"
              fill="#191C20"
            />
            <path
              d="M 44 64 C 44 34, 116 34, 116 64 L 116 116 L 44 116 Z"
              fill="#23272D"
            />
          </g>
        )}

        {isGhutra && (
          <g>
            <path
              d="M 42 56 C 42 26, 118 26, 118 56 L 130 132 C 130 138, 116 142, 108 138 L 104 96 L 56 96 L 52 138 C 44 142, 30 138, 30 132 Z"
              fill={isShemagh ? `url(#${shemaghPatternId})` : "#FAFBF9"}
              stroke="#D5DBE2"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Graduation outfit: shoulders + torso */}
        <g>
          {/* Outer robe / bisht */}
          <path
            d="M 22 160 L 26 130 C 29 116, 46 110, 62 108 L 98 108 C 114 110, 131 116, 134 130 L 138 160 Z"
            fill={robeColor}
          />

          {isBisht ? (
            <>
              {/* White thobe inner panel */}
              <polygon points="65,108 95,108 92,160 68,160" fill="#FFFFFF" />
              <rect x="78.5" y="114" width="3" height="46" fill="#E5E9EE" />
              {/* Gold zaree trim on bisht edges & shoulders */}
              <polygon points="62,108 68,108 71,160 65,160" fill="#DAC961" />
              <polygon points="92,108 98,108 95,160 89,160" fill="#DAC961" />
              <path
                d="M 32 126 Q 48 114 63 111"
                stroke="#DAC961"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M 128 126 Q 112 114 97 111"
                stroke="#DAC961"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* College-colored graduation sash stole */}
              <polygon points="52,110 62,108 66,160 54,160" fill={config.sashColor} />
              <polygon points="98,108 108,110 106,160 94,160" fill={config.sashColor} />
            </>
          ) : (
            <>
              {/* Academic graduation gown */}
              <polygon points="64,108 96,108 80,144" fill="#FFFFFF" />
              <polygon points="73,108 87,108 80,126" fill={robeShade} opacity="0.25" />
              {/* College sash stole */}
              <polygon points="53,109 66,108 76,160 60,160" fill={config.sashColor} />
              <polygon points="94,108 107,109 100,160 84,160" fill={config.sashColor} />
              <polygon points="64,108 67,108 77,160 74,160" fill="#DAC961" />
              <polygon points="93,108 96,108 86,160 83,160" fill="#DAC961" />
            </>
          )}
        </g>

        {/* Neck */}
        <rect x="69" y="96" width="22" height="20" rx="8" fill={config.skinTone} />
        <path d="M 69 102 Q 80 111 91 102 L 91 108 Q 80 116 69 108 Z" fill="#000000" opacity="0.1" />

        {/* Ears (when uncovered) */}
        {!earsHidden && (
          <g>
            <ellipse cx="49" cy="75" rx="5.5" ry="8.5" fill={config.skinTone} />
            <ellipse cx="111" cy="75" rx="5.5" ry="8.5" fill={config.skinTone} />
            <path d="M 48 72 Q 46 75 49 78" stroke="#000000" strokeOpacity="0.16" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M 112 72 Q 114 75 111 78" stroke="#000000" strokeOpacity="0.16" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {/* Face shape */}
        <path d={FACE_PATHS[config.faceShape]} fill={config.skinTone} />

        {/* Hijab inner scarf wrap under chin */}
        {isHijab && (
          <path
            d="M 47 72 C 47 104, 62 117, 80 117 C 98 117, 113 104, 113 72 L 118 118 C 106 130, 54 130, 42 118 Z"
            fill="#191C20"
          />
        )}

        {/* Beard */}
        {config.beard === "stubble" && (
          <path
            d="M 53 79 C 53 98, 66 109, 80 109 C 94 109, 107 98, 107 79 C 104 89, 94 97, 80 97 C 66 97, 56 89, 53 79 Z"
            fill={config.hairColor}
            opacity="0.32"
          />
        )}
        {config.beard === "trimmed" && (
          <g>
            <path
              d="M 52 77 C 52 98, 65 110, 80 110 C 95 110, 108 98, 108 77 C 105 88, 95 96, 80 96 C 65 96, 55 88, 52 77 Z"
              fill={config.hairColor}
            />
            <path
              d="M 68 85 Q 80 82 92 85 L 90 89 Q 80 87 70 89 Z"
              fill={config.hairColor}
            />
          </g>
        )}
        {config.beard === "full" && (
          <g>
            <path
              d="M 51 74 C 50 99, 64 117, 80 118 C 96 117, 110 99, 109 74 C 105 86, 95 93, 80 93 C 65 93, 55 86, 51 74 Z"
              fill={config.hairColor}
            />
            <path
              d="M 66 84 Q 80 80 94 84 L 92 90 Q 80 87 68 90 Z"
              fill={config.hairColor}
            />
          </g>
        )}

        {/* Subtle Mii cheek blush */}
        <ellipse cx="60" cy="80" rx="5" ry="2.8" fill="#E07A6B" opacity="0.22" />
        <ellipse cx="100" cy="80" rx="5" ry="2.8" fill="#E07A6B" opacity="0.22" />

        {/* Eyebrows */}
        <path
          d={config.eyes === "focused" ? "M 58 61 Q 65 61 71 63" : "M 58 62 Q 64.5 58.5 71 61"}
          stroke="#231F1D"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d={config.eyes === "focused" ? "M 102 61 Q 95 61 89 63" : "M 102 62 Q 95.5 58.5 89 61"}
          stroke="#231F1D"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Eyes */}
        {config.eyes === "classic" && (
          <g>
            <ellipse cx="64.5" cy="70" rx="4.2" ry="5" fill="#1C1E21" />
            <circle cx="63" cy="68" r="1.5" fill="#FFFFFF" />
            <ellipse cx="95.5" cy="70" rx="4.2" ry="5" fill="#1C1E21" />
            <circle cx="94" cy="68" r="1.5" fill="#FFFFFF" />
          </g>
        )}
        {config.eyes === "happy" && (
          <g>
            <path d="M 59 71 Q 64.5 64 70 71" stroke="#1C1E21" strokeWidth="3" strokeLinecap="round" />
            <path d="M 90 71 Q 95.5 64 101 71" stroke="#1C1E21" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
        {config.eyes === "focused" && (
          <g>
            <rect x="59.5" y="67.5" width="10" height="5" rx="2.5" fill="#1C1E21" />
            <circle cx="63" cy="69" r="1.2" fill="#FFFFFF" />
            <rect x="90.5" y="67.5" width="10" height="5" rx="2.5" fill="#1C1E21" />
            <circle cx="94" cy="69" r="1.2" fill="#FFFFFF" />
          </g>
        )}
        {config.eyes === "wide" && (
          <g>
            <ellipse cx="64.5" cy="70" rx="5.5" ry="6" fill="#FFFFFF" stroke="#1C1E21" strokeWidth="1.6" />
            <circle cx="64.5" cy="70" r="3" fill="#1C1E21" />
            <circle cx="63.3" cy="68.5" r="1.1" fill="#FFFFFF" />
            <ellipse cx="95.5" cy="70" rx="5.5" ry="6" fill="#FFFFFF" stroke="#1C1E21" strokeWidth="1.6" />
            <circle cx="95.5" cy="70" r="3" fill="#1C1E21" />
            <circle cx="94.3" cy="68.5" r="1.1" fill="#FFFFFF" />
          </g>
        )}

        {/* Nose */}
        <path
          d="M 80 71 L 78 80 Q 80 82 82.5 80"
          stroke="#000000"
          strokeOpacity="0.24"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Mouth */}
        {config.beard === "trimmed" || config.beard === "full" ? (
          <path
            d="M 73 90 Q 80 95 87 90"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M 72 89 Q 80 96 88 89"
            stroke="#8B4A3E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}

        {/* Front headwear */}
        {config.headwear === "short" && (
          <path
            d="M 48 64 C 46 38, 64 29, 80 29 C 96 29, 114 38, 112 64 C 107 49, 95 45, 80 45 C 65 45, 53 49, 48 64 Z"
            fill={config.hairColor}
          />
        )}

        {config.headwear === "curly" && (
          <g fill={config.hairColor}>
            <circle cx="60" cy="43" r="12" />
            <circle cx="74" cy="38" r="13" />
            <circle cx="89" cy="39" r="13" />
            <circle cx="102" cy="45" r="11" />
            <circle cx="52" cy="54" r="9" />
            <circle cx="108" cy="54" r="9" />
          </g>
        )}

        {config.headwear === "parted" && (
          <path
            d="M 48 64 C 47 36, 65 28, 82 29 C 99 30, 113 40, 112 64 C 106 49, 95 44, 83 47 C 75 49, 64 41, 48 64 Z"
            fill={config.hairColor}
          />
        )}

        {config.headwear === "long" && (
          <path
            d="M 47 64 C 47 34, 65 28, 80 28 C 95 28, 113 34, 113 64 C 104 47, 94 42, 80 42 C 66 42, 56 47, 47 64 Z"
            fill={config.hairColor}
          />
        )}

        {isHijab && (
          <path
            d="M 45 64 C 47 34, 64 28, 80 28 C 96 28, 113 34, 115 64 C 106 46, 95 42, 80 42 C 65 42, 54 46, 45 64 Z"
            fill="#191C20"
          />
        )}

        {isGhutra && (
          <g>
            {/* Top drape */}
            <path
              d="M 43 62 C 44 33, 64 26, 80 26 C 96 26, 116 33, 117 62 C 106 45, 95 41, 80 41 C 65 41, 54 45, 43 62 Z"
              fill={isShemagh ? `url(#${shemaghPatternId})` : "#FAFBF9"}
              stroke="#D5DBE2"
              strokeWidth="1.5"
            />
            {/* Black Iqal */}
            <path
              d="M 47 41 Q 80 34 113 41"
              stroke="#1A1D21"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <path
              d="M 49 36.5 Q 80 29.5 111 36.5"
              stroke="#1A1D21"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M 54 39 Q 80 33 106 39"
              stroke="#343A40"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Glasses */}
        {config.glasses === "round" && (
          <g stroke="#262B30" strokeWidth="2.2">
            <circle cx="64.5" cy="70" r="9.5" fill="#FFFFFF" fillOpacity="0.16" />
            <circle cx="95.5" cy="70" r="9.5" fill="#FFFFFF" fillOpacity="0.16" />
            <line x1="74" y1="70" x2="86" y2="70" />
            <line x1="50" y1="68" x2="55" y2="70" />
            <line x1="105" y1="70" x2="110" y2="68" />
          </g>
        )}
        {config.glasses === "rect" && (
          <g stroke="#262B30" strokeWidth="2.2">
            <rect x="54" y="63" width="21" height="14" rx="3" fill="#FFFFFF" fillOpacity="0.16" />
            <rect x="85" y="63" width="21" height="14" rx="3" fill="#FFFFFF" fillOpacity="0.16" />
            <line x1="75" y1="69" x2="85" y2="69" />
            <line x1="50" y1="67" x2="54" y2="68" />
            <line x1="106" y1="68" x2="110" y2="67" />
          </g>
        )}
        {config.glasses === "aviator" && (
          <g stroke="#3F4A50" strokeWidth="2">
            <path
              d="M 54 65 L 75 65 L 74 75 C 73 79, 57 79, 55 74 Z"
              fill="#003E51"
              fillOpacity="0.18"
            />
            <path
              d="M 85 65 L 106 65 L 105 74 C 103 79, 87 79, 86 75 Z"
              fill="#003E51"
              fillOpacity="0.18"
            />
            <line x1="75" y1="66" x2="85" y2="66" />
          </g>
        )}

        {/* Graduation Mortarboard Cap */}
        {config.cap && (
          <g>
            {/* Cap skull band */}
            <path d="M 52 36 L 108 36 L 105 26 L 55 26 Z" fill="#181C20" />
            {/* Cap diamond top */}
            <polygon points="80,10 124,23 80,36 36,23" fill="#23282E" />
            <polygon points="80,12 119,23 80,34 41,23" fill="#2C323A" />
            {/* Gold button & tassel */}
            <circle cx="80" cy="23" r="2.6" fill="#DAC961" />
            <path d="M 80 23 L 114 29 L 114 46" stroke="#DAC961" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="111.5" y="45" width="5" height="9" rx="2" fill="#DAC961" />
          </g>
        )}
      </g>

      {/* Hairline frame */}
      <rect
        x="2"
        y="2"
        width="156"
        height="156"
        rx="18"
        stroke="#DDE1E6"
        strokeWidth="2"
      />
    </svg>
  );
}
