import React from 'react';
import { cn } from '@/utils/cn';

/**
 * Restrained pastel atom watermark rendered behind hero headings.
 */
export function HeroAtomWatermark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
      className={cn('pointer-events-none select-none', className)}
    >
      <ellipse
        cx="90"
        cy="90"
        rx="68"
        ry="26"
        transform="rotate(28 90 90)"
        stroke="#A7C4DF"
        strokeWidth="2.5"
        strokeOpacity="0.45"
      />
      <ellipse
        cx="90"
        cy="90"
        rx="68"
        ry="26"
        transform="rotate(-28 90 90)"
        stroke="#B8B3DC"
        strokeWidth="2.5"
        strokeOpacity="0.45"
      />
      <ellipse
        cx="90"
        cy="90"
        rx="68"
        ry="26"
        transform="rotate(90 90 90)"
        stroke="#9FCDB9"
        strokeWidth="2.5"
        strokeOpacity="0.45"
      />
      <circle cx="90" cy="90" r="10" fill="#A7C4DF" fillOpacity="0.45" />
      <circle cx="38" cy="54" r="5" fill="#77B99D" fillOpacity="0.5" />
      <circle cx="144" cy="122" r="4.5" fill="#B8B3DC" fillOpacity="0.55" />
      <circle cx="90" cy="24" r="4" fill="#F2B88B" fillOpacity="0.55" />
    </svg>
  );
}

/**
 * Soft botanical & chemistry Erlenmeyer illustration for sidebar footer spaces.
 */
export function SidebarScienceIllustration({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none relative overflow-hidden rounded-xl bg-gradient-to-b from-transparent via-[#F3F8F5] to-[#EAF5F0]/90 px-3 pt-4 pb-2',
        className
      )}
    >
      <svg viewBox="0 0 210 116" fill="none" className="mx-auto h-auto w-full max-w-[188px]">
        {/* Faint hexagon molecule background */}
        <polygon
          points="154,18 168,26 168,42 154,50 140,42 140,26"
          stroke="#CBD8E4"
          strokeWidth="1.6"
          strokeOpacity="0.7"
        />
        <line x1="168" y1="26" x2="181" y2="18" stroke="#CBD8E4" strokeWidth="1.6" strokeOpacity="0.7" />
        <circle cx="183" cy="17" r="3" fill="#CBD8E4" fillOpacity="0.7" />
        <line x1="154" y1="50" x2="154" y2="63" stroke="#CBD8E4" strokeWidth="1.6" strokeOpacity="0.7" />

        {/* Soft sage botanical leaves */}
        <path
          d="M118 96 C122 76, 136 62, 152 58 C150 76, 137 92, 118 96 Z"
          fill="#9ED2BA"
          fillOpacity="0.55"
        />
        <path
          d="M126 98 C134 86, 148 80, 162 82 C154 94, 140 100, 126 98 Z"
          fill="#7BC0A1"
          fillOpacity="0.5"
        />
        <path
          d="M54 96 C44 82, 34 74, 24 72 C28 84, 38 94, 54 96 Z"
          fill="#CFE0F0"
          fillOpacity="0.7"
        />

        {/* Erlenmeyer flask */}
        <path
          d="M72 22 H96 V40 L121 86 C124 92 120 100 112 100 H56 C48 100 44 92 47 86 L72 40 V22 Z"
          fill="#FFFFFF"
          fillOpacity="0.9"
          stroke="#BFD3E4"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="68" y="16" width="32" height="6" rx="3" fill="#DCE8F2" stroke="#BFD3E4" strokeWidth="1.6" />

        {/* Pastel sage reaction liquid inside flask */}
        <path
          d="M59 68 Q75 63 86 68 T110 68 L118 85 C120 90 117 96 111 96 H57 C51 96 48 90 50 85 Z"
          fill="#9ED9BC"
          fillOpacity="0.75"
        />
        <path
          d="M54 78 Q72 73 86 78 T114 78 L118 85 C120 90 117 96 111 96 H57 C51 96 48 90 50 85 Z"
          fill="#62B790"
          fillOpacity="0.45"
        />

        {/* Bubbles */}
        <circle cx="76" cy="83" r="4" fill="#FFFFFF" fillOpacity="0.65" />
        <circle cx="92" cy="76" r="2.8" fill="#FFFFFF" fillOpacity="0.7" />
        <circle cx="83" cy="52" r="2.8" fill="#9ED9BC" fillOpacity="0.8" />
        <circle cx="89" cy="40" r="2" fill="#B8B3DC" fillOpacity="0.8" />
      </svg>
    </div>
  );
}
