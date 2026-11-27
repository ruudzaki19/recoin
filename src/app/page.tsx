"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getStoredTransactions,
  TRASH_TYPES,
  VendingTransaction,
  getActiveUser,
  UserAccount,
  COIN_TO_RUPIAH_RATE,
} from "@/lib/storage";
import { useLanguage } from "@/lib/language";
import {
  ScaleEmblem,
  CoinEmblem,
  WalletPayoutEmblem,
} from "@/components/Emblems";

export default function HomePage() {
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [transactions, setTransactions] = useState<VendingTransaction[]>([]);

  useEffect(() => {
    const sync = () => {
      setUser(getActiveUser());
      setTransactions(getStoredTransactions());
    };
    sync();
    window.addEventListener("recoin_user_updated", sync);
    return () => window.removeEventListener("recoin_user_updated", sync);
  }, []);

  const globalCoins = transactions.reduce((acc, curr) => acc + (curr.earnedCoins || 0), 0);
  const globalGrams = transactions.reduce((acc, curr) => acc + (curr.weightGram || 0), 0);

  const getTrashTitle = (id: string) => {
    if (id === "can") return t.canName;
    if (id === "snack") return t.snackName;
    return t.paperName;
  };

  const getTrashImage = (id: string) => {
    if (id === "can") return "/trash-can.jpg";
    if (id === "snack") return "/trash-snack.jpg";
    return "/trash-paper.jpg";
  };

  return (
    <div className="min-h-screen flex flex-col text-st-text">
      {/* HERO */}
      <section className="relative pt-14 pb-12 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight text-st-text">
            {t.heroTitle1} <br />
            <span className="text-st-amber">{t.heroTitleHighlight}</span>
          </h1>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/kiosk"
              className="px-7 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm hover:opacity-90 flex items-center justify-center gap-2 bg-st-primary text-white border-2 border-st-dark active:scale-[0.97] active:opacity-80"
            >
              <ScaleEmblem size={17} />
              <span>{t.btnDeposit}</span>
            </Link>

            <Link
              href="/kiosk?tab=withdraw"
              className="px-7 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm hover:opacity-90 flex items-center justify-center gap-2 bg-st-amber text-white border-2 border-amber-700 active:scale-[0.97] active:opacity-80"
            >
              <WalletPayoutEmblem size={17} />
              <span>{t.btnWithdraw}</span>
            </Link>
          </div>

          {/* STAT CARDS */}
          <div className="pt-8 max-w-4xl mx-auto">
            {!user ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl border-2 border-st-dark bg-st-card text-left st-shadow">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 bg-st-amber-light text-st-amber">
                    <CoinEmblem size={22} />
                  </div>
                  <div className="text-3xl font-bold font-mono tracking-tight tabular-nums text-st-amber">
                    {globalCoins.toLocaleString(language === "en" ? "en-US" : "id-ID")} RECOIN
                  </div>
                  <div className="text-xs mt-1 font-medium text-st-text-muted">{t.statGlobalCoinsLabel}</div>
                </div>
                <div className="p-5 rounded-xl border-2 border-st-dark bg-st-card text-left st-shadow">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 bg-st-pale text-st-primary">
                    <ScaleEmblem size={22} />
                  </div>
                  <div className="text-3xl font-bold font-mono tracking-tight tabular-nums text-st-primary">
                    {(globalGrams / 1000).toFixed(2)} Kg
                  </div>
                  <div className="text-xs mt-1 font-medium text-st-text-muted">{t.statGlobalGramsLabel}</div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl border-2 border-st-dark bg-st-card text-left st-shadow">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-2 bg-st-amber-light text-st-amber">
                    <CoinEmblem size={20} />
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-st-amber">
                    {(user.coinBalance || 0).toLocaleString(language === "en" ? "en-US" : "id-ID")}
                  </div>
                  <div className="text-xs mt-1 font-medium text-st-text-muted">
                    {t.walletCoinsLabel} (≈ Rp{((user.coinBalance || 0) * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")})
                  </div>
                </div>
                <div className="p-4 rounded-xl border-2 border-st-dark bg-st-card text-left st-shadow">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-2 bg-st-pale text-st-primary">
                    <ScaleEmblem size={20} />
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-st-primary">
                    {((user.totalGrams || 0) / 1000).toFixed(2)} Kg
                  </div>
                  <div className="text-xs mt-1 font-medium text-st-text-muted">
                    {t.walletGramsLabel} ({user.totalGrams || 0} g)
                  </div>
                </div>
                <div className="p-4 rounded-xl border-2 border-st-dark bg-st-card text-left st-shadow">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-2 bg-st-pale text-st-primary">
                    <WalletPayoutEmblem size={20} />
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-st-primary">
                    Rp{(user.totalRupiahWithdrawn || 0).toLocaleString("id-ID")}
                  </div>
                  <div className="text-xs mt-1 font-medium text-st-text-muted">{t.walletWithdrawnLabel}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3 KATEGORI */}
      <section id="rates" className="py-12 px-6 border-t-2 border-st-dark bg-st-cream-dark/80 flex-1">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <span className="font-mono text-xs font-bold uppercase tracking-wider block text-st-amber">
              {t.ratesBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 text-st-text">{t.ratesTitle}</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {TRASH_TYPES.map((trash) => (
              <div
                key={trash.id}
                className="p-5 rounded-xl border-2 border-st-dark bg-st-card flex flex-col justify-between st-shadow transition hover:-translate-y-0.5"
              >
                <div>
                  <div className="w-16 h-16 rounded-xl flex items-center justify-center mb-3 bg-white border-2 border-st-border-muted p-1.5 overflow-hidden">
                    <img
                      src={getTrashImage(trash.id)}
                      alt={getTrashTitle(trash.id)}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <h3 className="text-base font-bold text-st-text">{getTrashTitle(trash.id)}</h3>
                </div>
                <div className="pt-3 mt-3 border-t border-st-border-muted flex justify-between items-baseline">
                  <span className="text-xs font-medium text-st-text-muted">{t.ratesPer10g}</span>
                  <span className="text-lg font-bold font-mono inline-flex items-center gap-1 text-st-amber tabular-nums">
                    <CoinEmblem size={16} />
                    {trash.ratePer10GramCoins} Koin
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t-2 border-st-dark py-6 text-center text-xs font-mono text-st-light" style={{ backgroundColor: "var(--st-footer)" }}>
        <p>{t.footerText}</p>
      </footer>
    </div>
  );
}
