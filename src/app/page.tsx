"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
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
import {
  TrashGraphic,
  TrashVariantId,
  getCategoryPreviewVariant,
} from "@/components/TrashIllustrations";
import RvmShowcaseGraphic from "@/components/RvmShowcaseGraphic";

const EWALLET_LOGOS = [
  { id: "GoPay", src: "/ewallet-gopay.png" },
  { id: "OVO", src: "/ewallet-ovo.png" },
  { id: "DANA", src: "/ewallet-dana.png" },
  { id: "ShopeePay", src: "/ewallet-shopeepay.png" },
];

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

  const getCategorySubVariants = (id: string): TrashVariantId[] => {
    if (id === "can") return ["can-soda", "can-coffee", "can-energy"];
    if (id === "snack") return ["snack-pouch", "snack-bar", "snack-sachet"];
    return ["paper-box"];
  };

  const flowSteps = [
    {
      num: "01",
      title: language === "en" ? "AI Optical Scan" : "Scan Optik AI",
      tag: language === "en" ? "Auto material ID" : "Deteksi jenis otomatis",
    },
    {
      num: "02",
      title: language === "en" ? "Auto Crusher" : "Penghancur & Timbang",
      tag: language === "en" ? "Load-cell precision" : "Sensor berat presisi",
    },
    {
      num: "03",
      title: language === "en" ? "Combo Up to 1.5x" : "Combo Hingga 1.5x",
      tag: language === "en" ? "Sort streak bonus" : "Bonus sortir akurat",
    },
    {
      num: "04",
      title: language === "en" ? "Instant E-Wallet" : "Cair Instan",
      tag: "GoPay • OVO • DANA • ShopeePay",
    },
  ];

  const smartFeatures = [
    {
      badge: "AI + LOAD CELL",
      title: language === "en" ? "Dual Material Sensor" : "Sensor Ganda Material",
      desc: language === "en" ? "Detects 7 waste shapes & rejects wrong chutes." : "Membaca 7 varian bentuk & tolak salah lubang.",
    },
    {
      badge: "IOT TELEMETRY",
      title: language === "en" ? "Live 5kg Bin Monitor" : "Pantau Kapasitas 5kg",
      desc: language === "en" ? "Real-time bin status & fleet pick-up trigger." : "Status isi mesin & simulasi pick-up petugas.",
    },
    {
      badge: "ECO MISSION",
      title: language === "en" ? "Daily Bonus & CO₂" : "Misi Harian & Jejak CO₂",
      desc: language === "en" ? "Earn +50 bonus coins & track CO₂ saved." : "Bonus +50 koin & kalkulator penghematan CO₂.",
    },
    {
      badge: "ZERO PAPER",
      title: language === "en" ? "Direct Web Wallet" : "Sinkron Akun Web",
      desc: language === "en" ? "No paper receipts—redeem anytime at Kiosk." : "Tanpa struk kertas—cairkan kapan saja di Kios.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col text-st-text">
      {/* HERO */}
      <section className="relative pt-12 pb-10 px-6 overflow-hidden">
        {/* Decorative floating transparent trash accents on desktop */}
        <div className="hidden lg:block absolute top-10 left-[5%] pointer-events-none opacity-85 animate-trash-float -rotate-12" aria-hidden="true">
          <TrashGraphic variant="can-soda" className="w-16 h-16 drop-shadow-sm" />
        </div>
        <div className="hidden lg:block absolute bottom-12 left-[8%] pointer-events-none opacity-80 animate-trash-float-alt rotate-12" aria-hidden="true">
          <TrashGraphic variant="snack-bar" className="w-16 h-16 drop-shadow-sm" />
        </div>
        <div className="hidden lg:block absolute top-14 right-[6%] pointer-events-none opacity-85 animate-trash-float-alt rotate-12" aria-hidden="true">
          <TrashGraphic variant="can-energy" className="w-16 h-16 drop-shadow-sm" />
        </div>
        <div className="hidden lg:block absolute bottom-10 right-[8%] pointer-events-none opacity-80 animate-trash-float -rotate-6" aria-hidden="true">
          <TrashGraphic variant="paper-box" className="w-16 h-16 drop-shadow-sm" />
        </div>

        <div className="max-w-4xl mx-auto text-center space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border-2 border-st-dark bg-st-card text-[11px] font-mono font-bold st-shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SMART REVERSE VENDING MACHINE • RECOIN</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight text-st-text">
            {t.heroTitle1} <br />
            <span className="text-st-amber">{t.heroTitleHighlight}</span>
          </h1>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/demo"
              className="px-7 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm hover:opacity-90 flex items-center justify-center gap-2 bg-st-primary text-white border-2 border-st-dark st-shadow-sm active:scale-[0.97] active:opacity-80"
            >
              <ScaleEmblem size={17} />
              <span>{language === "en" ? "Open RVM Demo" : "Coba Demo Mesin RVM"}</span>
            </Link>

            <Link
              href="/kiosk"
              className="px-7 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm hover:opacity-90 flex items-center justify-center gap-2 bg-st-amber text-white border-2 border-amber-700 st-shadow-sm active:scale-[0.97] active:opacity-80"
            >
              <WalletPayoutEmblem size={17} />
              <span>{t.btnWithdraw}</span>
            </Link>
          </div>

          {/* 4-Step Visual Process Pills */}
          <div className="pt-3 grid grid-cols-2 md:grid-cols-4 gap-2.5 max-w-4xl mx-auto text-left">
            {flowSteps.map((step) => (
              <div
                key={step.num}
                className="p-3 rounded-xl border-2 border-st-dark bg-st-card st-shadow-sm flex items-start gap-2.5"
              >
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-st-pale border border-st-primary/30 text-[10px] font-mono font-extrabold text-st-primary">
                  {step.num}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{step.title}</div>
                  <div className="text-[10px] text-st-text-muted truncate">{step.tag}</div>
                </div>
              </div>
            ))}
          </div>

          {/* STAT CARDS */}
          <div className="pt-3 max-w-4xl mx-auto">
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

          {/* Supported E-Wallet Strip */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {EWALLET_LOGOS.map((w) => (
              <div
                key={w.id}
                className="h-9 px-3.5 rounded-lg border border-st-dark/25 bg-white flex items-center justify-center shadow-xs"
              >
                <Image src={w.src} alt={w.id} width={80} height={24} className="h-4 w-auto object-contain" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 KATEGORI + BOTTOM-LEFT VENDING MACHINE SHOWCASE */}
      <section
        id="rates"
        className="relative pt-10 pb-0 px-6 border-t-2 border-st-dark bg-st-cream-dark/80 flex-1 flex flex-col justify-between"
      >
        <div className="max-w-5xl mx-auto w-full space-y-10">
          <div>
            <div className="text-center mb-7">
              <span className="font-mono text-xs font-bold uppercase tracking-wider block text-st-amber">
                {t.ratesBadge}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 text-st-text">{t.ratesTitle}</h2>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {TRASH_TYPES.map((trash) => {
                const subVariants = getCategorySubVariants(trash.id);
                return (
                  <div
                    key={trash.id}
                    className="p-5 rounded-xl border-2 border-st-dark bg-st-card flex flex-col justify-between st-shadow transition hover:-translate-y-0.5"
                  >
                    <div>
                      {/* Transparent animated SVG trash icons (no white box) */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="animate-trash-float">
                          <TrashGraphic
                            variant={getCategoryPreviewVariant(trash.id)}
                            className="w-16 h-16 drop-shadow-sm"
                          />
                        </div>
                        <div className="flex items-center gap-1">
                          {subVariants.map((v) => (
                            <div
                              key={v}
                              className="w-9 h-9 rounded-lg bg-st-cream border border-st-border-muted flex items-center justify-center p-1"
                            >
                              <TrashGraphic variant={v} className="w-full h-full" />
                            </div>
                          ))}
                        </div>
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
                );
              })}
            </div>
          </div>

          {/* BOTTOM SHOWCASE: VENDING MACHINE AT BOTTOM-LEFT + SMART DIFFERENTIATORS ON RIGHT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-2">
            {/* Bottom-Left RECOIN Vending Machine Corner Element */}
            <div className="lg:col-span-5 flex justify-center lg:justify-start items-end">
              <RvmShowcaseGraphic language={language} />
            </div>

            {/* Right: Smart RVM Innovation Grid */}
            <div className="lg:col-span-7 pb-8 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-st-primary">
                  {language === "en" ? "WHY RECOIN SMART RVM?" : "INOVASI SMART RVM RECOIN"}
                </span>
                <Link href="/demo" className="text-xs font-bold text-st-amber hover:underline">
                  {language === "en" ? "Try Live →" : "Buka Demo →"}
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {smartFeatures.map((feat) => (
                  <div
                    key={feat.badge}
                    className="p-3.5 rounded-xl border-2 border-st-dark bg-st-card st-shadow-sm space-y-1"
                  >
                    <span className="inline-block px-2 py-0.5 rounded bg-st-pale text-st-primary text-[9px] font-mono font-bold">
                      {feat.badge}
                    </span>
                    <h3 className="text-xs font-extrabold">{feat.title}</h3>
                    <p className="text-[11px] text-st-text-muted leading-snug">{feat.desc}</p>
                  </div>
                ))}
              </div>
            </div>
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
