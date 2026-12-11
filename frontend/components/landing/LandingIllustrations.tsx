import React from 'react';
import { cn } from '@/utils/cn';

/**
 * Hero pastel science illustration featuring a microscope, laboratory flasks,
 * textbooks, atom motif, and subtle molecular geometry.
 */
export function LandingHeroIllustration({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative overflow-hidden rounded-3xl border border-[#DCE8E1] bg-gradient-to-br from-[#F3F8F5] via-white to-[#EFEFFA] p-4 shadow-[0_14px_38px_-14px_rgba(22,42,35,0.12)] sm:p-6',
        className
      )}
    >
      <svg viewBox="0 0 540 360" fill="none" className="h-auto w-full">
        {/* Soft pastel backdrop shapes */}
        <path
          d="M28 310 C110 210, 210 170, 320 205 C420 235, 480 120, 540 70 L540 360 L0 360 Z"
          fill="#E5E3F6"
          fillOpacity="0.52"
        />
        <ellipse cx="435" cy="96" rx="92" ry="72" fill="#DCEFE5" fillOpacity="0.65" />
        <rect x="30" y="302" width="480" height="10" rx="5" fill="#DCE7E0" />

        {/* Subtle hex molecule & floating atom */}
        <g opacity="0.72">
          <polygon
            points="436,56 456,68 456,92 436,104 416,92 416,68"
            stroke="#9EB6C9"
            strokeWidth="2"
          />
          <line x1="456" y1="68" x2="474" y2="56" stroke="#9EB6C9" strokeWidth="2" />
          <line x1="416" y1="92" x2="398" y2="104" stroke="#9EB6C9" strokeWidth="2" />
          <circle cx="476" cy="55" r="4" fill="#9EB6C9" />
          <circle cx="396" cy="105" r="4" fill="#9EB6C9" />
        </g>

        <g transform="translate(86, 48)">
          <ellipse
            cx="48"
            cy="48"
            rx="42"
            ry="16"
            transform="rotate(28 48 48)"
            stroke="#8FB9DF"
            strokeWidth="2.2"
          />
          <ellipse
            cx="48"
            cy="48"
            rx="42"
            ry="16"
            transform="rotate(-28 48 48)"
            stroke="#A59FD8"
            strokeWidth="2.2"
          />
          <ellipse
            cx="48"
            cy="48"
            rx="42"
            ry="16"
            transform="rotate(90 48 48)"
            stroke="#7AC2A2"
            strokeWidth="2.2"
          />
          <circle cx="48" cy="48" r="7" fill="#5D9AC2" />
          <circle cx="15" cy="31" r="4" fill="#2E8B68" />
          <circle cx="80" cy="64" r="4" fill="#C4733B" />
        </g>

        {/* Left Erlenmeyer flask with sage green reaction liquid */}
        <g transform="translate(64, 152)">
          <path
            d="M38 14 H62 V46 L94 128 C98 139 90 150 78 150 H22 C10 150 2 139 6 128 L38 46 V14 Z"
            fill="#FFFFFF"
            fillOpacity="0.92"
            stroke="#B6CBD9"
            strokeWidth="2.5"
          />
          <rect x="34" y="6" width="32" height="10" rx="4" fill="#D5E4EE" stroke="#B6CBD9" strokeWidth="2" />
          <path
            d="M19 102 Q36 96 50 102 T81 102 L90 128 C93 136 87 145 77 145 H23 C13 145 7 136 10 128 Z"
            fill="#88CFAF"
            fillOpacity="0.82"
          />
          <path
            d="M15 117 Q35 112 50 117 T85 117 L90 128 C93 136 87 145 77 145 H23 C13 145 7 136 10 128 Z"
            fill="#47A87E"
            fillOpacity="0.55"
          />
          <circle cx="42" cy="126" r="5" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="58" cy="116" r="3.5" fill="#FFFFFF" fillOpacity="0.7" />
          <circle cx="50" cy="78" r="3" fill="#88CFAF" />
          <circle cx="46" cy="62" r="2.5" fill="#88CFAF" />
        </g>

        {/* Center-right Pastel Microscope */}
        <g transform="translate(186, 48)">
          {/* Base */}
          <rect x="26" y="236" width="136" height="20" rx="10" fill="#D9D4CE" stroke="#B9B3AC" strokeWidth="2" />
          <rect x="44" y="226" width="100" height="12" rx="6" fill="#E8E4DF" />
          {/* Curved Arm */}
          <path
            d="M114 96 C158 100, 174 156, 132 226 L104 226 C138 166, 130 124, 102 120 Z"
            fill="#EFEAE6"
            stroke="#C7C0B8"
            strokeWidth="2.2"
          />
          {/* Stage */}
          <rect x="40" y="168" width="84" height="12" rx="4" fill="#2E3B4E" />
          <rect x="64" y="164" width="34" height="4" rx="2" fill="#88CFAF" />
          {/* Mirror / Light source */}
          <circle cx="82" cy="204" r="14" fill="#DDF0E7" stroke="#6BB392" strokeWidth="3" />
          {/* Body Tube */}
          <g transform="rotate(-20 74 92)">
            <rect x="58" y="34" width="32" height="106" rx="10" fill="#F2EDE9" stroke="#C7C0B8" strokeWidth="2.2" />
            <rect x="63" y="18" width="22" height="18" rx="4" fill="#46566B" />
            <rect x="59" y="14" width="30" height="7" rx="3" fill="#2E8B68" />
            {/* Objective nosepiece */}
            <rect x="64" y="138" width="20" height="18" rx="4" fill="#46566B" />
          </g>
          {/* Focus knob */}
          <circle cx="132" cy="136" r="14" fill="#6BB392" stroke="#2E8B68" strokeWidth="2.5" />
          <circle cx="132" cy="136" r="6" fill="#EAF5F0" />
        </g>

        {/* Right round-bottom lavender flask */}
        <g transform="translate(362, 134)">
          <rect x="30" y="10" width="24" height="62" rx="5" fill="#FFFFFF" fillOpacity="0.92" stroke="#BDB7D9" strokeWidth="2.2" />
          <rect x="26" y="4" width="32" height="8" rx="4" fill="#DDD9F2" stroke="#BDB7D9" strokeWidth="1.8" />
          <circle cx="42" cy="116" r="46" fill="#FFFFFF" fillOpacity="0.9" stroke="#BDB7D9" strokeWidth="2.4" />
          <path
            d="M4 122 Q24 114 42 122 T80 122 A42 42 0 0 1 4 122 Z"
            fill="#B7AEE6"
            fillOpacity="0.72"
          />
          <circle cx="32" cy="134" r="4" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="52" cy="128" r="2.8" fill="#FFFFFF" fillOpacity="0.7" />
        </g>

        {/* Stacked Textbooks on right */}
        <g transform="translate(418, 224)">
          <rect x="0" y="54" width="92" height="22" rx="5" fill="#9ED2BA" stroke="#6BB392" strokeWidth="1.8" />
          <rect x="10" y="59" width="70" height="12" rx="2" fill="#EAF5F0" />
          <rect x="6" y="32" width="84" height="22" rx="5" fill="#B5D0E6" stroke="#7FA7C7" strokeWidth="1.8" />
          <rect x="16" y="37" width="62" height="12" rx="2" fill="#EDF4FA" />
          <rect x="12" y="10" width="76" height="22" rx="5" fill="#F2C8A5" stroke="#D39666" strokeWidth="1.8" />
          <rect x="22" y="15" width="54" height="12" rx="2" fill="#FDF2EA" />
        </g>

        {/* Botanical leaves */}
        <path d="M52 302 C36 276, 18 264, 6 262 C10 282, 26 298, 52 302 Z" fill="#9ED2BA" fillOpacity="0.65" />
        <path d="M492 302 C502 272, 518 256, 532 252 C530 274, 516 294, 492 302 Z" fill="#88CFAF" fillOpacity="0.6" />
      </svg>
    </div>
  );
}

