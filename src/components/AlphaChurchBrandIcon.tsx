'use client';

import React, { useId } from 'react';
import type { ChurchTradition } from '@/lib/tradition';

interface AlphaChurchBrandIconProps {
  size?: number;
  className?: string;
  showGlow?: boolean;
  tradition?: ChurchTradition;
}

/**
 * Super-Premium Bespoke AlphaChurch Sanctuary Emblem
 * Layered Aurora anodized glass squircle housing a sculpted Obsidian-Navy
 * Gothic Sanctuary Archway, radiant sunburst light, brushed liquid-gold
 * Christian Cross with bevel speculars, and a kinetic white-gold Grace arc.
 */
export function AlphaChurchBrandIcon({
  size = 60,
  className = '',
  showGlow = true,
  tradition = 'sabbath',
}: AlphaChurchBrandIconProps) {
  const uid = useId().replace(/:/g, '');
  const isSunday = tradition === 'sunday';

  const bgGradId = `acBg_${uid}`;
  const spotGradId = `acSpot_${uid}`;
  const rimGradId = `acRim_${uid}`;
  const archGradId = `acArch_${uid}`;
  const goldGradId = `acGold_${uid}`;
  const ribbonGradId = `acRib_${uid}`;
  const coreGlowId = `acCore_${uid}`;
  const clipId = `acClip_${uid}`;
  const maskId = `acMask_${uid}`;

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {showGlow && (
        <span
          aria-hidden="true"
          className="absolute -inset-1.5 rounded-[28%] opacity-80 blur-md pointer-events-none transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: isSunday
              ? 'radial-gradient(circle at 30% 25%, rgba(96,165,250,0.75), rgba(37,99,235,0.35) 55%, rgba(251,191,36,0.28) 85%, transparent 100%)'
              : 'radial-gradient(circle at 30% 25%, rgba(52,211,153,0.75), rgba(16,185,129,0.35) 55%, rgba(251,191,36,0.28) 85%, transparent 100%)',
          }}
        />
      )}

      <svg
        viewBox="0 0 128 128"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-full drop-shadow-[0_12px_26px_rgba(4,21,39,0.52)]"
        role="img"
        aria-label="AlphaChurch Sanctuary Emblem"
      >
        <defs>
          <linearGradient id={bgGradId} x1="14" y1="6" x2="114" y2="122" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isSunday ? '#93C5FD' : '#6EE7B7'} />
            <stop offset="22%" stopColor={isSunday ? '#60A5FA' : '#34D399'} />
            <stop offset="58%" stopColor={isSunday ? '#2563EB' : '#10B981'} />
            <stop offset="88%" stopColor={isSunday ? '#1D4ED8' : '#047857'} />
            <stop offset="100%" stopColor={isSunday ? '#1E3A8A' : '#064E3B'} />
          </linearGradient>

          <radialGradient
            id={spotGradId}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(36 22) rotate(50) scale(96)"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="38%" stopColor={isSunday ? '#BFDBFE' : '#A7F3D0'} stopOpacity="0.16" />
            <stop offset="100%" stopColor="#020B1C" stopOpacity="0.34" />
          </radialGradient>

          <linearGradient id={rimGradId} x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="42%" stopColor={isSunday ? '#BFDBFE' : '#A7F3D0'} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#020B1C" stopOpacity="0.65" />
          </linearGradient>

          <linearGradient id={archGradId} x1="32" y1="14" x2="98" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#123468" />
            <stop offset="46%" stopColor="#071936" />
            <stop offset="100%" stopColor="#020A18" />
          </linearGradient>

          <linearGradient id={goldGradId} x1="48" y1="28" x2="80" y2="82" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEFCE8" />
            <stop offset="32%" stopColor="#FDE047" />
            <stop offset="70%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>

          <linearGradient id={ribbonGradId} x1="16" y1="94" x2="112" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="32%" stopColor="#FEF08A" />
            <stop offset="72%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>

          <radialGradient id={coreGlowId} cx="64" cy="48" r="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.65" />
            <stop offset="58%" stopColor={isSunday ? '#93C5FD' : '#6EE7B7'} stopOpacity="0.24" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </radialGradient>

          <clipPath id={clipId}>
            <rect x="2" y="2" width="124" height="124" rx="31" />
          </clipPath>

          {/* Gothic Cathedral Sanctuary Arch Mask cutting out orbital ribbon sweep */}
          <mask id={maskId}>
            <rect x="0" y="0" width="128" height="128" fill="white" />
            <path
              d="M 14.0 86.5 C 42.0 93.0, 82.0 83.0, 114.0 52.5 C 86.5 89.5, 44.5 103.5, 14.0 86.5 Z"
              stroke="black"
              strokeWidth="4.4"
              strokeLinejoin="round"
              fill="black"
            />
          </mask>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {/* Base Anodized Glass Squircle */}
          <rect x="2" y="2" width="124" height="124" rx="31" fill={`url(#${bgGradId})`} />
          <rect x="2" y="2" width="124" height="124" rx="31" fill={`url(#${spotGradId})`} />

          {/* Diagonal Architectural Glass Reflection */}
          <path d="M -12 82 L 90 -14 L 142 18 L 18 136 Z" fill="#FFFFFF" fillOpacity="0.075" />

          {/* Sculpted Obsidian-Navy Pointed Gothic Sanctuary Arch & Twin Side Buttresses */}
          <g mask={`url(#${maskId})`}>
            <path
              d="
                M 64.0 15.5
                C 79.5 27.5, 96.0 46.5, 96.0 74.0
                L 96.0 99.0
                C 96.0 102.5, 93.2 105.0, 89.8 105.0
                L 38.2 105.0
                C 34.8 105.0, 32.0 102.5, 32.0 99.0
                L 32.0 74.0
                C 32.0 46.5, 48.5 27.5, 64.0 15.5
                Z
              "
              fill={`url(#${archGradId})`}
            />
            {/* Inner Carved Sanctuary Arch Rim */}
            <path
              d="
                M 64.0 21.5
                C 76.5 31.8, 90.0 48.2, 90.0 73.5
                L 90.0 97.5
                L 38.0 97.5
                L 38.0 73.5
                C 38.0 48.2, 51.5 31.8, 64.0 21.5
                Z
              "
              stroke={isSunday ? '#60A5FA' : '#34D399'}
              strokeOpacity="0.28"
              strokeWidth="1.6"
              fill="#040E20"
              fillOpacity="0.55"
            />
          </g>

          {/* Radiant Warm Sanctuary Halo Behind Cross */}
          <circle cx="64" cy="49" r="27" fill={`url(#${coreGlowId})`} />

          {/* Brushed Liquid-Gold Sanctuary Cross with Chamfered Center */}
          <path
            d="
              M 60.4 30.0
              C 60.4 28.0, 67.6 28.0, 67.6 30.0
              L 67.6 43.2
              L 80.5 43.2
              C 82.5 43.2, 82.5 50.4, 80.5 50.4
              L 67.6 50.4
              L 67.6 77.5
              C 67.6 79.8, 60.4 79.8, 60.4 77.5
              L 60.4 50.4
              L 47.5 50.4
              C 45.5 50.4, 45.5 43.2, 47.5 43.2
              L 60.4 43.2
              Z
            "
            fill={`url(#${goldGradId})`}
          />
          {/* Crisp Specular Cross Highlights */}
          <path
            d="M 62.6 31.5 L 62.6 44.5 M 49.0 45.4 L 61.5 45.4"
            stroke="#FFFBEB"
            strokeOpacity="0.9"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* Three Ascending Sanctuary Altar Steps inside Lower Arch */}
          <rect x="49" y="88" width="30" height="3.2" rx="1.6" fill="#FDE047" fillOpacity="0.72" />
          <rect x="44" y="93.5" width="40" height="3.4" rx="1.7" fill="#34D399" fillOpacity="0.55" />

          {/* Tapered Kinetic White-Gold Grace Ribbon Arc */}
          <path
            d="
              M 16.0 87.0
              C 42.5 92.8, 82.0 83.2, 112.0 53.5
              C 85.5 87.5, 44.5 101.2, 16.0 87.0
              Z
            "
            fill={`url(#${ribbonGradId})`}
          />
        </g>

        {/* Outer Glass Squircle Rim Bevel */}
        <rect
          x="3.3"
          y="3.3"
          width="121.4"
          height="121.4"
          rx="29.7"
          stroke={`url(#${rimGradId})`}
          strokeWidth="2.6"
        />
      </svg>
    </span>
  );
}

