"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getStoredTransactions,
  getStoredRedeems,
  TRASH_TYPES,
  VendingTransaction,
  RedeemTransaction,
  getActiveUser,
  UserAccount,
  COIN_TO_RUPIAH_RATE,
} from "@/lib/storage";
import { useLanguage } from "@/lib/language";
import {
  CanEmblem,
  SnackEmblem,
  PaperEmblem,
  ScaleEmblem,
  CoinEmblem,
  WalletPayoutEmblem,
} from "@/components/Emblems";

export default function HomePage() {
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [transactions, setTransactions] = useState<VendingTransaction[]>([]);
  const [redeems, setRedeems] = useState<RedeemTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<"deposit" | "withdraw">("deposit");

  useEffect(() => {
    const sync = () => {
      setUser(getActiveUser());
      setTransactions(getStoredTransactions());
      setRedeems(getStoredRedeems());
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

  const renderTrashEmblem = (id: string, size = 30) => {
    const colorClass = "text-st-primary";
    if (id === "can") return <CanEmblem size={size} className={colorClass} />;
    if (id === "snack") return <SnackEmblem size={size} className={colorClass} />;
    return <PaperEmblem size={size} className={colorClass} />;
  };

  return (
    <div className="min-h-screen bg-st-cream text-st-text">
      {/* HERO */}
      <section className="relative pt-16 pb-12 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-mono tracking-wide border-2 border-st-dark bg-st-pale text-st-primary font-semibold">
            {t.heroBadge}
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight text-st-text">
            {t.heroTitle1} <br />
            <span className="text-st-amber">{t.heroTitleHighlight}</span>
          </h1>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/kiosk"
              className="px-7 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm hover:opacity-95 flex items-center justify-center gap-2 bg-st-primary text-white border-2 border-st-dark active:scale-[0.98]"
            >
              <ScaleEmblem size={17} />
              <span>{t.btnDeposit}</span>
            </Link>

            <Link
              href="/kiosk#tukar-koin-section"
              className="px-7 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm hover:opacity-95 flex items-center justify-center gap-2 bg-st-amber text-white border-2 border-amber-700 active:scale-[0.98]"
            >
              <WalletPayoutEmblem size={17} />
              <span>{t.btnWithdraw}</span>
            </Link>
          </div>

          {/* STAT CARDS */}
          <div className="pt-8 max-w-4xl mx-auto">
            {!user ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl border-2 border-st-dark bg-white text-left shadow-[3px_3px_0px_0px_#14402c]">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 bg-amber-100 text-st-amber">
                    <CoinEmblem size={22} />
                  </div>
                  <div className="text-3xl font-bold font-mono tracking-tight tabular-nums text-st-amber">
                    {globalCoins.toLocaleString(language === "en" ? "en-US" : "id-ID")} RECOIN
                  </div>
                  <div className="text-xs mt-1 font-medium text-st-text-muted">{t.statGlobalCoinsLabel}</div>
                </div>
                <div className="p-5 rounded-xl border-2 border-st-dark bg-white text-left shadow-[3px_3px_0px_0px_#14402c]">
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
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono border-2 border-st-primary bg-st-pale text-st-primary font-semibold">
                  {t.walletBadge} <strong>{user.fullName}</strong>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl border-2 border-st-dark bg-white text-left shadow-[3px_3px_0px_0px_#14402c]">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-2 bg-amber-100 text-st-amber">
                      <CoinEmblem size={20} />
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-st-amber">
                      {(user.coinBalance || 0).toLocaleString(language === "en" ? "en-US" : "id-ID")}
                    </div>
                    <div className="text-xs mt-1 font-medium text-st-text-muted">
                      {t.walletCoinsLabel} (≈ Rp{((user.coinBalance || 0) * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")})
                    </div>
                  </div>
                  <div className="p-4 rounded-xl border-2 border-st-dark bg-white text-left shadow-[3px_3px_0px_0px_#14402c]">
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
                  <div className="p-4 rounded-xl border-2 border-st-dark bg-white text-left shadow-[3px_3px_0px_0px_#14402c]">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-2 bg-st-pale text-st-primary">
                      <WalletPayoutEmblem size={20} />
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-st-primary">
                      Rp{(user.totalRupiahWithdrawn || 0).toLocaleString("id-ID")}
                    </div>
                    <div className="text-xs mt-1 font-medium text-st-text-muted">{t.walletWithdrawnLabel}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3 KATEGORI */}
      <section id="rates" className="py-12 px-6 border-t-2 border-st-dark bg-st-cream-dark">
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
                className="p-5 rounded-xl border-2 border-st-dark bg-white flex flex-col justify-between shadow-[3px_3px_0px_0px_#14402c] transition hover:shadow-[5px_5px_0px_0px_#14402c] hover:-translate-y-0.5"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3 bg-st-pale">
                    {renderTrashEmblem(trash.id, 28)}
                  </div>
                  <h3 className="text-base font-bold text-st-text">{getTrashTitle(trash.id)}</h3>
                </div>
                <div className="pt-3 mt-3 border-t border-gray-200 flex justify-between items-baseline">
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

      {/* RIWAYAT */}
      <section id="history" className="py-12 px-6 border-t-2 border-st-dark">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider block text-st-amber">
              {language === "en" ? "Live Activity Feed" : "Histori Real-Time"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-st-text">
              {language === "en" ? "Recent Transactions" : "Riwayat Transaksi Terkini"}
            </h2>

            <div className="pt-3 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("deposit")}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 border-2 active:scale-[0.98] ${
                  activeTab === "deposit"
                    ? "bg-st-pale border-st-primary text-st-primary shadow-sm"
                    : "bg-white border-gray-200 text-st-text-muted hover:border-st-light"
                }`}
              >
                <ScaleEmblem size={15} />
                <span>{language === "en" ? "Waste Deposits" : "Setoran Sampah"}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("withdraw")}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 border-2 active:scale-[0.98] ${
                  activeTab === "withdraw"
                    ? "bg-amber-50 border-st-amber text-st-amber shadow-sm"
                    : "bg-white border-gray-200 text-st-text-muted hover:border-amber-300"
                }`}
              >
                <WalletPayoutEmblem size={15} />
                <span>{language === "en" ? "Cash Payouts" : "Pencairan Saldo"}</span>
              </button>
            </div>
          </div>

          {activeTab === "deposit" && (
            <div className="space-y-3">
              {transactions.length === 0 ? (
                <div className="p-8 rounded-xl border-2 border-st-dark bg-white text-center space-y-2 shadow-[3px_3px_0px_0px_#14402c]">
                  <p className="text-xs text-st-text-muted">
                    {language === "en" ? "No waste deposit records yet." : "Belum ada riwayat setoran sampah."}
                  </p>
                  <Link href="/kiosk" className="text-xs font-semibold inline-block hover:underline text-st-primary">
                    {language === "en" ? "Make your first deposit →" : "Setor sampah pertama sekarang →"}
                  </Link>
                </div>
              ) : (
                transactions.slice(0, 6).map((tx, idx) => {
                  const typeLower = String(tx.trashType || "").toLowerCase();
                  const isCan = typeLower.includes("kaleng") || typeLower.includes("can");
                  const isPaper = typeLower.includes("kertas") || typeLower.includes("paper");
                  return (
                    <div
                      key={tx.id || idx}
                      className="p-4 rounded-xl border-2 border-gray-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition hover:border-st-dark"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-st-pale text-st-primary">
                          {isCan ? <CanEmblem size={20} /> : isPaper ? <PaperEmblem size={20} /> : <SnackEmblem size={20} />}
                        </div>
                        <div>
                          <div className="text-sm font-bold truncate max-w-[200px] text-st-text">{tx.trashType}</div>
                          <div className="text-xs font-mono text-st-text-muted">{tx.userName} • {tx.createdAt}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-mono block text-st-text-muted">
                            {language === "en" ? "Weight" : "Berat"}
                          </span>
                          <span className="text-xs font-mono font-bold text-st-primary tabular-nums">{tx.weightGram} g</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-mono block text-st-text-muted">
                            {language === "en" ? "Coins" : "Koin"}
                          </span>
                          <span className="text-sm font-mono font-bold inline-flex items-center gap-1 text-st-amber tabular-nums">
                            <CoinEmblem size={13} />+{tx.earnedCoins}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "withdraw" && (
            <div className="space-y-3">
              {redeems.length === 0 ? (
                <div className="p-8 rounded-xl border-2 border-st-dark bg-white text-center space-y-2 shadow-[3px_3px_0px_0px_#14402c]">
                  <p className="text-xs text-st-text-muted">
                    {language === "en" ? "No cash payout records yet." : "Belum ada riwayat penarikan saldo."}
                  </p>
                  <Link href="/kiosk#tukar-koin-section" className="text-xs font-semibold inline-block hover:underline text-st-amber">
                    {language === "en" ? "Redeem coins now →" : "Tukar koin ke saldo sekarang →"}
                  </Link>
                </div>
              ) : (
                redeems.slice(0, 6).map((item, idx) => (
                  <div key={item.id || idx} className="p-4 rounded-xl border-2 border-gray-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition hover:border-st-dark">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-amber-100 text-st-amber">
                        <WalletPayoutEmblem size={20} />
                      </div>
                      <div>
                        <div className="text-sm font-bold flex items-center gap-2 text-st-text">
                          <span>{item.ewalletType}</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono bg-st-pale text-st-primary font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-st-primary"></span>
                            Berhasil
                          </span>
                        </div>
                        <div className="text-xs font-mono text-st-text-muted">
                          {item.userName} ({item.phone}) • {item.createdAt}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-mono block text-st-text-muted">Koin</span>
                        <span className="text-xs font-mono font-bold text-st-amber tabular-nums">-🪙 {item.coinsExchanged}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-mono block text-st-text-muted">Rupiah</span>
                        <span className="text-sm font-mono font-bold text-st-primary tabular-nums">Rp{item.rupiahReceived.toLocaleString("id-ID")}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t-2 border-st-dark py-6 text-center text-xs font-mono bg-st-dark text-st-light">
        <p>{t.footerText}</p>
      </footer>
    </div>
  );
}