/**
 * Newton's Cradle pastel SVG illustration for the Physics subject card.
 */
export function PhysicsLabThumb() {
  return (
    <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="h-24 w-28 shrink-0">
      <rect x="14" y="80" width="92" height="8" rx="4" fill="#C4DED0" />
      <path d="M26 80 V20 H94 V80" stroke="#536878" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {[42, 54, 66].map((x) => (
        <g key={x}>
          <line x1={x} y1="20" x2={x} y2="62" stroke="#8094A4" strokeWidth="1.5" />
          <circle cx={x} cy="66" r="6" fill="#8DA2B2" />
          <circle cx={x - 2} cy="64" r="1.8" fill="#FFFFFF" fillOpacity="0.7" />
        </g>
      ))}
      <line x1="78" y1="20" x2="96" y2="54" stroke="#8094A4" strokeWidth="1.5" />
      <circle cx="98" cy="58" r="6" fill="#2E8B68" />
      <circle cx="96" cy="56" r="1.8" fill="#FFFFFF" fillOpacity="0.7" />
    </svg>
  );
}

/**
 * Titration flask pastel SVG illustration for the Chemistry subject card.
 */
export function ChemistryLabThumb() {
  return (
    <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="h-24 w-28 shrink-0">
      <path
        d="M48 16 H72 V36 L94 76 C97 82 93 88 86 88 H34 C27 88 23 82 26 76 L48 36 V16 Z"
        fill="#FFFFFF"
        fillOpacity="0.9"
        stroke="#B4AED9"
        strokeWidth="2.2"
      />
      <rect x="44" y="10" width="32" height="7" rx="3.5" fill="#DCD8F2" stroke="#B4AED9" strokeWidth="1.6" />
      <path
        d="M36 58 Q48 54 60 58 T84 58 L91 75 C93 80 90 84 85 84 H35 C30 84 27 80 29 75 Z"
        fill="#B6ACE8"
        fillOpacity="0.78"
      />
      <circle cx="52" cy="72" r="3" fill="#FFFFFF" fillOpacity="0.7" />
      <circle cx="67" cy="68" r="2.2" fill="#FFFFFF" fillOpacity="0.75" />
      <circle cx="60" cy="46" r="2.5" fill="#C7BFF0" />
    </svg>
  );
}

