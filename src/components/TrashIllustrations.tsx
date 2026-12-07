"use client";

import React from "react";

export type TrashCategory = "can" | "snack" | "paper";

export type TrashVariantId =
  | "can-soda"
  | "can-coffee"
  | "can-energy"
  | "snack-pouch"
  | "snack-bar"
  | "snack-sachet"
  | "paper-box";

export interface TrashVariantMeta {
  id: TrashVariantId;
  category: TrashCategory;
  code: string;
  labelId: string;
  labelEn: string;
  weightRange: [number, number];
  co2PerGram: number; // grams of CO2 saved per gram of material
}

export const TRASH_VARIANTS: TrashVariantMeta[] = [
  // 3 Bentuk Kaleng
  {
    id: "can-soda",
    category: "can",
    code: "AL-330",
    labelId: "Kaleng Soda 330ml",
    labelEn: "330ml Soda Can",
    weightRange: [14, 22],
    co2PerGram: 8.5,
  },
  {
    id: "can-coffee",
    category: "can",
    code: "AL-240",
    labelId: "Kaleng Kopi 240ml",
    labelEn: "240ml Coffee Can",
    weightRange: [18, 28],
    co2PerGram: 8.5,
  },
  {
    id: "can-energy",
    category: "can",
    code: "AL-250",
    labelId: "Kaleng Slim 250ml",
    labelEn: "250ml Slim Can",
    weightRange: [12, 18],
    co2PerGram: 8.5,
  },
  // 3 Bentuk Kemasan
  {
    id: "snack-pouch",
    category: "snack",
    code: "MLP-07",
    labelId: "Bungkus Keripik",
    labelEn: "Chip Foil Pouch",
    weightRange: [8, 16],
    co2PerGram: 3.1,
  },
  {
    id: "snack-bar",
    category: "snack",
    code: "PP-05",
    labelId: "Kemasan Biskuit",
    labelEn: "Biscuit Wrapper",
    weightRange: [7, 14],
    co2PerGram: 3.1,
  },
  {
    id: "snack-sachet",
    category: "snack",
    code: "PE-04",
    labelId: "Sachet Minuman",
    labelEn: "Drink Sachet",
    weightRange: [4, 10],
    co2PerGram: 3.1,
  },
  // 1 Bentuk Kertas
  {
    id: "paper-box",
    category: "paper",
    code: "PAP-20",
    labelId: "Kardus & Kertas Lipat",
    labelEn: "Folded Cardboard & Paper",
    weightRange: [14, 30],
    co2PerGram: 2.4,
  },
];

interface TrashGraphicProps {
  variant: TrashVariantId;
  className?: string;
}

/**
 * Transparent industrial SVG illustrations matching the RECOIN palette (#14402c, #1f6f4a, #d97706, #f6f1e4).
 * Zero background box, crisp in both light & dark modes.
 */
