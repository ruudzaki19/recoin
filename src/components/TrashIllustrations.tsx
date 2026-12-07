"use client";

import React from "react";

export type TrashCategory = "can" | "snack" | "paper";

export type TrashVariantId =
  | "can-cocacola"
  | "can-pepsi"
  | "can-sprite"
  | "snack-bengbeng"
  | "snack-oreo"
  | "snack-chitato"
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
  // 3 Bentuk Kaleng Real Brand
  {
    id: "can-cocacola",
    category: "can",
    code: "AL-330",
    labelId: "Kaleng Coca-Cola",
    labelEn: "Coca-Cola Can",
    weightRange: [14, 22],
    co2PerGram: 8.5,
  },
  {
    id: "can-pepsi",
    category: "can",
    code: "AL-330",
    labelId: "Kaleng Pepsi",
    labelEn: "Pepsi Can",
    weightRange: [15, 24],
    co2PerGram: 8.5,
  },
  {
    id: "can-sprite",
    category: "can",
    code: "AL-250",
    labelId: "Kaleng Sprite",
    labelEn: "Sprite Can",
    weightRange: [12, 19],
    co2PerGram: 8.5,
  },
  // 3 Bentuk Kemasan Real Brand
  {
    id: "snack-bengbeng",
    category: "snack",
    code: "PP-05",
    labelId: "Kemasan Beng-Beng",
    labelEn: "Beng-Beng Wrapper",
    weightRange: [8, 14],
    co2PerGram: 3.1,
  },
  {
    id: "snack-oreo",
    category: "snack",
    code: "PP-06",
    labelId: "Kemasan Oreo",
    labelEn: "Oreo Pack",
    weightRange: [9, 16],
    co2PerGram: 3.1,
  },
  {
    id: "snack-chitato",
    category: "snack",
    code: "MLP-07",
    labelId: "Kemasan Chitato",
    labelEn: "Chitato Pouch",
    weightRange: [10, 18],
    co2PerGram: 3.1,
  },
  // 1 Bentuk Kertas
  {
    id: "paper-box",
    category: "paper",
    code: "PAP-20",
    labelId: "Kertas & Lembaran",
    labelEn: "Paper & Sheets",
    weightRange: [12, 26],
    co2PerGram: 2.4,
  },
];

interface TrashGraphicProps {
  variant: TrashVariantId;
  className?: string;
}

/**
 * Transparent industrial SVG illustrations of real Indonesian packaging brands
 * (Coca-Cola, Pepsi, Sprite, Beng-Beng, Oreo, Chitato, Paper) matching RECOIN's bold outline style.
 * 100% transparent background — zero white box.
 */
