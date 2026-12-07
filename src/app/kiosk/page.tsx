"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  getActiveUser,
  UserAccount,
  COIN_TO_RUPIAH_RATE,
  redeemCoinsToEwallet,
  RedeemTransaction,
  getStoredRedeems,
} from "@/lib/storage";
import { useLanguage } from "@/lib/language";
import {
  ScaleEmblem,
  CoinEmblem,
  WalletPayoutEmblem,
} from "@/components/Emblems";

const EWALLET_OPTIONS = [
  { id: "GoPay", logo: "/ewallet-gopay.png", alt: "GoPay" },
  { id: "OVO", logo: "/ewallet-ovo.png", alt: "OVO" },
  { id: "DANA", logo: "/ewallet-dana.png", alt: "DANA" },
  { id: "ShopeePay", logo: "/ewallet-shopeepay.png", alt: "ShopeePay" },
];

export default function KioskPage() {
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [redeems, setRedeems] = useState<RedeemTransaction[]>([]);

  // WEB WALLET WITHDRAW FLOW
  const [coinInput, setCoinInput] = useState<string>("");
  const [withdrawEwallet, setWithdrawEwallet] = useState<string>("GoPay");
  const [withdrawPhone, setWithdrawPhone] = useState<string>("");
  const [withdrawStep, setWithdrawStep] = useState<number>(0);
  const [withdrawReceipt, setWithdrawReceipt] = useState<RedeemTransaction | null>(null);
  const [withdrawError, setWithdrawError] = useState<string>("");

  const processingDialogRef = useRef<HTMLDialogElement>(null);
  const receiptDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const sync = () => {
      const active = getActiveUser();
      setUser(active);
      if (active) {
        setWithdrawEwallet(active.ewalletType || "GoPay");
        setWithdrawPhone(active.phone || "");
        setRedeems(getStoredRedeems().filter((r) => r.userId === active.id));
      } else {
        setRedeems([]);
      }
      setIsCheckingAuth(false);
    };
    sync();
    window.addEventListener("recoin_user_updated", sync);
    return () => window.removeEventListener("recoin_user_updated", sync);
  }, []);

  // Sync native <dialog> for processing overlay
  useEffect(() => {
    const dlg = processingDialogRef.current;
    if (!dlg) return;
    if (withdrawStep > 0 && !dlg.open) {
      dlg.showModal();
    } else if (withdrawStep === 0 && dlg.open) {
      dlg.close();
    }
  }, [withdrawStep]);

  // Sync native <dialog> for receipt modal
  useEffect(() => {
    const dlg = receiptDialogRef.current;
    if (!dlg) return;
    if (withdrawReceipt && !dlg.open) {
      dlg.showModal();
    } else if (!withdrawReceipt && dlg.open) {
      dlg.close();
    }
  }, [withdrawReceipt]);

  const numericCoinWithdraw = parseInt(coinInput, 10) || 0;
  const rupiahEstimated = numericCoinWithdraw * COIN_TO_RUPIAH_RATE;

  const handleTukarUang = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError("");
    if (!user) return;
    if (numericCoinWithdraw <= 0) {
      setWithdrawError(t.withdrawErrAmount);
      return;
    }
    if (numericCoinWithdraw > (user.coinBalance || 0)) {
      setWithdrawError(`${t.withdrawErrInsufficient} (${user.coinBalance || 0} RECOIN).`);
      return;
    }
    if (!withdrawPhone) {
      setWithdrawError(t.withdrawErrPhone);
      return;
    }

    setWithdrawStep(1);
    setTimeout(() => setWithdrawStep(2), 450);
    setTimeout(() => setWithdrawStep(3), 900);
    setTimeout(() => {
      const res = redeemCoinsToEwallet(numericCoinWithdraw, withdrawEwallet, withdrawPhone);
      setWithdrawStep(0);
      if (res.success && res.data) {
        setWithdrawReceipt(res.data);
        setCoinInput("");
      } else {
        setWithdrawError(res.message);
      }
    }, 1350);
  };

  const handleCoinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let clean = e.target.value.replace(/\D/g, "");
    if (clean.length > 1 && clean.startsWith("0")) clean = clean.replace(/^0+/, "");
    setCoinInput(clean);
  };

  const selectedEwalletObj = EWALLET_OPTIONS.find((w) => w.id === withdrawReceipt?.ewalletType);

  return (
    <div className="min-h-screen py-7 sm:py-10 px-4 sm:px-6 text-st-text">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-st-dark/15 pb-4">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-st-amber block">
              RECOIN WEB EXCHANGE
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {language === "en" ? "Kiosk & E-Wallet Exchange" : "Kios & Penukaran E-Wallet"}
            </h1>
          </div>
          <Link
            href="/demo"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-st-primary text-white text-xs font-bold uppercase tracking-wider border-2 border-st-dark st-shadow-sm hover:opacity-90 active:scale-95"
          >
            <ScaleEmblem size={15} />
            <span>{language === "en" ? "Open RVM Machine Demo →" : "Buka Demo Mesin RVM →"}</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* ===== LEFT COLUMN: WALLET OVERVIEW & RECENT WITHDRAWALS ===== */}
          <div className="lg:col-span-5 space-y-5">
            {/* Auth Prompt if Guest */}
            {!isCheckingAuth && !user && (
              <div className="p-6 rounded-2xl border-2 border-st-amber bg-st-card text-center space-y-3 st-shadow">
                <div className="w-11 h-11 rounded-xl mx-auto flex items-center justify-center text-xl bg-st-amber-light text-st-amber">
                  🔒
                </div>
                <h2 className="text-base font-bold">
                  {language === "en" ? "Connect Your RECOIN Account" : "Hubungkan Akun RECOIN"}
                </h2>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <Link
                    href="/login"
                    className="px-5 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-st-primary border-2 border-st-dark shadow-sm active:scale-95"
                  >
                    {t.navLogin}
                  </Link>
                  <Link
                    href="/register"
                    className="px-5 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider border-2 border-st-border-muted text-st-text active:scale-95"
                  >
                    {t.navRegister}
                  </Link>
                </div>
              </div>
            )}

            {/* Wallet Summary Cards */}
            <div className="rounded-2xl border-2 border-st-dark bg-st-card p-5 st-shadow space-y-4">
              <div className="flex items-center justify-between border-b border-st-border-muted pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-st-primary font-bold block">
                    {language === "en" ? "ACCOUNT SUMMARY" : "RINGKASAN DOMPET"}
                  </span>
                  <h2 className="text-base font-extrabold">{user ? user.fullName : "Tamu"}</h2>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-st-amber-light border border-st-amber/30 text-st-amber text-[10px] font-mono font-bold">
                  1 KOIN = Rp{COIN_TO_RUPIAH_RATE}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-st-cream border border-st-border-muted">
                  <div className="text-[10px] font-mono font-bold text-st-text-muted uppercase">
                    {t.walletCoinsLabel}
                  </div>
                  <div className="text-xl font-extrabold font-mono text-st-amber tabular-nums mt-1 flex items-center gap-1">
                    <CoinEmblem size={17} />
                    <span>{(user?.coinBalance || 0).toLocaleString("id-ID")}</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-st-cream border border-st-border-muted">
                  <div className="text-[10px] font-mono font-bold text-st-text-muted uppercase">
                    {t.walletWithdrawnLabel}
                  </div>
                  <div className="text-xl font-extrabold font-mono text-st-primary tabular-nums mt-1">
                    Rp{(user?.totalRupiahWithdrawn || 0).toLocaleString("id-ID")}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Payouts */}
            <div className="rounded-2xl border-2 border-st-dark bg-st-card p-5 st-shadow space-y-3">
              <div className="flex items-center justify-between border-b border-st-border-muted pb-2.5">
                <h3 className="text-sm font-extrabold">
                  {language === "en" ? "Recent E-Wallet Payouts" : "Pencairan E-Wallet Terakhir"}
                </h3>
                <span className="text-[10px] font-mono font-bold text-st-text-muted">
                  {redeems.length}x
                </span>
              </div>

              {redeems.length === 0 ? (
                <div className="py-5 text-center text-xs font-mono text-st-text-muted border-2 border-dashed border-st-border-muted rounded-xl">
                  {language === "en" ? "No e-wallet payouts yet." : "Belum ada penarikan saldo."}
                </div>
              ) : (
                <div className="space-y-2">
                  {redeems.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-st-cream border border-st-border-muted flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">
                          {item.ewalletType} • <span className="font-mono">{item.phone}</span>
                        </div>
                        <div className="text-[10px] font-mono text-st-text-muted mt-0.5 truncate">
                          {item.createdAt}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <div className="font-extrabold text-st-primary">
                          +Rp{item.rupiahReceived.toLocaleString("id-ID")}
                        </div>
                        <div className="text-[10px] text-st-amber">
                          -{item.coinsExchanged.toLocaleString("id-ID")} 🪙
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ===== RIGHT COLUMN: RECOIN E-WALLET PAYOUT FORM (4 LOGOS 2x2) ===== */}
          <div className="lg:col-span-7">
            <div
              id="tukar-koin-section"
              className={`rounded-2xl border-2 border-st-dark bg-st-card st-shadow-lg overflow-hidden transition ${
                !user ? "opacity-55 pointer-events-none select-none" : ""
              }`}
            >
              {/* Wallet Header */}
              <div className="px-5 py-4 border-b-2 border-st-dark bg-st-primary text-white flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider opacity-80 block">
                    RECOIN WEB WALLET
                  </span>
                  <h2 className="text-base font-extrabold">
                    {t.stepWithdrawTitle}
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-xl font-extrabold font-mono text-amber-300 tabular-nums">
                    🪙 {(user?.coinBalance || 0).toLocaleString("id-ID")}
                  </div>
                  <div className="text-[10px] font-mono text-white/80 tabular-nums">
                    ≈ Rp{((user?.coinBalance || 0) * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                {withdrawError && (
                  <div className="p-3 rounded-lg border-2 border-red-300 text-xs text-center font-semibold bg-red-500/10 text-red-600">
                    ⚠️ {withdrawError}
                  </div>
                )}

                <form onSubmit={handleTukarUang} className="space-y-4">
                  {/* 4 E-WALLET LOGOS IN CLEAN 2x2 GRID */}
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wider block mb-2 text-st-text-muted">
                      {t.stepWithdrawEwalletLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {EWALLET_OPTIONS.map((wallet) => {
                        const isSelected = withdrawEwallet === wallet.id;
                        return (
                          <button
                            key={wallet.id}
                            type="button"
                            disabled={!user}
                            onClick={() => setWithdrawEwallet(wallet.id)}
                            className={`relative h-16 rounded-xl border-2 bg-white p-3 flex items-center justify-center cursor-pointer transition-all active:scale-95 ${
                              isSelected
                                ? "border-st-amber ring-2 ring-st-amber/40 st-shadow-sm"
                                : "border-gray-200 opacity-75 hover:opacity-100 hover:border-st-amber/60"
                            }`}
                            aria-label={wallet.alt}
                          >
                            <Image
                              src={wallet.logo}
                              alt={wallet.alt}
                              width={120}
                              height={40}
                              className="max-h-8 w-auto object-contain"
                            />
                            {isSelected && (
                              <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-st-amber text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow">
                                ✓
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* COINS & RUPIAH */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-st-text-muted">
                            {t.stepWithdrawCoinsLabel}
                          </label>
                          {user && (user.coinBalance || 0) > 0 && (
                            <button
                              type="button"
                              onClick={() => setCoinInput(String(user.coinBalance))}
                              className="text-[10px] font-mono font-bold text-st-amber hover:underline cursor-pointer"
                            >
                              Max
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          placeholder="0"
                          disabled={!user}
                          value={coinInput}
                          onChange={handleCoinChange}
                          className="w-full px-3.5 py-2.5 rounded-lg border-2 border-st-border-muted font-mono outline-none focus:border-st-amber bg-st-cream text-st-text tabular-nums"
                          style={{ fontSize: "16px" }}
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted">
                          {t.stepWithdrawEstRupiah}
                        </label>
                        <div
                          className="px-3.5 py-2.5 rounded-lg border-2 border-st-border-muted font-mono font-bold flex items-center justify-between bg-st-cream text-st-primary tabular-nums"
                          style={{ fontSize: "16px" }}
                        >
                          <span>Rp{rupiahEstimated.toLocaleString("id-ID")}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Preset Chips */}
                    {user && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {[100, 250, 500, 1000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            disabled={(user.coinBalance || 0) < preset}
                            onClick={() => setCoinInput(String(preset))}
                            className="px-2.5 py-1 rounded-lg border border-st-border-muted bg-st-cream text-[11px] font-mono font-bold text-st-text-muted hover:border-st-amber hover:text-st-amber disabled:opacity-35 cursor-pointer"
                          >
                            {preset} 🪙
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* PHONE */}
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted">
                      {t.stepWithdrawPhoneLabel}
                    </label>
                    <input
                      type="tel"
                      required
                      disabled={!user}
                      placeholder="08xxxxxxxxxx"
                      value={withdrawPhone}
                      onChange={(e) => setWithdrawPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border-2 border-st-border-muted text-sm font-mono outline-none focus:border-st-amber bg-st-cream text-st-text"
                      style={{ fontSize: "16px" }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!user || withdrawStep > 0 || numericCoinWithdraw <= 0}
                    className="w-full py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] bg-st-amber text-white border-2 border-amber-700"
                  >
                    <WalletPayoutEmblem size={16} className="text-white" />
                    <span>{t.stepWithdrawBtn}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== NATIVE DIALOG: WITHDRAW PROCESSING ===== */}
      <dialog
        ref={processingDialogRef}
        aria-labelledby="withdraw-processing-title"
        onCancel={(e) => e.preventDefault()}
        className="m-auto w-full max-w-xs rounded-xl border-2 border-st-amber p-6 st-shadow-lg bg-st-card text-st-text text-center space-y-4 animate-scale-up"
      >
        <div className="w-12 h-12 mx-auto rounded-full border-4 border-st-amber-light border-t-st-amber animate-spin" />
        <div className="space-y-1">
          <p className="text-[10px] font-mono uppercase tracking-widest text-st-amber font-bold">
            E-WALLET GATEWAY
          </p>
          <h2 id="withdraw-processing-title" className="text-sm font-bold">
            {withdrawStep === 1 && `Menghubungkan ke ${withdrawEwallet}...`}
            {withdrawStep === 2 && "Memvalidasi Nomor Tujuan..."}
            {withdrawStep === 3 && "Mengirim Saldo Instan..."}
          </h2>
        </div>
        <div className="w-full h-2 bg-st-cream-dark rounded-full overflow-hidden border border-st-dark">
          <div
            className="h-full bg-st-amber transition-all duration-300"
            style={{ width: `${withdrawStep * 33}%` }}
          />
        </div>
      </dialog>

      {/* ===== NATIVE DIALOG: WITHDRAW RECEIPT ===== */}
      <dialog
        ref={receiptDialogRef}
        aria-labelledby="withdraw-receipt-title"
        onClose={() => setWithdrawReceipt(null)}
        onClick={(e) => {
          if (e.target === receiptDialogRef.current) {
            setWithdrawReceipt(null);
          }
        }}
        className="m-auto w-full max-w-sm rounded-xl border-2 border-st-dark p-5 st-shadow bg-st-card text-st-text animate-scale-up"
      >
        {withdrawReceipt && (
          <div>
            <div className="flex flex-col items-center text-center space-y-2 pt-1">
              <div className="w-14 h-14 rounded-full flex items-center justify-center bg-st-pale text-st-primary shadow-sm">
                <WalletPayoutEmblem size={28} />
              </div>
              <div>
                <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-st-primary">
                  {t.receiptWithdrawSuccess}
                </span>
                <h1 id="withdraw-receipt-title" className="text-2xl font-bold font-mono mt-0.5 text-st-primary tabular-nums">
                  Rp{withdrawReceipt.rupiahReceived.toLocaleString("id-ID")}
                </h1>
                <p className="text-[11px] mt-0.5 text-st-text-muted">
                  {t.receiptWithdrawDesc} {withdrawReceipt.ewalletType}
                </p>
              </div>
            </div>
            <div className="border-t border-dashed border-st-border-muted my-4" />
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptId}</span>
                <span className="font-mono font-semibold tabular-nums">{withdrawReceipt.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptTime}</span>
                <span className="text-[11px]">{withdrawReceipt.createdAt}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-st-text-muted">{t.receiptEwallet}</span>
                {selectedEwalletObj ? (
                  <div className="bg-white px-2 py-1 rounded border border-gray-200">
                    <Image
                      src={selectedEwalletObj.logo}
                      alt={selectedEwalletObj.alt}
                      width={80}
                      height={24}
                      className="h-4 w-auto object-contain"
                    />
                  </div>
                ) : (
                  <span className="font-semibold text-st-amber">{withdrawReceipt.ewalletType}</span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptPhone}</span>
                <span className="font-mono font-semibold tabular-nums">{withdrawReceipt.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptCoinsExchanged}</span>
                <span className="font-mono font-semibold text-st-amber tabular-nums inline-flex items-center gap-1">
                  - <CoinEmblem size={12} /> {withdrawReceipt.coinsExchanged.toLocaleString("id-ID")}
                </span>
              </div>
            </div>
            <div className="pt-5">
              <button
                type="button"
                autoFocus
                onClick={() => setWithdrawReceipt(null)}
                className="w-full py-3 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-st-primary border-2 border-st-dark cursor-pointer active:scale-[0.98]"
              >
                {t.btnDone}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