export function TrashGraphic({ variant, className = "w-16 h-16" }: TrashGraphicProps) {
  switch (variant) {
    // 1. KALENG SODA TINGGI (330ml)
    case "can-soda":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          {/* Top rim & pull tab */}
          <ellipse cx="40" cy="14" rx="16" ry="4.5" fill="#D1DBD5" stroke="#14402C" strokeWidth="2.5" />
          <path d="M36 12.5 C36 10.5, 43 10.5, 43 12.5" stroke="#14402C" strokeWidth="2" strokeLinecap="round" />
          {/* Body */}
          <path
            d="M24 14 L24 62 C24 65.5, 56 65.5, 56 62 L56 14"
            fill="#1F6F4A"
            stroke="#14402C"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Top metallic shoulder */}
          <path d="M24 14 L26 20 C26 22, 54 22, 54 20 L56 14" fill="#DCEBD9" stroke="#14402C" strokeWidth="2.2" />
          {/* Diagonal Amber Stripe */}
          <path d="M24 31 L56 25 L56 44 L24 50 Z" fill="#D97706" />
          <path d="M24 31 L56 25" stroke="#14402C" strokeWidth="2" />
          <path d="M24 50 L56 44" stroke="#14402C" strokeWidth="2" />
          {/* Bottom metallic rim */}
          <path d="M24 58 C24 61.5, 56 61.5, 56 58 L56 62 C56 65.5, 24 65.5, 24 62 Z" fill="#B7C4BC" stroke="#14402C" strokeWidth="2.2" />
          {/* Gloss highlight */}
          <path d="M30 24 L30 55" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.6" strokeLinecap="round" />
          {/* Recycle emblem dot */}
          <circle cx="42" cy="38" r="5" fill="#F6F1E4" stroke="#14402C" strokeWidth="1.8" />
        </svg>
      );

    // 2. KALENG KOPI PENDEK (240ml Stubby Can)
    case "can-coffee":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          {/* Rim */}
          <ellipse cx="40" cy="20" rx="19" ry="5" fill="#FDE68A" stroke="#14402C" strokeWidth="2.5" />
          <circle cx="42" cy="19" r="2.2" fill="#14402C" />
          {/* Wide body */}
          <path
            d="M21 20 L21 59 C21 63, 59 63, 59 59 L59 20"
            fill="#92400E"
            stroke="#14402C"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Cream label band */}
          <path d="M21 30 C21 33, 59 33, 59 30 L59 49 C59 52, 21 52, 21 49 Z" fill="#F6F1E4" stroke="#14402C" strokeWidth="2" />
          {/* Coffee bean / wave mark */}
          <ellipse cx="40" cy="40" rx="6.5" ry="4.5" transform="rotate(-15 40 40)" fill="#D97706" stroke="#14402C" strokeWidth="2" />
          <path d="M36 41 C39 39, 41 41, 44 39" stroke="#14402C" strokeWidth="1.6" strokeLinecap="round" />
          {/* Metallic base */}
          <path d="M21 55 C21 59, 59 59, 59 55 L59 59 C59 63, 21 63, 21 59 Z" fill="#D1DBD5" stroke="#14402C" strokeWidth="2.2" />
          {/* Shine */}
          <path d="M27 25 L27 52" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    // 3. KALENG RAMPING SLIM (250ml Energy/Sparkling)
    case "can-energy":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <ellipse cx="40" cy="10" rx="12" ry="3.6" fill="#DCEBD9" stroke="#14402C" strokeWidth="2.4" />
          <path d="M38 9 L42 9" stroke="#14402C" strokeWidth="2" strokeLinecap="round" />
          {/* Slim tall body */}
          <path
            d="M28 10 L28 66 C28 69.5, 52 69.5, 52 66 L52 10"
            fill="#14402C"
            stroke="#14402C"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Lime accent band */}
          <path d="M28 24 L52 24 L52 54 L28 54 Z" fill="#7FB58F" stroke="#14402C" strokeWidth="2" />
          {/* Lightning bolt */}
          <path
            d="M42 29 L35 40 L40 40 L38 49 L45 38 L40 38 Z"
            fill="#F59E0B"
            stroke="#14402C"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Bottom rim */}
          <path d="M28 62 C28 65, 52 65, 52 62 L52 66 C52 69.5, 28 69.5, 28 66 Z" fill="#D1DBD5" stroke="#14402C" strokeWidth="2.2" />
          <path d="M32 16 L32 59" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 4. BUNGKUS KERIPIK / SNACK POUCH (Vertikal Bergerigi)
    case "snack-pouch":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          {/* Crimped pouch silhouette */}
          <path
            d="M20 12 L25 15 L30 12 L35 15 L40 12 L45 15 L50 12 L55 15 L60 12 L57 22 C60 35, 60 45, 57 58 L60 68 L55 65 L50 68 L45 65 L40 68 L35 65 L30 68 L25 65 L20 68 L23 58 C20 45, 20 35, 23 22 Z"
            fill="#F59E0B"
            stroke="#14402C"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Top & bottom seal lines */}
          <path d="M23 21 L57 21" stroke="#14402C" strokeWidth="2" />
          <path d="M23 59 L57 59" stroke="#14402C" strokeWidth="2" />
          {/* Inner cream badge */}
          <rect x="27" y="28" width="26" height="24" rx="5" fill="#F6F1E4" stroke="#14402C" strokeWidth="2" />
          {/* Chip / crunch icon */}
          <circle cx="40" cy="40" r="7" fill="#D97706" stroke="#14402C" strokeWidth="1.8" />
          <path d="M36 39 C39 37, 41 42, 44 39" stroke="#F6F1E4" strokeWidth="1.8" strokeLinecap="round" />
          {/* Foil crinkle shine */}
          <path d="M26 26 L26 54" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 5. KEMASAN BISKUIT / WAFER HORIZONTAL
    case "snack-bar":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <g transform="rotate(-12 40 40)">
            {/* Horizontal crimped wrapper */}
            <path
              d="M10 26 L15 30 L10 35 L15 40 L10 45 L15 50 L10 54 L22 51 C35 53, 45 53, 58 51 L70 54 L65 50 L70 45 L65 40 L70 35 L65 30 L70 26 L58 29 C45 27, 35 27, 22 29 Z"
              fill="#2A8C5E"
              stroke="#14402C"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Side crimp lines */}
            <path d="M21 29 L21 51" stroke="#14402C" strokeWidth="2" />
            <path d="M59 29 L59 51" stroke="#14402C" strokeWidth="2" />
            {/* Center band */}
            <rect x="26" y="32" width="28" height="16" rx="3" fill="#F6F1E4" stroke="#14402C" strokeWidth="1.8" />
            {/* Wafer grid lines */}
            <rect x="33" y="36" width="14" height="8" rx="1.5" fill="#D97706" stroke="#14402C" strokeWidth="1.6" />
            <path d="M33 40 L47 40" stroke="#14402C" strokeWidth="1.2" />
          </g>
        </svg>
      );

    // 6. SACHET MINUMAN / KOPI MINI (Tear-notch)
    case "snack-sachet":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          {/* Sachet packet with torn corner */}
          <path
            d="M22 18 L52 18 L58 24 L58 62 C58 64, 56 66, 54 66 L26 66 C24 66, 22 64, 22 62 Z"
            fill="#DCEBD9"
            stroke="#14402C"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Top seal bar */}
          <rect x="22" y="18" width="30" height="6" fill="#1F6F4A" stroke="#14402C" strokeWidth="2" />
          {/* Tear notch fold */}
          <path d="M52 18 L52 24 L58 24 Z" fill="#F59E0B" stroke="#14402C" strokeWidth="2" strokeLinejoin="round" />
          {/* Diagonal graphic */}
          <path d="M22 44 L58 34 L58 54 L22 60 Z" fill="#D97706" stroke="#14402C" strokeWidth="1.8" />
          {/* Center drop */}
          <circle cx="40" cy="45" r="6" fill="#F6F1E4" stroke="#14402C" strokeWidth="1.8" />
          <path d="M27 29 L27 56" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 7. KERTAS & KARDUS LIPAT (1 bentuk saja sesuai request)
    case "paper-box":
    default:
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          {/* Back folded paper sheet peeking out */}
          <path
            d="M24 14 L52 11 L56 34 L26 37 Z"
            fill="#F6F1E4"
            stroke="#14402C"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path d="M30 20 L46 18" stroke="#7FB58F" strokeWidth="2" strokeLinecap="round" />
          <path d="M31 25 L43 24" stroke="#7FB58F" strokeWidth="2" strokeLinecap="round" />
          {/* Corrugated box main front & side */}
          <path
            d="M16 32 L42 26 L64 33 L64 60 L40 67 L16 59 Z"
            fill="#D99B52"
            stroke="#14402C"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Open flap left */}
          <path
            d="M16 32 L42 26 L40 39 L14 44 Z"
            fill="#E7B779"
            stroke="#14402C"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Open flap right */}
          <path
            d="M42 26 L64 33 L66 43 L40 39 Z"
            fill="#C9883E"
            stroke="#14402C"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Vertical edge */}
          <path d="M40 39 L40 67" stroke="#14402C" strokeWidth="2.3" />
          {/* Tape strip */}
          <path d="M48 39 L58 37 L58 46 L48 48 Z" fill="#F6F1E4" stroke="#14402C" strokeWidth="1.8" />
          {/* Recycle arrow hint */}
          <path
            d="M24 50 L31 48 L29 55 Z"
            fill="#1F6F4A"
            stroke="#14402C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function getCategoryPreviewVariant(category: string): TrashVariantId {
  if (category === "can") return "can-soda";
  if (category === "snack") return "snack-pouch";
  return "paper-box";
}
