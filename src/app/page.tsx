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

const ITEMS_PER_PAGE = 3;

export default function HomePage() {
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [transactions, setTransactions] = useState<VendingTransaction[]>([]);
  const [redeems, setRedeems] = useState<RedeemTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<"deposit" | "withdraw">("deposit");
  const [historyPage, setHistoryPage] = useState(1);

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

  const getTrashImage = (id: string) => {
    if (id === "can") return "/trash-can.jpg";
    if (id === "snack") return "/trash-snack.jpg";
    return "/trash-paper.jpg";
  };

  const currentList = activeTab === "deposit" ? transactions : redeems;
  const totalPages = Math.max(1, Math.ceil(currentList.length / ITEMS_PER_PAGE));
  const safePage = Math.min(historyPage, totalPages);
  const paginatedDeposits = transactions.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);
  const paginatedRedeems = redeems.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen bg-st-cream text-st-text">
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
              href="/kiosk#tukar-koin-section"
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

      {/* RIWAYAT TRANSAKSI (COMPACT & PAGINATED) */}
      <section id="history" className="py-12 px-6 border-t-2 border-st-dark">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider block text-st-amber">
                {language === "en" ? "Live Activity Feed" : "Histori Real-Time"}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-st-text">
                {language === "en" ? "Recent Transactions" : "Riwayat Transaksi Terkini"}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("deposit");
                  setHistoryPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 border-2 active:scale-[0.97] ${
                  activeTab === "deposit"
                    ? "bg-st-pale border-st-primary text-st-primary shadow-sm"
                    : "bg-st-card border-st-border-muted text-st-text-muted hover:border-st-light"
                }`}
              >
                <ScaleEmblem size={14} />
                <span>{language === "en" ? "Deposits" : "Setoran"}</span>
                <span className="text-[10px] font-mono opacity-75">({transactions.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("withdraw");
                  setHistoryPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 border-2 active:scale-[0.97] ${
                  activeTab === "withdraw"
                    ? "bg-st-amber-light border-st-amber text-st-amber shadow-sm"
                    : "bg-st-card border-st-border-muted text-st-text-muted hover:border-amber-400"
                }`}
              >
                <WalletPayoutEmblem size={14} />
                <span>{language === "en" ? "Payouts" : "Pencairan"}</span>
                <span className="text-[10px] font-mono opacity-75">({redeems.length})</span>
              </button>
            </div>
          </div>

          {activeTab === "deposit" && (
            <div className="space-y-2.5 animate-page-fade">
              {transactions.length === 0 ? (
                <div className="p-6 rounded-xl border-2 border-st-dark bg-st-card text-center space-y-2 st-shadow">
                  <p className="text-xs text-st-text-muted">
                    {language === "en" ? "No waste deposit records yet." : "Belum ada riwayat setoran sampah."}
                  </p>
                  <Link href="/kiosk" className="text-xs font-semibold inline-block hover:underline text-st-primary active:opacity-70">
                    {language === "en" ? "Make your first deposit →" : "Setor sampah pertama sekarang →"}
                  </Link>
                </div>
              ) : (
                paginatedDeposits.map((tx, idx) => {
                  const typeLower = String(tx.trashType || "").toLowerCase();
                  const isCan = typeLower.includes("kaleng") || typeLower.includes("can");
                  const isPaper = typeLower.includes("kertas") || typeLower.includes("paper");
                  return (
                    <div
                      key={tx.id || idx}
                      className="px-4 py-3 rounded-xl border-2 border-st-border-muted bg-st-card flex items-center justify-between gap-3 transition hover:border-st-dark"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-st-pale text-st-primary">
                          {isCan ? <CanEmblem size={18} /> : isPaper ? <PaperEmblem size={18} /> : <SnackEmblem size={18} />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold truncate text-st-text">{tx.trashType}</div>
                          <div className="text-[11px] font-mono text-st-text-muted truncate">{tx.userName} • {tx.createdAt}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-xs font-mono font-bold text-st-primary tabular-nums">{tx.weightGram}g</span>
                        <span className="text-xs sm:text-sm font-mono font-bold inline-flex items-center gap-1 text-st-amber tabular-nums">
                          <CoinEmblem size={13} />+{tx.earnedCoins}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "withdraw" && (
            <div className="space-y-2.5 animate-page-fade">
              {redeems.length === 0 ? (
                <div className="p-6 rounded-xl border-2 border-st-dark bg-st-card text-center space-y-2 st-shadow">
                  <p className="text-xs text-st-text-muted">
                    {language === "en" ? "No cash payout records yet." : "Belum ada riwayat penarikan saldo."}
                  </p>
                  <Link href="/kiosk#tukar-koin-section" className="text-xs font-semibold inline-block hover:underline text-st-amber active:opacity-70">
                    {language === "en" ? "Redeem coins now →" : "Tukar koin ke saldo sekarang →"}
                  </Link>
                </div>
              ) : (
                paginatedRedeems.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="px-4 py-3 rounded-xl border-2 border-st-border-muted bg-st-card flex items-center justify-between gap-3 transition hover:border-st-dark"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-st-amber-light text-st-amber">
                        <WalletPayoutEmblem size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold flex items-center gap-2 text-st-text">
                          <span>{item.ewalletType}</span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-st-pale text-st-primary font-semibold">
                            Berhasil
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-st-text-muted truncate">
                          {item.userName} ({item.phone}) • {item.createdAt}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-xs font-mono font-bold text-st-amber tabular-nums">-{item.coinsExchanged}🪙</span>
                      <span className="text-xs sm:text-sm font-mono font-bold text-st-primary tabular-nums">
                        Rp{item.rupiahReceived.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Compact Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border-2 border-st-border-muted bg-st-card text-xs font-mono font-bold text-st-text disabled:opacity-40 cursor-pointer hover:border-st-dark"
              >
                ← Prev
              </button>
              <span className="text-xs font-mono text-st-text-muted tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border-2 border-st-border-muted bg-st-card text-xs font-mono font-bold text-st-text disabled:opacity-40 cursor-pointer hover:border-st-dark"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t-2 border-st-dark py-6 text-center text-xs font-mono text-st-light" style={{ backgroundColor: "var(--st-footer)" }}>
        <p>{t.footerText}</p>
      </footer>
    </div>
  );
}