export function TrashGraphic({ variant, className = "w-16 h-16" }: TrashGraphicProps) {
  switch (variant) {
    // 1. KALENG COCA-COLA (Merah Ikonik + Pita Putih)
    case "can-cocacola":
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          {/* Top metallic rim & pull tab */}
          <ellipse cx="48" cy="17" rx="19" ry="5" fill="#DCE4E0" stroke="#14402C" strokeWidth="2.6" />
          <ellipse cx="48" cy="16.5" rx="13" ry="2.6" fill="#B6C3BC" stroke="#14402C" strokeWidth="1.6" />
          <path d="M44 15.5 C44 12.8, 52 12.8, 52 15.5" stroke="#14402C" strokeWidth="2.2" strokeLinecap="round" />

          {/* Tapered aluminum top shoulder */}
          <path d="M29 17 L32 23 L64 23 L67 17" fill="#C9D4CE" stroke="#14402C" strokeWidth="2.4" strokeLinejoin="round" />

          {/* Main Coca-Cola Crimson Body */}
          <path
            d="M30 22 L30 74 C30 78.5, 66 78.5, 66 74 L66 22 Z"
            fill="#E11D2E"
            stroke="#14402C"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          {/* Dynamic White Ribbon Wave */}
          <path
            d="M30 55 C38 48, 56 59, 66 47 L66 53 C56 64, 38 54, 30 61 Z"
            fill="#FFFFFF"
          />

          {/* Crisp Coca-Cola Banner Text */}
          <rect x="32.5" y="34" width="31" height="12" rx="3" fill="#B91C1C" fillOpacity="0.45" />
          <text
            x="48"
            y="43.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8.8"
            fontWeight="900"
            fontStyle="italic"
            fontFamily="Georgia, serif"
            letterSpacing="-0.3"
          >
            Coca-Cola
          </text>

          {/* Bottom metallic rim */}
          <path
            d="M30 70 C30 74.5, 66 74.5, 66 70 L66 74.5 C66 79, 30 79, 30 74.5 Z"
            fill="#C9D4CE"
            stroke="#14402C"
            strokeWidth="2.4"
          />

          {/* Cylindrical gloss reflection */}
          <path d="M35.5 26 L35.5 67" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          <circle cx="59" cy="64" r="1.5" fill="#FFFFFF" fillOpacity="0.7" />
        </svg>
      );

    // 2. KALENG PEPSI (Biru Ikonik + Globe Merah-Putih-Biru)
    case "can-pepsi":
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          {/* Top metallic rim */}
          <ellipse cx="48" cy="18" rx="19" ry="5" fill="#DCE4E0" stroke="#14402C" strokeWidth="2.6" />
          <path d="M44 16.5 C44 14, 51 14, 51 16.5" stroke="#14402C" strokeWidth="2" strokeLinecap="round" />
          <path d="M29 18 L31.5 23.5 L64.5 23.5 L67 18" fill="#C9D4CE" stroke="#14402C" strokeWidth="2.3" strokeLinejoin="round" />

          {/* Main Pepsi Cobalt Blue Body */}
          <path
            d="M30 23 L30 74 C30 78.5, 66 78.5, 66 74 L66 23 Z"
            fill="#0A4DA2"
            stroke="#14402C"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          {/* Subtle dark blue side shading */}
          <path d="M55 24 L65 24 L65 73 L55 74 Z" fill="#073473" fillOpacity="0.55" />

          {/* Pepsi Red/White/Blue Globe */}
          <circle cx="48" cy="43" r="11.5" fill="#FFFFFF" stroke="#14402C" strokeWidth="2" />
          <path d="M37.5 39 C41 31, 56 32, 58.5 40 C52 37, 44 43, 37.5 39 Z" fill="#E11D2E" />
          <path d="M37.5 47 C43 49, 53 43, 58.5 46 C56 54, 41 55, 37.5 47 Z" fill="#0A4DA2" />

          {/* PEPSI Wordmark */}
          <text
            x="48"
            y="64"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8.5"
            fontWeight="900"
            fontFamily="Arial, sans-serif"
            letterSpacing="0.8"
          >
            PEPSI
          </text>

          {/* Bottom metallic rim */}
          <path
            d="M30 70 C30 74.5, 66 74.5, 66 70 L66 74.5 C66 79, 30 79, 30 74.5 Z"
            fill="#C9D4CE"
            stroke="#14402C"
            strokeWidth="2.4"
          />

          {/* Shine */}
          <path d="M35 27 L35 67" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    // 3. KALENG SPRITE (Hijau Ramping Segar + Aksen Lemon-Lime)
    case "can-sprite":
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          {/* Slim Tall Top Rim */}
          <ellipse cx="48" cy="13" rx="15" ry="4.2" fill="#DCE4E0" stroke="#14402C" strokeWidth="2.5" />
          <path d="M45 12 L51 12" stroke="#14402C" strokeWidth="2" strokeLinecap="round" />
          <path d="M33 13 L35 18.5 L61 18.5 L63 13" fill="#C9D4CE" stroke="#14402C" strokeWidth="2.2" strokeLinejoin="round" />

          {/* Slim Emerald Green Sprite Body */}
          <path
            d="M34 18 L34 78 C34 82, 62 82, 62 78 L62 18 Z"
            fill="#009E49"
            stroke="#14402C"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          {/* Lemon-Lime Yellow-Green Diagonal Burst */}
          <path d="M34 35 L62 28 L62 56 L34 63 Z" fill="#FACC15" fillOpacity="0.92" />
          <path d="M34 40 L62 33 L62 52 L34 59 Z" fill="#16A34A" />

          {/* Angled SPRITE Emblem */}
          <g transform="rotate(-11 48 46)">
            <rect x="33" y="38" width="30" height="14" rx="4" fill="#14532D" stroke="#FACC15" strokeWidth="1.6" />
            <text
              x="48"
              y="48"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="8.8"
              fontWeight="900"
              fontStyle="italic"
              fontFamily="Arial, sans-serif"
              letterSpacing="0.4"
            >
              Sprite
            </text>
          </g>

          {/* Fizz Bubbles */}
          <circle cx="40" cy="28" r="2" fill="#FEF08A" />
          <circle cx="56" cy="64" r="2.2" fill="#FEF08A" />
          <circle cx="42" cy="68" r="1.4" fill="#FFFFFF" fillOpacity="0.8" />

          {/* Bottom metallic rim */}
          <path
            d="M34 74 C34 78, 62 78, 62 74 L62 78 C62 82, 34 82, 34 78 Z"
            fill="#C9D4CE"
            stroke="#14402C"
            strokeWidth="2.3"
          />
          <path d="M38 22 L38 71" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    // 4. KEMASAN BENG-BENG (Horizontal Crimped Red & Gold Wafer Wrapper)
    case "snack-bengbeng":
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <g transform="rotate(-10 48 48)">
            {/* Horizontal crimped wrapper body */}
            <path
              d="M8 31 L14 35 L8 40 L14 45 L8 50 L14 55 L8 60 L20 57 C38 59, 58 59, 76 57 L88 60 L82 55 L88 50 L82 45 L88 40 L82 35 L88 31 L76 34 C58 32, 38 32, 20 34 Z"
              fill="#D91E2A"
              stroke="#14402C"
              strokeWidth="2.7"
              strokeLinejoin="round"
            />
            {/* Crimped edge lines */}
            <path d="M19 34 L19 57" stroke="#14402C" strokeWidth="2" />
            <path d="M77 34 L77 57" stroke="#14402C" strokeWidth="2" />

            {/* Gold Diagonal Accent Stripe */}
            <path d="M20 48 L76 36 L76 47 L20 56 Z" fill="#FBBF24" />

            {/* Chocolate Wafer Illustration in Corner */}
            <rect x="61" y="42" width="13" height="10" rx="1.5" fill="#5C2D16" stroke="#14402C" strokeWidth="1.5" />
            <path d="M61 47 L74 47" stroke="#FBBF24" strokeWidth="1.2" />

            {/* BENG-BENG Brand Label */}
            <rect x="23" y="37" width="37" height="15" rx="3" fill="#B91C1C" stroke="#FEF08A" strokeWidth="1.5" />
            <text
              x="41.5"
              y="47.2"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="6.6"
              fontWeight="900"
              fontFamily="Arial, sans-serif"
              letterSpacing="0.2"
            >
              beng-beng
            </text>
            <path d="M24 36 L72 36" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>
      );

    // 5. KEMASAN OREO (Royal Blue Biscuit Pack + Sandwich Cookie)
    case "snack-oreo":
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <g transform="rotate(8 48 48)">
            {/* Blue crimped snack packet */}
            <path
              d="M12 29 L17 33 L12 38 L17 43 L12 48 L17 53 L12 58 L17 63 L24 60 C42 62, 56 62, 72 60 L84 63 L79 58 L84 53 L79 48 L84 43 L79 38 L84 33 L79 29 L72 32 C56 30, 42 30, 24 32 Z"
              fill="#1254B5"
              stroke="#14402C"
              strokeWidth="2.7"
              strokeLinejoin="round"
            />
            <path d="M23 32 L23 60" stroke="#14402C" strokeWidth="2" />
            <path d="M73 32 L73 60" stroke="#14402C" strokeWidth="2" />

            {/* White milk splash accent */}
            <path d="M53 34 C60 32, 69 38, 69 47 C69 55, 60 59, 53 57 Z" fill="#E0F2FE" fillOpacity="0.9" />

            {/* Iconic Black & White Oreo Cookie */}
            <circle cx="62" cy="46" r="9.5" fill="#1F2937" stroke="#14402C" strokeWidth="1.8" />
            <circle cx="62" cy="46" r="6.5" fill="none" stroke="#4B5563" strokeWidth="1.3" strokeDasharray="2 1.5" />
            {/* White Cream Edge */}
            <path d="M53 46 C57 48.5, 67 48.5, 71 46" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />

            {/* OREO Wordmark */}
            <text
              x="38"
              y="49.5"
              textAnchor="middle"
              fill="#FFFFFF"
              stroke="#082F6E"
              strokeWidth="0.8"
              fontSize="11.5"
              fontWeight="900"
              fontFamily="Arial, sans-serif"
              letterSpacing="0.4"
            >
              OREO
            </text>
            <path d="M27 36 L55 36" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>
      );

    // 6. KEMASAN CHITATO (Vertical Crimped Red-Gold Chip Bag)
    case "snack-chitato":
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          {/* Vertical crimped chip pouch */}
          <path
            d="M23 13 L29 17 L35 13 L41 17 L48 13 L55 17 L61 13 L67 17 L73 13 L69 25 C73 41, 73 54, 69 70 L73 83 L67 79 L61 83 L55 79 L48 83 L41 79 L35 83 L29 79 L23 83 L27 70 C23 54, 23 41, 27 25 Z"
            fill="#DC2626"
            stroke="#14402C"
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          <path d="M27 23 L69 23" stroke="#14402C" strokeWidth="2" />
          <path d="M27 72 L69 72" stroke="#14402C" strokeWidth="2" />

          {/* Black & Gold Center Diagonal Band */}
          <path d="M26 30 L70 25 L70 43 L26 48 Z" fill="#18181B" stroke="#FBBF24" strokeWidth="1.8" />
          <text
            x="48"
            y="40.5"
            textAnchor="middle"
            fill="#FACC15"
            fontSize="8.6"
            fontWeight="900"
            fontFamily="Arial, sans-serif"
            letterSpacing="0.3"
          >
            CHITATO
          </text>

          {/* Golden Ridged Potato Chip */}
          <ellipse cx="48" cy="58" rx="12" ry="8.5" fill="#FBBF24" stroke="#14402C" strokeWidth="1.8" />
          <path d="M39 56 Q48 52 57 56" stroke="#B45309" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M39 60 Q48 56 57 60" stroke="#B45309" strokeWidth="1.4" strokeLinecap="round" />

          {/* Foil Gloss */}
          <path d="M30 28 L30 67" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    // 7. KERTAS & LEMBARAN (1 Bentuk Saja Sesuai Request)
    case "paper-box":
    default:
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          {/* Back paper sheet */}
          <path
            d="M28 15 L62 12 L72 68 L34 72 Z"
            fill="#EDE7D7"
            stroke="#14402C"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Front crisp white HVS / recycled sheet with folded dog-ear corner */}
          <path
            d="M22 23 L52 23 L64 35 L64 80 L22 80 Z"
            fill="#FFFFFF"
            stroke="#14402C"
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          {/* Folded top-right corner */}
          <path
            d="M52 23 L52 35 L64 35 Z"
            fill="#DCEBD9"
            stroke="#14402C"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Written lines on paper */}
          <path d="M30 39 L48 39" stroke="#1F6F4A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M30 48 L56 48" stroke="#7FB58F" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M30 57 L53 57" stroke="#7FB58F" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M30 66 L45 66" stroke="#D97706" strokeWidth="2.3" strokeLinecap="round" />
          {/* Small eco stamp */}
          <circle cx="52" cy="68" r="5" fill="#DCEBD9" stroke="#1F6F4A" strokeWidth="1.6" />
          <path d="M50 68 L51.5 69.5 L54.5 66.5" stroke="#1F6F4A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function getCategoryPreviewVariant(category: string): TrashVariantId {
  if (category === "can") return "can-cocacola";
  if (category === "snack") return "snack-bengbeng";
  return "paper-box";
}