/**
 * Companion Bespoke Sanctuary Security Shield Crest for the Sign-In Card Header
 */
export function AlphaChurchSecureMark({ size = 40 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-[0_6px_14px_rgba(7,20,38,0.24)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`acSecBg_${uid}`} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#132F5B" />
          <stop offset="100%" stopColor="#071426" />
        </linearGradient>
        <linearGradient id={`acSecCore_${uid}`} x1="16" y1="14" x2="32" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#acSecBg_${uid})`} />
      <rect x="2.6" y="2.6" width="42.8" height="42.8" rx="12.4" stroke="#34D399" strokeOpacity="0.32" strokeWidth="1.2" />
      <path
        d="M 24 11.5 L 34 15.6 V 23.2 C 34 29.8 29.7 34.8 24 36.8 C 18.3 34.8 14 29.8 14 23.2 V 15.6 L 24 11.5 Z"
        stroke={`url(#acSecCore_${uid})`}
        strokeWidth="2.1"
        fill="#10B981"
        fillOpacity="0.14"
        strokeLinejoin="round"
      />
      <rect x="22.8" y="16.8" width="2.4" height="13.5" rx="1.2" fill="#FDE047" />
      <rect x="18.6" y="20.4" width="10.8" height="2.4" rx="1.2" fill="#6EE7B7" />
    </svg>
  );
}
