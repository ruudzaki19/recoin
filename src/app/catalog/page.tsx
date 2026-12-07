"use client";

import Link from "next/link";
import { TRASH_TYPES } from "@/lib/storage";
import { CoinEmblem } from "@/components/Emblems";
import {
  TrashGraphic,
  TrashVariantId,
  TRASH_VARIANTS,
} from "@/components/TrashIllustrations";

export default function CatalogPage() {
  const getVariantsByCategory = (catId: string): { id: TrashVariantId; label: string }[] =>
    TRASH_VARIANTS.filter((v) => v.category === catId).map((v) => ({
      id: v.id,
      label: v.labelId,
    }));

  return (
    <div className="min-h-screen py-14 px-6 text-st-text">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs font-bold uppercase tracking-wider block text-st-amber">
            Katalog Lengkap
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Nilai Tukar Daur Ulang</h1>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {TRASH_TYPES.map((item) => {
            const variants = getVariantsByCategory(item.id);
            return (
              <div
                key={item.id}
                className="p-5 rounded-xl border-2 border-st-dark bg-st-card st-shadow transition hover:-translate-y-0.5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Transparent SVG variants (no white background box) */}
                  <div className="flex flex-wrap items-center gap-2.5 min-h-[76px]">
                    {variants.map((v, idx) => (
                      <div
                        key={v.id}
                        title={v.label}
                        className={idx % 2 === 0 ? "animate-trash-float" : "animate-trash-float-alt"}
                      >
                        <TrashGraphic
                          variant={v.id}
                          className="w-16 h-16 drop-shadow-[0_4px_6px_rgba(20,64,44,0.2)]"
                        />
                      </div>
                    ))}
                  </div>
                  <div>
                    <h3 className="text-base font-bold">{item.name}</h3>
                    <p className="text-xs mt-1.5 leading-relaxed text-st-text-muted">{item.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {variants.map((v) => (
                      <span
                        key={v.id}
                        className="px-2 py-0.5 rounded bg-st-cream border border-st-border-muted text-[10px] font-mono text-st-text-muted"
                      >
                        {v.label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="pt-3 border-t border-st-border-muted flex justify-between items-baseline">
                  <span className="text-xs text-st-text-muted">Nilai Konversi</span>
                  <span className="text-lg font-bold font-mono inline-flex items-center gap-1 text-st-amber tabular-nums">
                    <CoinEmblem size={18} />
                    {item.ratePer10GramCoins} Koin / 10g
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center pt-2">
          <Link
            href="/demo"
            className="px-7 py-3 rounded-lg font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 transition shadow-sm text-white bg-st-primary border-2 border-st-dark st-shadow-sm active:scale-[0.98]"
          >
            <span>Bawa Sampah & Mulai Demo RVM</span>
            <CoinEmblem size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
