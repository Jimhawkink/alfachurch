'use client';

import React, { useId } from 'react';

/**
 * Illuminated center-stage Worship Sanctuary showcase backdrop:
 * Centers the glowing Christian cross sanctuary artwork strictly inside the open window
 * between the left hero copy and the floating right Sign-In card, layered with heavenly
 * amber stained-glass light beams, raised-hands worship silhouettes, and the signature
 * emerald & amber-gold curved foreground swoosh ribbon.
 */
export function SanctuaryWorshipBackdrop({
  ribbonText = 'Shepherd in Truth & Grow with AlphaChurch',
}: {
  ribbonText?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const emeraldId = `acEmb_${uid}`;
  const goldId = `acGold_${uid}`;
  const curveId = `acCurve_${uid}`;
  const rayGradId = `acRay_${uid}`;

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
      {/* Center Stage Illuminated Worship Window (strictly uncovered between left text & right card) */}
      <div className="hidden md:block absolute left-[28%] w-[46%] lg:left-[29%] lg:w-[40%] top-0 h-full overflow-hidden">
        <img
          src="/sanctuary-worship-stage.jpg"
          alt="Illuminated Sanctuary Worship Cross"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          className="w-full h-full object-cover object-[52%_36%] brightness-110 contrast-105"
        />

        {/* Luminous Heavenly Light Beams + Backlit Worshipping Congregation Silhouettes */}
        <svg
          viewBox="0 0 600 720"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={rayGradId} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#fbbf24" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Soft Golden Sanctuary Light Cone */}
          <polygon points="300,115 110,640 490,640" fill={`url(#${rayGradId})`} />

          {/* Warm Amber & Emerald Altar Stage Halo */}
          <ellipse cx="300" cy="605" rx="220" ry="48" fill="#f59e0b" fillOpacity="0.22" />
          <ellipse cx="300" cy="620" rx="180" ry="30" fill="#10b981" fillOpacity="0.18" />

          {/* Backlit Worship Congregation with Raised Hands in Praise */}
          <g fill="#050e1c" fillOpacity="0.88">
            {/* Far left worshippers */}
            <circle cx="96" cy="596" r="11" />
            <path d="M 78 655 C 78 618, 114 618, 114 655 Z" />
            <path d="M 85 620 Q 74 585 82 558" stroke="#050e1c" strokeWidth="5.5" strokeLinecap="round" fill="none" />

            <circle cx="142" cy="588" r="12" />
            <path d="M 122 658 C 122 612, 162 612, 162 658 Z" />
            <path d="M 131 614 Q 118 575 126 544" stroke="#050e1c" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M 153 614 Q 168 575 160 546" stroke="#050e1c" strokeWidth="6" strokeLinecap="round" fill="none" />

            {/* Center choir / worship leaders with raised hands beneath the Cross */}
            <circle cx="204" cy="580" r="13" />
            <path d="M 181 660 C 181 605, 227 605, 227 660 Z" />
            <path d="M 192 608 Q 178 564 188 532" stroke="#050e1c" strokeWidth="6.5" strokeLinecap="round" fill="none" />
            <path d="M 216 608 Q 230 568 223 538" stroke="#050e1c" strokeWidth="6.5" strokeLinecap="round" fill="none" />

            <circle cx="268" cy="574" r="14" />
            <path d="M 244 662 C 244 600, 292 600, 292 662 Z" />
            <path d="M 255 604 Q 241 554 252 522" stroke="#050e1c" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M 281 604 Q 296 558 287 526" stroke="#050e1c" strokeWidth="7" strokeLinecap="round" fill="none" />

            <circle cx="336" cy="576" r="14" />
            <path d="M 312 662 C 312 602, 360 602, 360 662 Z" />
            <path d="M 323 606 Q 310 562 318 530" stroke="#050e1c" strokeWidth="6.5" strokeLinecap="round" fill="none" />
            <path d="M 349 606 Q 364 560 356 525" stroke="#050e1c" strokeWidth="6.5" strokeLinecap="round" fill="none" />

            <circle cx="402" cy="585" r="12.5" />
            <path d="M 380 660 C 380 610, 424 610, 424 660 Z" />
            <path d="M 412 612 Q 427 572 418 542" stroke="#050e1c" strokeWidth="6" strokeLinecap="round" fill="none" />

            <circle cx="458" cy="593" r="11.5" />
            <path d="M 439 658 C 439 616, 477 616, 477 658 Z" />
            <path d="M 468 618 Q 480 582 472 554" stroke="#050e1c" strokeWidth="5.5" strokeLinecap="round" fill="none" />

            {/* Subtle warm ground base */}
            <rect x="0" y="646" width="600" height="80" fill="#071426" />
          </g>
        </svg>

        {/* Soft Perimeter Vignette ONLY around box edges (keeps the Cross & Worship bright!) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #071426 0%, rgba(7,20,38,0.45) 14%, rgba(7,20,38,0.03) 34%, rgba(7,20,38,0.03) 68%, rgba(7,20,38,0.58) 88%, #071426 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #071426 0%, transparent 14%, transparent 78%, #071426 100%)',
          }}
        />
      </div>

      {/* Signature Emerald & Amber Gold Curved Foreground Ribbon Swoosh */}
      <svg
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMid slice"
        className="hidden lg:block absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id={emeraldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="55%" stopColor="#059669" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
          <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <path id={curveId} d="M 485 608 Q 755 752 1065 608" />
        </defs>

        {/* Outer Amber Gold Ring Arc */}
        <path
          d="M 555 -30 C 375 215, 360 545, 585 730 C 785 885, 1110 790, 1230 560"
          fill="none"
          stroke={`url(#${goldId})`}
          strokeWidth="20"
          strokeLinecap="round"
          opacity="0.92"
        />
        {/* Inner Bold Emerald Ribbon Arc */}
        <path
          d="M 595 -40 C 390 225, 395 570, 645 710 C 865 835, 1165 710, 1240 430"
          fill="none"
          stroke={`url(#${emeraldId})`}
          strokeWidth="34"
          strokeLinecap="round"
          opacity="0.96"
        />
        {/* Highlight Specular Edge */}
        <path
          d="M 595 -40 C 390 225, 395 570, 645 710 C 865 835, 1165 710, 1240 430"
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <text
          fill="#ffffff"
          fontSize="17"
          fontWeight="800"
          letterSpacing="0.4"
          fontFamily="Outfit, Inter, Segoe UI, sans-serif"
        >
          <textPath href={`#${curveId}`} startOffset="12%">
            {ribbonText}
          </textPath>
        </text>
      </svg>
    </div>
  );
}
