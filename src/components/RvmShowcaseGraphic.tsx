"use client";

import Link from "next/link";
import Image from "next/image";
import { TrashGraphic } from "@/components/TrashIllustrations";

interface RvmShowcaseGraphicProps {
  language?: "id" | "en";
}

export default function RvmShowcaseGraphic({ language = "id" }: RvmShowcaseGraphicProps) {
  return (
    <div className="relative inline-flex flex-col items-start select-none">
      {/* Interactive speech badge above machine */}
      <Link
        href="/demo"
        className="group mb-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 border-st-dark bg-st-card text-st-text st-shadow-sm hover:-translate-y-0.5 active:scale-95"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-[11px] font-bold tracking-wide">
          {language === "en" ? "Try Smart RVM Demo" : "Coba Mesin RVM"}
        </span>
        <span className="text-xs font-extrabold text-st-amber group-hover:translate-x-0.5 transition-transform">
          →
        </span>
      </Link>

      {/* Standing Mini RVM Cabinet + Scattered Transparent Trash */}
      <div className="relative flex items-end gap-3">
        <Link
          href="/demo"
          aria-label={language === "en" ? "Open RECOIN Vending Machine Demo" : "Buka Demo Mesin Vending RECOIN"}
          className="group relative block w-[196px] sm:w-[218px] transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98]"
        >
          {/* 3D Side Accent */}
          <div className="absolute top-2.5 -left-2.5 bottom-4 w-2.5 rounded-l-lg border-2 border-r-0 border-[#14402c] bg-gradient-to-b from-[#1f6f4a] via-[#1f6f4a] to-[#d97706]" />

          {/* Main Cabinet */}
          <div className="relative rounded-2xl border-[3px] border-[#b7c2bb] bg-[#f7f7f4] text-[#17261e] shadow-[5px_6px_0px_0px_var(--st-shadow)] overflow-hidden">
            {/* Top Logo Strip */}
            <div className="bg-white border-b border-[#e5e9e6] px-3 py-1.5 flex items-center justify-between">
              <div className="w-16">
                <Image
                  src="/logo-recoin.png"
                  alt="RECOIN"
                  width={160}
                  height={56}
                  className="w-full h-auto object-contain brightness-90 contrast-125"
                />
              </div>
              <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#dcebd9] text-[#14402c]">
                RVM-01
              </span>
            </div>

            {/* Glowing Touchscreen */}
            <div className="px-2.5 pt-2.5 pb-1.5">
              <div className="rounded-lg border-[3px] border-[#1f6f4a] bg-[#14402c] p-0.5">
                <div className="rounded bg-[#eef3ee] p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[8px] font-mono font-bold text-[#1f6f4a]">
                    <span>AI SENSOR ON</span>
                    <span className="text-[#d97706] animate-pulse">● LIVE</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="rounded bg-white border border-[#d6e0d7] py-1 px-1.5 text-center">
                      <div className="text-[7px] font-mono text-[#5d6f64]">SORTIR</div>
                      <div className="text-[11px] font-extrabold font-mono text-[#1f6f4a]">3 SLOT</div>
                    </div>
                    <div className="rounded bg-white border border-[#d6e0d7] py-1 px-1.5 text-center">
                      <div className="text-[7px] font-mono text-[#5d6f64]">COMBO</div>
                      <div className="text-[11px] font-extrabold font-mono text-[#d97706]">UP 1.5x</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Glowing Intake Chutes */}
            <div className="px-3 py-2 grid grid-cols-3 gap-2 items-center justify-items-center">
              <div className="w-9 h-9 rounded-full border-2 border-[#34d399] bg-[#07150d] shadow-[0_0_8px_rgba(52,211,153,0.45)] flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-emerald-400/70 animate-pulse" />
              </div>
              <div className="w-9 h-9 rounded-full border-2 border-[#34d399] bg-[#07150d] shadow-[0_0_8px_rgba(52,211,153,0.45)] flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-amber-400/70 animate-pulse" />
              </div>
              <div className="w-11 h-9 rounded-md border-2 border-[#34d399] bg-[#07150d] shadow-[0_0_8px_rgba(52,211,153,0.45)] flex items-center justify-center">
                <div className="w-7 h-1.5 rounded-full bg-black border border-emerald-400/50" />
              </div>
            </div>

            {/* Mini Crusher Window */}
            <div className="mx-3 mb-2.5 h-5 rounded border border-[#cfd8d0] bg-[#12261b] flex items-center justify-around px-2">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-emerald-400 animate-splash-spin" />
              <span className="text-[8px] font-mono font-bold text-emerald-300 tracking-wider">AUTO CRUSHER</span>
              <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-amber-400 animate-splash-spin-rev" />
            </div>

            {/* Stainless Base */}
            <div className="h-3.5 bg-gradient-to-b from-[#d1d5db] to-[#9ca3af] border-t-2 border-[#6b7280]" />
          </div>

          {/* Feet */}
          <div className="mx-5 flex justify-between">
            <div className="w-5 h-2 bg-[#374151] rounded-b" />
            <div className="w-5 h-2 bg-[#374151] rounded-b" />
          </div>
        </Link>

        {/* Scattered transparent animated trash beside machine base */}
        <div className="hidden sm:flex items-end -ml-2 pb-1 gap-1 pointer-events-none">
          <div className="animate-trash-float -rotate-12">
            <TrashGraphic variant="can-soda" className="w-11 h-11 drop-shadow-sm" />
          </div>
          <div className="animate-trash-float-alt rotate-12 -ml-2">
            <TrashGraphic variant="snack-pouch" className="w-10 h-10 drop-shadow-sm" />
          </div>
          <div className="animate-trash-float -rotate-6 -ml-2">
            <TrashGraphic variant="paper-box" className="w-11 h-11 drop-shadow-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}
