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
 * Multi-layered Aurora Glass Squircle Emblem for AlphaChurch Ultra Suite.
 * Modeled after the obsidian-and-emerald craftsmanship of AlphaEnergy, featuring
 * a sculpted obsidian "A" sanctuary archway with a radiant liquid-gold cross core
 * and tapered kinetic orbital ribbon arc.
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
  const monoGradId = `acMono_${uid}`;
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
        aria-label="AlphaChurch Intelligent Sanctuary Emblem"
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
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
            <stop offset="38%" stopColor={isSunday ? '#BFDBFE' : '#A7F3D0'} stopOpacity="0.16" />
            <stop offset="100%" stopColor="#020B1C" stopOpacity="0.32" />
          </radialGradient>

          <linearGradient id={rimGradId} x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
            <stop offset="42%" stopColor={isSunday ? '#BFDBFE' : '#A7F3D0'} stopOpacity="0.3" />
            <stop offset="100%" stopColor="#020B1C" stopOpacity="0.62" />
          </linearGradient>

          <linearGradient id={monoGradId} x1="34" y1="18" x2="96" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F2D59" />
            <stop offset="48%" stopColor="#071936" />
            <stop offset="100%" stopColor="#020B1C" />
          </linearGradient>

          <linearGradient id={goldGradId} x1="54" y1="36" x2="74" y2="72" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="36%" stopColor="#FDE047" />
            <stop offset="72%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>

          <linearGradient id={ribbonGradId} x1="18" y1="90" x2="110" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="32%" stopColor="#FEF08A" />
            <stop offset="70%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>

          <radialGradient id={coreGlowId} cx="64" cy="54" r="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.55" />
            <stop offset="65%" stopColor={isSunday ? '#93C5FD' : '#6EE7B7'} stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </radialGradient>

          <clipPath id={clipId}>
            <rect x="2" y="2" width="124" height="124" rx="31" />
          </clipPath>

          <mask id={maskId}>
            <rect x="0" y="0" width="128" height="128" fill="white" />
            {/* Negative-space Cross Chamber */}
            <rect x="60.5" y="34" width="7" height="36" rx="3.5" fill="black" />
            <rect x="49.5" y="45" width="29" height="7" rx="3.5" fill="black" />
            {/* Orbital Ribbon Knockout */}
            <path
              d="M 15.0 84.0 C 42.0 90.2, 82.0 80.5, 112.0 50.5 C 85.5 86.8, 44.5 100.5, 15.0 84.0 Z"
              stroke="black"
              strokeWidth="4.2"
              strokeLinejoin="round"
              fill="black"
            />
          </mask>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <rect x="2" y="2" width="124" height="124" rx="31" fill={`url(#${bgGradId})`} />
          <rect x="2" y="2" width="124" height="124" rx="31" fill={`url(#${spotGradId})`} />

          {/* Diagonal Glass Sheen */}
          <path d="M -12 82 L 90 -14 L 142 18 L 18 136 Z" fill="#FFFFFF" fillOpacity="0.065" />
          <circle cx="64" cy="54" r="26" fill={`url(#${coreGlowId})`} />

          {/* Sculpted Obsidian-Navy "A" Monogram */}
          <path
            mask={`url(#${maskId})`}
            d="
              M 54.4 22.6
              C 57.8 16.0, 70.2 16.0, 73.6 22.6
              L 101.6 92.5
              C 103.8 97.8, 100.3 103.0, 94.5 103.0
              L 81.0 103.0
              C 77.2 103.0, 74.5 100.7, 73.1 97.1
              L 68.5 84.5
              L 59.5 84.5
              L 54.9 97.1
              C 53.5 100.7, 50.8 103.0, 47.0 103.0
              L 33.5 103.0
              C 27.7 103.0, 24.2 97.8, 26.4 92.5
              Z
            "
            fill={`url(#${monoGradId})`}
          />

          {/* Radiant Liquid-Gold Sanctuary Cross */}
          <rect x="61.6" y="36.5" width="4.8" height="31" rx="2.4" fill={`url(#${goldGradId})`} />
          <rect x="52" y="46.2" width="24" height="4.8" rx="2.4" fill={`url(#${goldGradId})`} />

          {/* Tapered Kinetic Orbital Arc */}
          <path
            d="
              M 16.5 84.5
              C 42.5 90.3, 81.5 80.8, 110.5 51.5
              C 84.5 85.2, 44.5 98.5, 16.5 84.5
              Z
            "
            fill={`url(#${ribbonGradId})`}
          />
        </g>

        {/* Glass Squircle Outer Rim Bevel */}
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
      <rect x="22.8" y="17.2" width="2.4" height="12.6" rx="1.2" fill="#FDE047" />
      <rect x="19" y="20.6" width="10" height="2.4" rx="1.2" fill="#6EE7B7" />
    </svg>
  );
}
