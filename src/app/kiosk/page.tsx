"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  TRASH_TYPES,
  saveVendingTransaction,
  getActiveUser,
  UserAccount,
  VendingTransaction,
  COIN_TO_RUPIAH_RATE,
  redeemCoinsToEwallet,
  RedeemTransaction,
} from "@/lib/storage";
import { useLanguage } from "@/lib/language";
import {
  ScaleEmblem,
  CoinEmblem,
  WalletPayoutEmblem,
} from "@/components/Emblems";

type TrashCategory = "can" | "snack" | "paper";
type ScreenMode = "deposit" | "withdraw";

interface TrashItem {
  id: number;
  type: TrashCategory;
  weight: number;
  rotate: number;
  scale: number;
}

interface DepositReceiptSummary {
  id: string;
  formattedTime: string;
  totalGrams: number;
  totalCoins: number;
  breakdown: { type: TrashCategory; label: string; grams: number; coins: number }[];
}

const MAX_BIN_GRAMS = 5000;

const WEIGHT_RANGES: Record<TrashCategory, [number, number]> = {
  can: [15, 28],
  snack: [6, 15],
  paper: [10, 26],
};

const EWALLET_OPTIONS = [
  { id: "GoPay", logo: "/ewallet-gopay.png", alt: "GoPay" },
  { id: "OVO", logo: "/ewallet-ovo.png", alt: "OVO" },
  { id: "DANA", logo: "/ewallet-dana.png", alt: "DANA" },
];

function CrusherGear({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 1l1.8 2.8 3.2-.8.4 3.3 3.2.8-1.1 3.1 2.5 2.1-2.5 2.1 1.1 3.1-3.2.8-.4 3.3-3.2-.8L12 23l-1.8-2.8-3.2.8-.4-3.3-3.2-.8 1.1-3.1L3 12l2.5-2.1-1.1-3.1 3.2-.8.4-3.3 3.2.8L12 1zm0 7a4 4 0 100 8 4 4 0 000-8z" />
    </svg>
  );
}

