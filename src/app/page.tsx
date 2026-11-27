"use client";

import { useState, useEffect, useMemo } from "react";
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
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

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

  // Group deposits by date (createdAt)
  const groupedDeposits = useMemo(() => {
    const map = new Map<string, VendingTransaction[]>();
    transactions.forEach((tx) => {
      const dateKey = tx.createdAt || "Lainnya";
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(tx);
    });
    return Array.from(map.entries()).map(([date, items]) => ({
      date,
      items,
      totalGrams: items.reduce((s, i) => s + (i.weightGram || 0), 0),
      totalCoins: items.reduce((s, i) => s + (i.earnedCoins || 0), 0),
    }));
  }, [transactions]);

  // Group redeems by date (createdAt)
  const groupedRedeems = useMemo(() => {
    const map = new Map<string, RedeemTransaction[]>();
    redeems.forEach((r) => {
      const dateKey = r.createdAt || "Lainnya";
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(r);
    });
    return Array.from(map.entries()).map(([date, items]) => ({
      date,
      items,
      totalCoins: items.reduce((s, i) => s + (i.coinsExchanged || 0), 0),
      totalRupiah: items.reduce((s, i) => s + (i.rupiahReceived || 0), 0),
    }));
  }, [redeems]);

  const toggleDate = (key: string) => {
    setExpandedDate((prev) => (prev === key ? null : key));
  };

  return (
    <div className="min-h-screen text-st-text">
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
      <section id="rates" className="py-12 px-6 border-t-2 border-st-dark bg-st-cream-dark/80">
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

      {/* RIWAYAT TRANSAKSI (GROUPED BY DATE ACCORDION) */}
      <section id="history" className="py-12 px-6 border-t-2 border-st-dark">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider block text-st-amber">
                {language === "en" ? "Grouped by Date" : "Rekap Per Tanggal"}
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
                  setExpandedDate(null);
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
                  setExpandedDate(null);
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

          {/* TAB SETORAN PER TANGGAL */}
          {activeTab === "deposit" && (
            <div className="space-y-2.5">
              {groupedDeposits.length === 0 ? (
                <div className="p-6 rounded-xl border-2 border-st-dark bg-st-card text-center space-y-2 st-shadow">
                  <p className="text-xs text-st-text-muted">
                    {language === "en" ? "No waste deposit records yet." : "Belum ada riwayat setoran sampah."}
                  </p>
                  <Link href="/kiosk" className="text-xs font-semibold inline-block hover:underline text-st-primary">
                    {language === "en" ? "Make your first deposit →" : "Setor sampah pertama sekarang →"}
                  </Link>
                </div>
              ) : (
                groupedDeposits.map((group) => {
                  const rowKey = `dep-${group.date}`;
                  const isOpen = expandedDate === rowKey;
                  return (
                    <div
                      key={rowKey}
                      className="rounded-xl border-2 border-st-dark bg-st-card overflow-hidden st-shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => toggleDate(rowKey)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-st-cream-dark/50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-st-pale text-st-primary flex items-center justify-center text-sm shrink-0">
                            📅
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-st-text truncate">{group.date}</div>
                            <div className="text-[11px] font-mono text-st-text-muted">
                              {group.items.length} {language === "en" ? "items" : "transaksi"} • {group.totalGrams}g
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-mono font-bold text-st-amber inline-flex items-center gap-1 tabular-nums">
                            <CoinEmblem size={14} />+{group.totalCoins}
                          </span>
                          <span className={`text-xs font-mono text-st-text-muted transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}>
                            ▼
                          </span>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t-2 border-st-border-muted bg-st-cream/60 divide-y divide-st-border-muted animate-scale-up">
                          {group.items.map((tx, idx) => {
                            const typeLower = String(tx.trashType || "").toLowerCase();
                            const isCan = typeLower.includes("kaleng") || typeLower.includes("can");
                            const isPaper = typeLower.includes("kertas") || typeLower.includes("paper");
                            return (
                              <div key={tx.id || idx} className="px-4 py-2.5 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-7 h-7 rounded-md bg-st-pale text-st-primary flex items-center justify-center shrink-0">
                                    {isCan ? <CanEmblem size={15} /> : isPaper ? <PaperEmblem size={15} /> : <SnackEmblem size={15} />}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-st-text truncate">{tx.trashType}</div>
                                    <div className="text-[10px] font-mono text-st-text-muted truncate">{tx.userName}</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3 shrink-0 text-xs font-mono tabular-nums">
                                  <span className="font-bold text-st-primary">{tx.weightGram}g</span>
                                  <span className="font-bold text-st-amber">+{tx.earnedCoins}🪙</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB PENCAIRAN PER TANGGAL */}
          {activeTab === "withdraw" && (
            <div className="space-y-2.5">
              {groupedRedeems.length === 0 ? (
                <div className="p-6 rounded-xl border-2 border-st-dark bg-st-card text-center space-y-2 st-shadow">
                  <p className="text-xs text-st-text-muted">
                    {language === "en" ? "No cash payout records yet." : "Belum ada riwayat penarikan saldo."}
                  </p>
                  <Link href="/kiosk#tukar-koin-section" className="text-xs font-semibold inline-block hover:underline text-st-amber">
                    {language === "en" ? "Redeem coins now →" : "Tukar koin ke saldo sekarang →"}
                  </Link>
                </div>
              ) : (
                groupedRedeems.map((group) => {
                  const rowKey = `wd-${group.date}`;
                  const isOpen = expandedDate === rowKey;
                  return (
                    <div
                      key={rowKey}
                      className="rounded-xl border-2 border-st-dark bg-st-card overflow-hidden st-shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => toggleDate(rowKey)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-st-cream-dark/50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-st-amber-light text-st-amber flex items-center justify-center text-sm shrink-0">
                            📅
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-st-text truncate">{group.date}</div>
                            <div className="text-[11px] font-mono text-st-text-muted">
                              {group.items.length} {language === "en" ? "payouts" : "pencairan"} • -{group.totalCoins}🪙
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-mono font-bold text-st-primary tabular-nums">
                            Rp{group.totalRupiah.toLocaleString("id-ID")}
                          </span>
                          <span className={`text-xs font-mono text-st-text-muted transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}>
                            ▼
                          </span>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t-2 border-st-border-muted bg-st-cream/60 divide-y divide-st-border-muted animate-scale-up">
                          {group.items.map((item, idx) => (
                            <div key={item.id || idx} className="px-4 py-2.5 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded-md bg-st-amber-light text-st-amber flex items-center justify-center shrink-0">
                                  <WalletPayoutEmblem size={14} />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-st-text flex items-center gap-1.5">
                                    <span>{item.ewalletType}</span>
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-st-pale text-st-primary">
                                      Berhasil
                                    </span>
                                  </div>
                                  <div className="text-[10px] font-mono text-st-text-muted truncate">
                                    {item.userName} ({item.phone})
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 text-xs font-mono tabular-nums">
                                <span className="font-bold text-st-amber">-{item.coinsExchanged}🪙</span>
                                <span className="font-bold text-st-primary">Rp{item.rupiahReceived.toLocaleString("id-ID")}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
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
