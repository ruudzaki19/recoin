"use client";

import Link from "next/link";
import { TRASH_TYPES } from "@/lib/storage";
import { CanEmblem, SnackEmblem, PaperEmblem, CoinEmblem } from "@/components/Emblems";

export default function CatalogPage() {
  const renderEmblem = (id: string) => {
    const colorClass = "text-st-primary";
    if (id === "can") return <CanEmblem size={36} className={colorClass} />;
    if (id === "snack") return <SnackEmblem size={36} className={colorClass} />;
    return <PaperEmblem size={36} className={colorClass} />;
  };

  return (
    <div className="min-h-screen py-14 px-6 bg-st-cream text-st-text">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs font-bold uppercase tracking-wider block text-st-amber">
            Katalog Lengkap
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Nilai Tukar Daur Ulang</h1>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {TRASH_TYPES.map((item) => (
            <div
              key={item.id}
              className="p-5 rounded-xl border-2 border-st-dark bg-white shadow-[3px_3px_0px_0px_#14402c] transition hover:shadow-[5px_5px_0px_0px_#14402c] hover:-translate-y-0.5 space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-3 bg-st-pale">
                  {renderEmblem(item.id)}
                </div>
                <h3 className="text-base font-bold">{item.name}</h3>
                <p className="text-xs mt-1.5 leading-relaxed text-st-text-muted">{item.description}</p>
              </div>
              <div className="pt-3 border-t border-gray-200 flex justify-between items-baseline">
                <span className="text-xs text-st-text-muted">Nilai Konversi</span>
                <span className="text-lg font-bold font-mono inline-flex items-center gap-1 text-st-amber tabular-nums">
                  <CoinEmblem size={18} />
                  {item.ratePer10GramCoins} Koin / 10g
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center pt-2">
          <Link
            href="/kiosk"
            className="px-7 py-3 rounded-lg font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 transition shadow-sm text-white bg-st-primary border-2 border-st-dark active:scale-[0.98]"
          >
            <span>Bawa Sampah & Mulai Setor</span>
            <CoinEmblem size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