/**
 * Petri dish & botanical leaf pastel SVG illustration for the Biology subject card.
 */
export function BiologyLabThumb() {
  return (
    <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="h-24 w-28 shrink-0">
      <ellipse cx="60" cy="70" rx="40" ry="13" fill="#D2E3F2" stroke="#9FC2DF" strokeWidth="2" />
      <ellipse cx="60" cy="64" rx="40" ry="13" fill="#EDF5FC" stroke="#9FC2DF" strokeWidth="2" />
      <path
        d="M42 62 C44 40, 62 24, 82 22 C80 44, 66 60, 42 62 Z"
        fill="#7CC3A2"
      />
      <path d="M44 60 C55 47, 66 36, 79 25" stroke="#2E8B68" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="38" cy="44" r="3.5" fill="#B5D4EC" />
      <circle cx="88" cy="46" r="2.5" fill="#9ED2BA" />
    </svg>
  );
}

/**
 * Soft circular pastel badge avatar illustrations for Students, Teachers, and School Admins.
 */
export function RoleAvatarIllustration({
  role,
}: {
  role: 'student' | 'teacher' | 'school_admin';
}) {
  if (role === 'student') {
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-14 w-14 shrink-0">
        <circle cx="32" cy="32" r="30" fill="#FFFFFF" stroke="#CAE2D5" strokeWidth="2" />
        <path d="M16 54 C18 43, 46 43, 48 54" fill="#5CA989" />
        <circle cx="32" cy="27" r="10" fill="#F4CEB3" />
        <path d="M22 26 C22 17, 42 17, 42 26 C38 22, 26 22, 22 26 Z" fill="#2B3A4B" />
        <circle cx="29" cy="28" r="1.2" fill="#2B3A4B" />
        <circle cx="35" cy="28" r="1.2" fill="#2B3A4B" />
      </svg>
    );
  }

  if (role === 'teacher') {
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-14 w-14 shrink-0">
        <circle cx="32" cy="32" r="30" fill="#FFFFFF" stroke="#DBD8F2" strokeWidth="2" />
        <path d="M16 54 C18 43, 46 43, 48 54" fill="#6F6AA4" />
        <circle cx="32" cy="27" r="10" fill="#F3CBB0" />
        <path d="M21 28 C21 16, 43 16, 43 28 L43 34 C41 30, 39 24, 32 23 C25 24, 23 30, 21 34 Z" fill="#2D3648" />
        <rect x="25" y="25" width="5.5" height="4" rx="1.5" stroke="#2D3648" strokeWidth="1.2" />
        <rect x="33.5" y="25" width="5.5" height="4" rx="1.5" stroke="#2D3648" strokeWidth="1.2" />
        <line x1="30.5" y1="27" x2="33.5" y2="27" stroke="#2D3648" strokeWidth="1.2" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-14 w-14 shrink-0">
      <circle cx="32" cy="32" r="30" fill="#FFFFFF" stroke="#F3D9C3" strokeWidth="2" />
      <path d="M16 54 C18 43, 46 43, 48 54" fill="#3B6D8C" />
      <polygon points="32,44 29,54 35,54" fill="#C4733B" />
      <circle cx="32" cy="27" r="10" fill="#EEC4A8" />
      <path d="M22 25 C22 17, 42 17, 42 25 C38 21, 26 21, 22 25 Z" fill="#2B3A4B" />
      <rect x="25" y="25" width="5.5" height="4" rx="1.5" stroke="#2B3A4B" strokeWidth="1.2" />
      <rect x="33.5" y="25" width="5.5" height="4" rx="1.5" stroke="#2B3A4B" strokeWidth="1.2" />
      <line x1="30.5" y1="27" x2="33.5" y2="27" stroke="#2B3A4B" strokeWidth="1.2" />
    </svg>
  );
}