export default function KioskPage() {
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // SCREEN NAVIGATION INSIDE RVM TOUCHSCREEN
  const [screenMode, setScreenMode] = useState<ScreenMode>("deposit");

  // VENDING MACHINE STATE
  const [trayItems, setTrayItems] = useState<TrashItem[]>([]);
  const nextIdRef = useRef(1);
  const [binGrams, setBinGrams] = useState<Record<TrashCategory, number>>({ can: 0, snack: 0, paper: 0 });
  const [storedBinGrams, setStoredBinGrams] = useState<Record<TrashCategory, number>>({ can: 320, snack: 180, paper: 450 });
  const [lastDetected, setLastDetected] = useState<{ label: string; weight: number; coins: number } | null>(null);

  // POINTER DRAG STATE
  const [activeDrag, setActiveDrag] = useState<{
    item: TrashItem;
    x: number;
    y: number;
  } | null>(null);
  const [hoverSlot, setHoverSlot] = useState<TrashCategory | null>(null);
  const [crushingSlot, setCrushingSlot] = useState<TrashCategory | null>(null);
  const [rejectedSlot, setRejectedSlot] = useState<TrashCategory | null>(null);
  const [coinAnimating, setCoinAnimating] = useState(false);

  // IN-SCREEN DEPOSIT FLOW
  const [depositStep, setDepositStep] = useState<number>(0);
  const [depositReceipt, setDepositReceipt] = useState<DepositReceiptSummary | null>(null);

  // IN-SCREEN WITHDRAW FLOW
  const [coinInput, setCoinInput] = useState<string>("");
  const [withdrawEwallet, setWithdrawEwallet] = useState<string>("GoPay");
  const [withdrawPhone, setWithdrawPhone] = useState<string>("");
  const [withdrawStep, setWithdrawStep] = useState<number>(0);
  const [withdrawReceipt, setWithdrawReceipt] = useState<RedeemTransaction | null>(null);
  const [withdrawError, setWithdrawError] = useState<string>("");

  const createRandomItem = useCallback((forcedType?: TrashCategory): TrashItem => {
    const types: TrashCategory[] = ["can", "snack", "paper"];
    const type = forcedType || types[Math.floor(Math.random() * types.length)];
    const [minW, maxW] = WEIGHT_RANGES[type];
    const weight = Math.floor(Math.random() * (maxW - minW + 1)) + minW;
    const rotate = Math.floor(Math.random() * 36) - 18;
    const scale = 0.92 + Math.random() * 0.22;
    const id = nextIdRef.current++;
    return { id, type, weight, rotate, scale };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tab") === "withdraw") {
        setScreenMode("withdraw");
      }
    }
    setTrayItems([
      createRandomItem("can"),
      createRandomItem("snack"),
      createRandomItem("paper"),
      createRandomItem("can"),
      createRandomItem("snack"),
      createRandomItem("paper"),
    ]);
  }, [createRandomItem]);

  useEffect(() => {
    const sync = () => {
      const active = getActiveUser();
      setUser(active);
      if (active) {
        setWithdrawEwallet(active.ewalletType || "GoPay");
        setWithdrawPhone(active.phone || "");
      }
      setIsCheckingAuth(false);
    };
    sync();
    window.addEventListener("recoin_user_updated", sync);
    return () => window.removeEventListener("recoin_user_updated", sync);
  }, []);

  const getRate = (type: TrashCategory) =>
    TRASH_TYPES.find((c) => c.id === type)?.ratePer10GramCoins || 0;

  const getCategoryLabel = (type: TrashCategory) => {
    if (type === "can") return language === "en" ? "1. CAN" : "1. KALENG";
    if (type === "snack") return language === "en" ? "2. PACK" : "2. KEMASAN";
    return language === "en" ? "3. PAPER" : "3. KERTAS";
  };

  const getShortName = (type: TrashCategory) => {
    if (type === "can") return language === "en" ? "Can" : "Kaleng";
    if (type === "snack") return language === "en" ? "Packaging" : "Kemasan";
    return language === "en" ? "Paper" : "Kertas";
  };

  const getTrashImage = (type: TrashCategory) => {
    if (type === "can") return "/trash-can.jpg";
    if (type === "snack") return "/trash-snack.jpg";
    return "/trash-paper.jpg";
  };

  const handleInsertToSlot = useCallback(
    (item: TrashItem, targetSlot: TrashCategory) => {
      if (!user) return;

      if (item.type !== targetSlot) {
        setRejectedSlot(targetSlot);
        setTimeout(() => setRejectedSlot(null), 500);
        return;
      }

      if (storedBinGrams[targetSlot] + binGrams[targetSlot] + item.weight > MAX_BIN_GRAMS) {
        setRejectedSlot(targetSlot);
        setTimeout(() => setRejectedSlot(null), 500);
        return;
      }

      // Switch screen back to deposit if user was viewing a receipt
      setScreenMode("deposit");
      setDepositReceipt(null);
      setCrushingSlot(targetSlot);

      setTrayItems((prev) => {
        const remaining = prev.filter((i) => i.id !== item.id);
        return remaining.length < 3 ? [...remaining, createRandomItem()] : remaining;
      });

      const itemCoins = Math.round((item.weight / 10) * getRate(targetSlot));
      setBinGrams((prev) => ({
        ...prev,
        [targetSlot]: prev[targetSlot] + item.weight,
      }));
      setLastDetected({
        label: getShortName(targetSlot),
        weight: item.weight,
        coins: itemCoins,
      });

      setCoinAnimating(true);
      setTimeout(() => setCoinAnimating(false), 450);
      setTimeout(() => setCrushingSlot(null), 650);
    },
    [user, createRandomItem, storedBinGrams, binGrams]
  );

  // Global Pointer Move & Up listeners
  useEffect(() => {
    if (!activeDrag) return;

    const findSlotAtPoint = (x: number, y: number): TrashCategory | null => {
      const elements = document.elementsFromPoint(x, y);
      for (const el of elements) {
        const slotAttr = el.getAttribute?.("data-slot");
        if (slotAttr === "can" || slotAttr === "snack" || slotAttr === "paper") {
          return slotAttr;
        }
      }
      return null;
    };

    const onMove = (e: PointerEvent) => {
      setActiveDrag((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
      setHoverSlot(findSlotAtPoint(e.clientX, e.clientY));
    };

    const onUp = (e: PointerEvent) => {
      const targetSlot = findSlotAtPoint(e.clientX, e.clientY);
      if (targetSlot) {
        handleInsertToSlot(activeDrag.item, targetSlot);
      }
      setActiveDrag(null);
      setHoverSlot(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [activeDrag, handleInsertToSlot]);

  const canCoins = Math.round((binGrams.can / 10) * getRate("can"));
  const snackCoins = Math.round((binGrams.snack / 10) * getRate("snack"));
  const paperCoins = Math.round((binGrams.paper / 10) * getRate("paper"));
  const totalGrams = binGrams.can + binGrams.snack + binGrams.paper;
  const totalCoinsEarned = canCoins + snackCoins + paperCoins;

  const numericCoinWithdraw = parseInt(coinInput, 10) || 0;
  const rupiahEstimated = numericCoinWithdraw * COIN_TO_RUPIAH_RATE;

  // IN-SCREEN DEPOSIT EXECUTION
  const handleSetor = () => {
    if (!user || totalGrams <= 0) return;

    setDepositStep(1);
    setTimeout(() => setDepositStep(2), 450);
    setTimeout(() => setDepositStep(3), 900);
    setTimeout(() => {
      const now = new Date();
      const formattedDate = now.toLocaleDateString(language === "en" ? "en-US" : "id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const formattedTime =
        now.toLocaleTimeString(language === "en" ? "en-US" : "id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }) + (language === "en" ? " UTC+7" : " WIB");

      const breakdown: DepositReceiptSummary["breakdown"] = [];
      (["can", "snack", "paper"] as TrashCategory[]).forEach((cat) => {
        const g = binGrams[cat];
        if (g > 0) {
          const coins = Math.round((g / 10) * getRate(cat));
          const catInfo = TRASH_TYPES.find((x) => x.id === cat)!;
          const tx: VendingTransaction = {
            id: "REC-" + Date.now().toString(36).toUpperCase() + "-" + cat.toUpperCase(),
            userId: user.id,
            userName: user.fullName,
            userEmail: user.email,
            trashType: catInfo.name,
            weightGram: g,
            earnedCoins: coins,
            createdAt: formattedDate,
          };
          saveVendingTransaction(tx);
          breakdown.push({
            type: cat,
            label: getShortName(cat),
            grams: g,
            coins,
          });
        }
      });

      setStoredBinGrams((prev) => ({
        can: prev.can + binGrams.can,
        snack: prev.snack + binGrams.snack,
        paper: prev.paper + binGrams.paper,
      }));

      setDepositReceipt({
        id: "RVM-" + Date.now().toString(36).toUpperCase(),
        formattedTime,
        totalGrams,
        totalCoins: totalCoinsEarned,
        breakdown,
      });

      setBinGrams({ can: 0, snack: 0, paper: 0 });
      setLastDetected(null);
      setDepositStep(0);
    }, 1350);
  };

  // IN-SCREEN WITHDRAW EXECUTION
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
    <div className="min-h-screen py-5 sm:py-7 px-3 sm:px-6 text-st-text">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* ===== ALL-IN-ONE REALISTIC RVM CABINET ===== */}
        <div className="relative mx-auto">
          {/* 3D Left Side Cabinet Wall */}
          <div className="hidden sm:block absolute top-4 -left-4 bottom-6 w-4 rounded-l-2xl border-2 border-r-0 border-[#14402c] bg-gradient-to-b from-[#1f6f4a] via-[#1f6f4a] to-[#d97706]" />
          {/* 3D Right Subtle Edge */}
          <div className="hidden sm:block absolute top-4 -right-2 bottom-6 w-2 rounded-r-xl border-2 border-l-0 border-[#9ca8a0] bg-[#d8deda]" />

          {/* MAIN WHITE CABINET */}
          <div className="relative rounded-2xl border-[3px] border-[#b7c2bb] bg-[#f7f7f4] text-[#17261e] shadow-[8px_10px_0px_0px_var(--st-shadow)] overflow-hidden">
            {/* 1. COMPACT TOP HEADER: LOGO RECOIN ONLY (NO BIG BOX FRAME) */}
            <div className="bg-white border-b border-[#e2e7e3] px-5 py-2.5 flex items-center justify-between">
              <div className="w-24 sm:w-28">
                <Image
                  src="/logo-recoin.png"
                  alt="RECOIN"
                  width={240}
                  height={80}
                  priority
                  className="w-full h-auto object-contain brightness-90 contrast-125"
                  style={{ filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.25))" }}
                />
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    crushingSlot ? "bg-amber-400 animate-ping" : "bg-emerald-500 animate-pulse"
                  }`}
                />
                {user && (
                  <span className="text-xs font-mono font-bold text-[#d97706] bg-[#fef3c7] px-2.5 py-1 rounded-lg border border-amber-300 tabular-nums">
                    🪙 {(user.coinBalance || 0).toLocaleString("id-ID")}
                  </span>
                )}
              </div>
            </div>

            {/* 2. LARGE INTERACTIVE TOUCHSCREEN (ALL FLOWS HAPPEN INSIDE HERE) */}
            <div className="px-3.5 sm:px-6 pt-3.5 pb-2">
              <div className="rounded-2xl border-[6px] border-[#1f6f4a] bg-[#14402c] p-1 shadow-lg">
                <div className="rounded-xl bg-[#eef3ee] overflow-hidden min-h-[270px] sm:min-h-[295px] flex flex-col">
                  {/* Touchscreen Top Tabs */}
                  <div className="bg-[#1f6f4a] px-3 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          setScreenMode("deposit");
                          setWithdrawReceipt(null);
                        }}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          screenMode === "deposit"
                            ? "bg-white text-[#1f6f4a] shadow-sm"
                            : "bg-black/20 text-white/80 hover:bg-black/30"
                        }`}
                      >
                        <ScaleEmblem size={14} />
                        <span>{language === "en" ? "Deposit" : "Setor Sampah"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setScreenMode("withdraw");
                          setDepositReceipt(null);
                        }}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          screenMode === "withdraw"
                            ? "bg-[#f59e0b] text-white shadow-sm"
                            : "bg-black/20 text-white/80 hover:bg-black/30"
                        }`}
                      >
                        <WalletPayoutEmblem size={14} />
                        <span>{language === "en" ? "E-Wallet" : "Cairkan E-Wallet"}</span>
                      </button>
                    </div>
                  </div>

                  {/* SCREEN BODY CONTENT */}
                  <div className="flex-1 p-3.5 sm:p-4 flex flex-col justify-center">
                    {/* IF NOT LOGGED IN */}
                    {!isCheckingAuth && !user ? (
                      <div className="text-center space-y-3 py-4">
                        <div className="text-3xl">🔒</div>
                        <p className="text-xs font-bold text-[#17261e]">
                          {language === "en" ? "Sign in to operate RVM" : "Masuk akun untuk menggunakan mesin"}
                        </p>
                        <div className="flex items-center justify-center gap-2">
                          <Link
                            href="/login"
                            className="px-5 py-2 rounded-lg font-bold text-xs uppercase text-white bg-[#1f6f4a] border-2 border-[#14402c] active:scale-95"
                          >
                            {t.navLogin}
                          </Link>
                          <Link
                            href="/register"
                            className="px-5 py-2 rounded-lg font-bold text-xs uppercase bg-white border-2 border-[#cfd8d0] text-[#17261e] active:scale-95"
                          >
                            {t.navRegister}
                          </Link>
                        </div>
                      </div>
                    ) : screenMode === "deposit" ? (
                      /* ===== TOUCHSCREEN MODE 1: SETOR & AUTO-DETECT ===== */
                      depositStep > 0 ? (
                        /* In-screen loading sequence */
                        <div className="text-center space-y-3 py-6 animate-scale-up">
                          <div className="w-11 h-11 mx-auto rounded-full border-4 border-[#dcebd9] border-t-[#1f6f4a] animate-spin" />
                          <p className="text-xs font-bold text-[#1f6f4a]">
                            {depositStep === 1 && (language === "en" ? "Compacting & Weighing..." : "Menghancurkan & Menimbang...")}
                            {depositStep === 2 && (language === "en" ? "Verifying Waste Type..." : "Verifikasi Kategori...")}
                            {depositStep === 3 && (language === "en" ? "Crediting Coins..." : "Mengirim Koin ke Akun...")}
                          </p>
                          <div className="w-48 mx-auto h-2 bg-white rounded-full overflow-hidden border border-[#14402c]">
                            <div className="h-full bg-[#1f6f4a] transition-all duration-300" style={{ width: `${depositStep * 33}%` }} />
                          </div>
                        </div>
                      ) : depositReceipt ? (
                        /* In-screen deposit success receipt */
                        <div className="space-y-3 animate-scale-up">
                          <div className="bg-white rounded-xl border-2 border-[#1f6f4a] p-3.5 text-center space-y-1">
                            <span className="text-[10px] font-mono font-bold uppercase text-[#1f6f4a]">
                              ✓ {t.receiptDepositSuccess}
                            </span>
                            <div className="text-2xl font-extrabold font-mono text-[#d97706] tabular-nums">
                              +{depositReceipt.totalCoins} RECOIN
                            </div>
                            <div className="flex justify-center gap-2 flex-wrap pt-1">
                              {depositReceipt.breakdown.map((b) => (
                                <span
                                  key={b.type}
                                  className="text-[10px] font-mono bg-[#eef3ee] px-2 py-0.5 rounded font-semibold"
                                >
                                  {b.label} {b.grams}g (+{b.coins}🪙)
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setDepositReceipt(null)}
                              className="py-2.5 rounded-lg bg-white border-2 border-[#cfd8d0] text-xs font-bold text-[#17261e] cursor-pointer active:scale-95"
                            >
                              {t.btnWeighAgain}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDepositReceipt(null);
                                setScreenMode("withdraw");
                              }}
                              className="py-2.5 rounded-lg bg-[#d97706] border-2 border-amber-800 text-xs font-bold text-white cursor-pointer active:scale-95"
                            >
                              {t.btnRedeemCoins} →
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Live Scale & Coin Readout inside RVM Screen */
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-xl bg-white border-2 border-[#d6e0d7] p-3 text-center shadow-xs">
                              <div className="flex items-center justify-center gap-1 text-[10px] font-mono font-bold text-[#5d6f64] uppercase">
                                <ScaleEmblem size={14} className="text-[#1f6f4a]" />
                                <span>{language === "en" ? "WEIGHT" : "BERAT"}</span>
                              </div>
                              <div
                                className={`text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#17261e] mt-1 ${
                                  coinAnimating ? "animate-weight-bounce" : ""
                                }`}
                              >
                                {(totalGrams / 1000).toFixed(2)} <span className="text-xs font-bold">kg</span>
                              </div>
                              <div className="text-[10px] font-mono text-[#5d6f64] tabular-nums">({totalGrams} g)</div>
                            </div>

                            <div className="rounded-xl bg-white border-2 border-[#d6e0d7] p-3 text-center shadow-xs">
                              <div className="flex items-center justify-center gap-1 text-[10px] font-mono font-bold text-[#5d6f64] uppercase">
                                <CoinEmblem size={14} className="text-[#d97706]" />
                                <span>{language === "en" ? "COINS" : "KOIN"}</span>
                              </div>
                              <div
                                className={`text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#d97706] mt-1 ${
                                  coinAnimating ? "animate-coin-pop" : ""
                                }`}
                              >
                                +{totalCoinsEarned.toLocaleString("id-ID")}
                              </div>
                              <div className="text-[10px] font-mono text-[#5d6f64] tabular-nums">
                                ≈ Rp{(totalCoinsEarned * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")}
                              </div>
                            </div>
                          </div>

                          {/* Compact Auto-Detect Pill */}
                          <div className="h-7 flex items-center justify-center">
                            {lastDetected ? (
                              <span className="px-3 py-1 rounded-full bg-[#dcebd9] border border-[#1f6f4a]/40 text-[11px] font-mono font-bold text-[#14402c] animate-scale-up">
                                ✓ {lastDetected.label} • +{lastDetected.weight}g • +{lastDetected.coins} Koin
                              </span>
                            ) : (
                              <span className="text-[11px] font-mono text-[#5d6f64]">
                                {language === "en" ? "Drop waste into slots below ↓" : "Masukkan sampah ke lubang di bawah ↓"}
                              </span>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={handleSetor}
                              disabled={totalGrams <= 0}
                              className="flex-1 py-3 rounded-xl bg-[#1f6f4a] text-white font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-40 active:scale-[0.98] flex items-center justify-center gap-1.5 shadow-sm border-2 border-[#14402c]"
                            >
                              <CoinEmblem size={15} />
                              <span>{language === "en" ? "CLAIM COINS NOW" : "TUKAR JADI KOIN"}</span>
                            </button>
                            {totalGrams > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBinGrams({ can: 0, snack: 0, paper: 0 });
                                  setLastDetected(null);
                                }}
                                className="px-3.5 py-3 rounded-xl bg-white border-2 border-[#cfd8d0] text-[11px] font-mono font-bold text-[#5d6f64] hover:text-red-600 cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    ) : /* ===== TOUCHSCREEN MODE 2: CAIRKAN E-WALLET ===== */
                    withdrawStep > 0 ? (
                      <div className="text-center space-y-3 py-6 animate-scale-up">
                        <div className="w-11 h-11 mx-auto rounded-full border-4 border-[#fef3c7] border-t-[#d97706] animate-spin" />
                        <p className="text-xs font-bold text-[#d97706]">
                          {withdrawStep === 1 && `Menghubungkan ke ${withdrawEwallet}...`}
                          {withdrawStep === 2 && "Memvalidasi Nomor Tujuan..."}
                          {withdrawStep === 3 && "Mengirim Saldo Instan..."}
                        </p>
                        <div className="w-48 mx-auto h-2 bg-white rounded-full overflow-hidden border border-[#14402c]">
                          <div className="h-full bg-[#d97706] transition-all duration-300" style={{ width: `${withdrawStep * 33}%` }} />
                        </div>
                      </div>
                    ) : withdrawReceipt ? (
                      /* In-screen withdraw success receipt */
                      <div className="space-y-3 animate-scale-up">
                        <div className="bg-white rounded-xl border-2 border-[#1f6f4a] p-3.5 text-center space-y-1.5">
                          <span className="text-[10px] font-mono font-bold uppercase text-[#1f6f4a]">
                            ✓ {t.receiptWithdrawSuccess}
                          </span>
                          <div className="text-2xl font-extrabold font-mono text-[#1f6f4a] tabular-nums">
                            Rp{withdrawReceipt.rupiahReceived.toLocaleString("id-ID")}
                          </div>
                          <div className="flex items-center justify-center gap-2 pt-0.5">
                            {selectedEwalletObj && (
                              <img src={selectedEwalletObj.logo} alt={selectedEwalletObj.alt} className="h-4 w-auto object-contain" />
                            )}
                            <span className="text-xs font-mono text-[#5d6f64]">{withdrawReceipt.phone}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setWithdrawReceipt(null)}
                          className="w-full py-2.5 rounded-lg bg-[#1f6f4a] text-white text-xs font-bold uppercase cursor-pointer active:scale-95"
                        >
                          {t.btnDone}
                        </button>
                      </div>
                    ) : (
                      /* In-screen E-Wallet Redemption Form */
                      <form onSubmit={handleTukarUang} className="space-y-2.5">
                        {withdrawError && (
                          <div className="p-2 rounded-lg border border-red-300 bg-red-50 text-red-600 text-[11px] font-semibold text-center">
                            ⚠️ {withdrawError}
                          </div>
                        )}

                        {/* 3 E-Wallet Logo Buttons */}
                        <div className="grid grid-cols-3 gap-2">
                          {EWALLET_OPTIONS.map((wallet) => {
                            const isSelected = withdrawEwallet === wallet.id;
                            return (
                              <button
                                key={wallet.id}
                                type="button"
                                onClick={() => setWithdrawEwallet(wallet.id)}
                                className={`relative h-12 rounded-xl border-2 bg-white p-2 flex items-center justify-center cursor-pointer transition-all active:scale-95 ${
                                  isSelected ? "border-[#d97706] ring-2 ring-[#d97706]/30" : "border-[#d6e0d7] opacity-70 hover:opacity-100"
                                }`}
                              >
                                <img src={wallet.logo} alt={wallet.alt} className="max-h-6 w-auto object-contain" />
                                {isSelected && (
                                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#d97706] text-white text-[9px] font-bold flex items-center justify-center">
                                    ✓
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="relative flex items-center">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              placeholder="Koin"
                              value={coinInput}
                              onChange={handleCoinChange}
                              className="w-full px-3 py-2 rounded-lg border-2 border-[#d6e0d7] bg-white font-mono text-sm outline-none focus:border-[#d97706] tabular-nums pr-12"
                            />
                            <button
                              type="button"
                              onClick={() => setCoinInput(String(user?.coinBalance || 0))}
                              className="absolute right-2 text-[10px] font-mono font-bold text-[#d97706] hover:underline cursor-pointer"
                            >
                              Max
                            </button>
                          </div>

                          <div className="px-3 py-2 rounded-lg border-2 border-[#d6e0d7] bg-white font-mono text-sm font-bold text-[#1f6f4a] flex items-center justify-between tabular-nums">
                            <span>Rp{rupiahEstimated.toLocaleString("id-ID")}</span>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="tel"
                            required
                            placeholder="08xxxxxxxxxx"
                            value={withdrawPhone}
                            onChange={(e) => setWithdrawPhone(e.target.value)}
                            className="flex-1 px-3 py-2 rounded-lg border-2 border-[#d6e0d7] bg-white font-mono text-sm outline-none focus:border-[#d97706]"
                          />
                          <button
                            type="submit"
                            disabled={numericCoinWithdraw <= 0}
                            className="px-4 py-2 rounded-lg bg-[#d97706] border-2 border-amber-800 text-white font-bold text-xs uppercase cursor-pointer disabled:opacity-45 active:scale-95 shrink-0"
                          >
                            {language === "en" ? "CASH OUT" : "CAIRKAN"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>

              {/* Tiny Optical QR Scanner Lens below Touchscreen (like photo) */}
              <div className="flex justify-center mt-2">
                <div className="w-8 h-8 rounded-md bg-[#111e17] border-2 border-[#8fa096] flex items-center justify-center shadow-inner">
                  <div className="w-3.5 h-3.5 rounded-sm bg-white/85 border border-black/30" />
                </div>
              </div>
            </div>

            {/* 3. THREE REALISTIC INTAKE HOLES (2 ROUND + 1 PAPER SLOT) */}
            <div className="px-4 sm:px-6 pt-1 pb-5">
              <div className="grid grid-cols-3 gap-3 items-start">
                {(["can", "snack", "paper"] as TrashCategory[]).map((slot) => {
                  const isHover = hoverSlot === slot;
                  const isCrushing = crushingSlot === slot;
                  const isRejected = rejectedSlot === slot;
                  const sessionG = binGrams[slot];
                  const totalStored = storedBinGrams[slot] + sessionG;
                  const fillPct = Math.min(100, Math.round((totalStored / MAX_BIN_GRAMS) * 100));
                  const isPaperSlot = slot === "paper";

                  return (
                    <div
                      key={slot}
                      data-slot={slot}
                      className={`rounded-xl p-2 flex flex-col items-center text-center transition-all ${
                        isRejected
                          ? "bg-red-100 ring-2 ring-red-500 scale-[0.97]"
                          : isHover
                          ? "bg-emerald-50 ring-2 ring-emerald-500 scale-[1.03]"
                          : ""
                      }`}
                    >
                      {isPaperSlot ? (
                        <div
                          data-slot={slot}
                          className={`relative w-full h-16 sm:h-20 rounded-xl border-[3px] flex items-center justify-center transition-all overflow-hidden ${
                            isRejected
                              ? "border-red-500 bg-[#1a0505] shadow-[0_0_14px_rgba(239,68,68,0.6),inset_0_8px_16px_rgba(0,0,0,0.95)]"
                              : isHover
                              ? "border-emerald-400 bg-[#051a0f] shadow-[0_0_18px_rgba(52,211,153,0.75),inset_0_8px_16px_rgba(0,0,0,0.95)] scale-105"
                              : "border-[#34d399]/80 bg-[#07150d] shadow-[0_0_10px_rgba(52,211,153,0.35),inset_0_10px_18px_rgba(0,0,0,0.95)]"
                          }`}
                        >
                          <div
                            data-slot={slot}
                            className="w-4/5 h-3.5 rounded-full bg-black border border-emerald-400/40 shadow-[0_0_8px_rgba(52,211,153,0.5)] pointer-events-none"
                          />
                          {isCrushing && (
                            <div className="absolute inset-x-0 h-1 bg-emerald-400 shadow-[0_0_10px_#34d399] animate-scan-beam z-20 pointer-events-none" />
                          )}
                          {isCrushing && (
                            <img
                              src={getTrashImage(slot)}
                              alt=""
                              className="absolute w-11 h-11 object-contain rounded animate-crush-squash z-10 pointer-events-none"
                            />
                          )}
                        </div>
                      ) : (
                        <div
                          data-slot={slot}
                          className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full border-[3px] flex items-center justify-center transition-all overflow-hidden ${
                            isRejected
                              ? "border-red-500 bg-[#1a0505] shadow-[0_0_14px_rgba(239,68,68,0.6),inset_0_10px_18px_rgba(0,0,0,0.95)]"
                              : isHover
                              ? "border-emerald-400 bg-[#051a0f] shadow-[0_0_18px_rgba(52,211,153,0.75),inset_0_10px_18px_rgba(0,0,0,0.95)] scale-105"
                              : "border-[#34d399]/80 bg-[#07150d] shadow-[0_0_10px_rgba(52,211,153,0.35),inset_0_12px_20px_rgba(0,0,0,0.95)]"
                          }`}
                        >
                          <div
                            data-slot={slot}
                            className="absolute inset-2 rounded-full border border-emerald-400/20 pointer-events-none"
                          />
                          {isCrushing && (
                            <div className="absolute inset-x-0 h-1 bg-emerald-400 shadow-[0_0_10px_#34d399] animate-scan-beam z-20 pointer-events-none" />
                          )}
                          {isCrushing && (
                            <img
                              src={getTrashImage(slot)}
                              alt=""
                              className="absolute w-11 h-11 object-contain rounded animate-crush-squash z-10 pointer-events-none"
                            />
                          )}
                        </div>
                      )}

                      <div className="mt-2 text-[11px] sm:text-xs font-extrabold text-[#17261e]">
                        {getCategoryLabel(slot)}
                      </div>

                      {/* Crusher Gears Window */}
                      <div className="mt-1.5 w-full h-7 rounded-md border border-[#cfd8d0] bg-[#12261b] flex items-center justify-center gap-1.5 overflow-hidden">
                        <CrusherGear
                          className={`w-4 h-4 text-emerald-400/80 ${
                            isCrushing ? "animate-crush-spin text-amber-300" : ""
                          }`}
                        />
                        <CrusherGear
                          className={`w-4 h-4 text-emerald-500/70 ${
                            isCrushing ? "animate-crush-spin-rev text-amber-300" : ""
                          }`}
                        />
                      </div>

                      <div className="w-full mt-1.5 space-y-0.5">
                        <div className="w-full h-1.5 rounded-full bg-[#e3e7e3] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              fillPct > 85 ? "bg-red-500" : "bg-[#1f6f4a]"
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] font-mono text-[#5d6f64] tabular-nums">
                          <span>+{sessionG}g</span>
                          <span>{fillPct}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. STAINLESS STEEL BASE KICKPLATE */}
            <div className="h-6 bg-gradient-to-b from-[#d1d5db] to-[#9ca3af] border-t-2 border-[#6b7280]" />
          </div>

          {/* Machine Feet */}
          <div className="mx-10 flex justify-between">
            <div className="w-8 h-3 bg-[#374151] rounded-b-md" />
            <div className="w-8 h-3 bg-[#374151] rounded-b-md" />
          </div>
        </div>

        {/* ===== SCATTERED REAL TRASH AT BOTTOM (DRAG TO SLOTS ABOVE) ===== */}
        <div
          className={`rounded-2xl border-2 border-dashed border-st-dark/35 bg-[#ede7d7] p-4 space-y-2 transition ${
            !user ? "opacity-50 pointer-events-none select-none" : ""
          }`}
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTrayItems((prev) => [...prev.slice(-7), createRandomItem()])}
              className="px-3 py-1 rounded-lg bg-st-primary text-white text-[10px] font-bold border border-st-dark hover:opacity-90 active:scale-95 cursor-pointer"
            >
              + {language === "en" ? "More Trash" : "Tambah Sampah"}
            </button>
          </div>

          <div className="min-h-[96px] flex flex-wrap items-center justify-around gap-4 sm:gap-6 py-1">
            {trayItems.map((item) => {
              const isBeingDragged = activeDrag?.item.id === item.id;
              return (
                <div
                  key={item.id}
                  onPointerDown={(e) => {
                    if (!user) return;
                    e.preventDefault();
                    setActiveDrag({ item, x: e.clientX, y: e.clientY });
                  }}
                  style={{
                    transform: `rotate(${item.rotate}deg) scale(${item.scale})`,
                  }}
                  className={`touch-none select-none cursor-grab active:cursor-grabbing transition-transform hover:scale-110 ${
                    isBeingDragged ? "opacity-25" : "opacity-100"
                  }`}
                >
                  <img
                    src={getTrashImage(item.type)}
                    alt=""
                    draggable={false}
                    className="w-16 h-16 sm:w-20 sm:h-20 object-contain mix-blend-multiply pointer-events-none drop-shadow-sm"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* FLOATING DRAGGED TRASH ITEM */}
        {activeDrag && (
          <div
            className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2"
            style={{ left: activeDrag.x, top: activeDrag.y }}
          >
            <img
              src={getTrashImage(activeDrag.item.type)}
              alt=""
              className="w-20 h-20 sm:w-24 sm:h-24 object-contain scale-110 drop-shadow-xl rounded-xl"
            />
          </div>
        )}
      </div>
    </div>
  );
}
