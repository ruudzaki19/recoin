"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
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
  createdAt: string;
  userName: string;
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
  const router = useRouter();
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // VENDING MACHINE STATE
  const [trayItems, setTrayItems] = useState<TrashItem[]>([]);
  const nextIdRef = useRef(1);
  const [binGrams, setBinGrams] = useState<Record<TrashCategory, number>>({ can: 0, snack: 0, paper: 0 });
  const [storedBinGrams, setStoredBinGrams] = useState<Record<TrashCategory, number>>({ can: 320, snack: 180, paper: 450 });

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

  // DEPOSIT PROCESSING MODAL STATE
  const [depositStep, setDepositStep] = useState<number>(0);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<DepositReceiptSummary | null>(null);

  // WITHDRAW STATE
  const [coinInput, setCoinInput] = useState<string>("");
  const [withdrawEwallet, setWithdrawEwallet] = useState<string>("GoPay");
  const [withdrawPhone, setWithdrawPhone] = useState<string>("");
  const [withdrawStep, setWithdrawStep] = useState<number>(0);
  const [showWithdrawReceipt, setShowWithdrawReceipt] = useState(false);
  const [withdrawReceiptData, setWithdrawReceiptData] = useState<RedeemTransaction | null>(null);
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

      setCrushingSlot(targetSlot);
      setTrayItems((prev) => {
        const remaining = prev.filter((i) => i.id !== item.id);
        return remaining.length < 3 ? [...remaining, createRandomItem()] : remaining;
      });

      setBinGrams((prev) => ({
        ...prev,
        [targetSlot]: prev[targetSlot] + item.weight,
      }));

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

  const handleSetor = () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (totalGrams <= 0) return;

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
          second: "2-digit",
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
            label: getCategoryLabel(cat),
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

      setReceiptData({
        id: "RVM-" + Date.now().toString(36).toUpperCase(),
        formattedTime,
        createdAt: formattedDate,
        userName: user.fullName,
        totalGrams,
        totalCoins: totalCoinsEarned,
        breakdown,
      });

      setDepositStep(0);
      setShowReceipt(true);
    }, 1350);
  };

  const handleTukarUang = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError("");
    if (!user) {
      setWithdrawError(t.withdrawErrLogin);
      router.push("/login");
      return;
    }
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
        setWithdrawReceiptData(res.data);
        setShowWithdrawReceipt(true);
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

  const selectedEwalletObj = EWALLET_OPTIONS.find((w) => w.id === withdrawReceiptData?.ewalletType);

  return (
    <div className="min-h-screen py-6 sm:py-8 px-3.5 sm:px-6 text-st-text">
      <div className="max-w-xl mx-auto space-y-8">
        {/* AUTH REQUIRED */}
        {!isCheckingAuth && !user && (
          <div className="p-5 rounded-xl border-2 border-st-amber bg-st-card text-center space-y-3 st-shadow">
            <div className="w-11 h-11 rounded-xl mx-auto flex items-center justify-center text-xl bg-st-amber-light text-st-amber">
              🔒
            </div>
            <h2 className="text-base font-bold">
              {language === "en" ? "Authentication Required" : "Akses Memerlukan Akun"}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Link
                href="/login"
                className="px-5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-st-primary border-2 border-st-dark shadow-sm active:scale-95"
              >
                {t.navLogin}
              </Link>
              <Link
                href="/register"
                className="px-5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider border-2 border-st-border-muted text-st-text active:scale-95"
              >
                {t.navRegister}
              </Link>
            </div>
          </div>
        )}

        {/* ===== STANDING RECOIN RVM CABINET (MATCHING REFERENCE PHOTO) ===== */}
        <div
          id="timbang-section"
          className={`transition ${!user ? "opacity-50 pointer-events-none select-none" : ""}`}
        >
          {/* 3D Side Accent Wrapper */}
          <div className="relative mx-auto max-w-[440px]">
            {/* Left Green/Amber 3D Side Panel */}
            <div className="hidden sm:block absolute top-4 -left-3.5 bottom-5 w-3.5 rounded-l-xl border-2 border-r-0 border-[#14402c] bg-gradient-to-b from-[#1f6f4a] via-[#1f6f4a] to-[#d97706]" />

            {/* MAIN WHITE RVM BODY */}
            <div className="relative rounded-2xl border-[3px] border-[#b7c2bb] bg-[#f7f7f4] text-[#17261e] shadow-[6px_8px_0px_0px_var(--st-shadow)] overflow-hidden">
              {/* 1. TOP LIGHTBOX HEADER WITH RECOIN LOGO */}
              <div className="bg-white border-b-2 border-[#d9dfd9] px-6 py-4 flex items-center justify-center">
                <div className="w-40 sm:w-44 bg-[#1f6f4a] rounded-xl px-4 py-2 flex items-center justify-center shadow-sm">
                  <Image
                    src="/logo-recoin.png"
                    alt="RECOIN"
                    width={320}
                    height={100}
                    priority
                    className="w-full h-auto object-contain"
                  />
                </div>
              </div>

              {/* 2. CENTER TOUCHSCREEN DISPLAY */}
              <div className="px-4 sm:px-6 pt-4 pb-3">
                <div className="rounded-2xl border-[5px] border-[#1f6f4a] bg-[#14402c] p-1 shadow-md">
                  <div className="rounded-xl bg-[#eef3ee] overflow-hidden">
                    {/* Screen Top Bar */}
                    <div className="bg-[#1f6f4a] text-white px-3 py-1.5 flex items-center justify-between text-[10px] font-mono font-bold tracking-wider">
                      <span>RECOIN • RVM</span>
                      <span className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            crushingSlot ? "bg-amber-300 animate-ping" : "bg-emerald-300 animate-pulse"
                          }`}
                        />
                        {crushingSlot ? "CRUSHING" : "ONLINE"}
                      </span>
                    </div>

                    {/* Screen Metrics: BERAT & KOIN */}
                    <div className="p-3 grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-white border border-[#d6e0d7] p-2.5 text-center shadow-xs">
                        <div className="flex items-center justify-center gap-1 text-[10px] font-mono font-bold text-[#5d6f64] uppercase">
                          <ScaleEmblem size={13} className="text-[#1f6f4a]" />
                          <span>{language === "en" ? "WEIGHT" : "BERAT"}</span>
                        </div>
                        <div
                          className={`text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[#17261e] mt-0.5 ${
                            coinAnimating ? "animate-weight-bounce" : ""
                          }`}
                        >
                          {(totalGrams / 1000).toFixed(2)} <span className="text-xs font-bold">kg</span>
                        </div>
                      </div>

                      <div className="rounded-xl bg-white border border-[#d6e0d7] p-2.5 text-center shadow-xs">
                        <div className="flex items-center justify-center gap-1 text-[10px] font-mono font-bold text-[#5d6f64] uppercase">
                          <CoinEmblem size={13} className="text-[#d97706]" />
                          <span>{language === "en" ? "COINS" : "KOIN"}</span>
                        </div>
                        <div
                          className={`text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[#d97706] mt-0.5 ${
                            coinAnimating ? "animate-coin-pop" : ""
                          }`}
                        >
                          {totalCoinsEarned.toLocaleString("id-ID")}
                        </div>
                      </div>
                    </div>

                    {/* Screen Action Button */}
                    <div className="px-3 pb-3 flex gap-2">
                      <button
                        type="button"
                        onClick={handleSetor}
                        disabled={!user || depositStep > 0 || totalGrams <= 0}
                        className="flex-1 py-2.5 rounded-lg bg-[#1f6f4a] text-white font-bold text-[11px] uppercase tracking-wider cursor-pointer disabled:opacity-40 active:scale-[0.98] flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <CoinEmblem size={14} />
                        <span>{language === "en" ? "CLAIM COINS" : "SETOR & KLAIM KOIN"}</span>
                      </button>
                      {totalGrams > 0 && (
                        <button
                          type="button"
                          onClick={() => setBinGrams({ can: 0, snack: 0, paper: 0 })}
                          className="px-3 py-2.5 rounded-lg bg-white border border-[#cfd8d0] text-[10px] font-mono font-bold text-[#5d6f64] hover:text-red-600 cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. THREE REALISTIC INTAKE HOLES (2 ROUND + 1 RECTANGULAR PAPER SLOT) */}
              <div className="px-3.5 sm:px-5 pt-2 pb-5">
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3 items-start">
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
                        {/* INTAKE HOLE WITH GREEN LED GLOW */}
                        {isPaperSlot ? (
                          /* 3. RECTANGULAR PAPER SLOT (matches photo) */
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
                            {/* Horizontal slot slit */}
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
                          /* 1 & 2. ROUND INTAKE HOLES (matches photo) */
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

                        {/* Category Title */}
                        <div className="mt-2 text-[11px] sm:text-xs font-extrabold text-[#17261e] tracking-tight">
                          {getCategoryLabel(slot)}
                        </div>

                        {/* Animated Crusher Gears Window (No text) */}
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

                        {/* Thin Max 5kg Bar */}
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
                            <span>+{(sessionG)}g</span>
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
            <div className="mx-8 flex justify-between">
              <div className="w-8 h-3 bg-[#374151] rounded-b-md" />
              <div className="w-8 h-3 bg-[#374151] rounded-b-md" />
            </div>
          </div>

          {/* SCATTERED REAL TRASH IN FRONT OF MACHINE (NO BOXES, NO TEXT, NO GRAMS) */}
          <div className="mt-4 rounded-2xl border-2 border-dashed border-st-dark/35 bg-[#ede7d7] p-4 space-y-2">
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

        {/* ===== SECTION 2: TUKAR KOIN KE E-WALLET ===== */}
        <div
          id="tukar-koin-section"
          className={`rounded-2xl border-2 border-st-amber bg-st-card st-shadow-lg overflow-hidden transition scroll-mt-20 ${
            !user ? "opacity-50 pointer-events-none select-none" : ""
          }`}
        >
          <div className="px-5 py-3.5 border-b-2 border-amber-700 flex items-center justify-between bg-st-amber text-white">
            <h2 className="text-sm sm:text-base font-extrabold flex items-center gap-2 uppercase tracking-wide">
              <WalletPayoutEmblem size={18} className="text-white" />
              {t.stepWithdrawTitle}
            </h2>
            {user && (
              <span className="text-xs font-mono font-bold bg-black/20 px-2.5 py-1 rounded">
                🪙 {(user.coinBalance || 0).toLocaleString("id-ID")}
              </span>
            )}
          </div>

          <div className="p-5 space-y-5">
            {withdrawError && (
              <div className="p-3 rounded-lg border-2 border-red-300 text-xs text-center font-semibold bg-red-500/10 text-red-600">
                ⚠️ {withdrawError}
              </div>
            )}

            <form onSubmit={handleTukarUang} className="space-y-5">
              {/* E-WALLET LOGO IMAGE SELECTOR */}
              <div>
                <div className="grid grid-cols-3 gap-3">
                  {EWALLET_OPTIONS.map((wallet) => {
                    const isSelected = withdrawEwallet === wallet.id;
                    return (
                      <button
                        key={wallet.id}
                        type="button"
                        disabled={!user}
                        onClick={() => setWithdrawEwallet(wallet.id)}
                        className={`relative h-16 sm:h-20 rounded-xl border-2 bg-white p-3 flex items-center justify-center cursor-pointer transition-all active:scale-95 ${
                          isSelected
                            ? "border-st-amber ring-2 ring-st-amber/40 st-shadow-sm"
                            : "border-gray-200 opacity-70 hover:opacity-100 hover:border-st-amber/60"
                        }`}
                        aria-label={wallet.alt}
                      >
                        <img
                          src={wallet.logo}
                          alt={wallet.alt}
                          className="max-h-9 sm:max-h-11 w-auto object-contain"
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        Max ({user.coinBalance})
                      </button>
                    )}
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="0"
                      disabled={!user}
                      value={coinInput}
                      onChange={handleCoinChange}
                      className="w-full px-4 py-3 rounded-lg border-2 border-st-border-muted font-mono outline-none focus:border-st-amber bg-st-cream text-st-text tabular-nums"
                      style={{ fontSize: "16px" }}
                    />
                    <span className="absolute right-3 text-xs font-mono font-bold pointer-events-none inline-flex items-center gap-1 text-st-amber">
                      <CoinEmblem size={13} /> Koin
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted">
                    {t.stepWithdrawEstRupiah}
                  </label>
                  <div
                    className="px-4 py-3 rounded-lg border-2 border-st-border-muted font-mono font-bold flex items-center justify-between bg-st-cream text-st-primary tabular-nums"
                    style={{ fontSize: "16px" }}
                  >
                    <span>Rp{rupiahEstimated.toLocaleString("id-ID")}</span>
                    <span className="text-[10px] font-normal text-st-text-muted">
                      {t.stepWithdrawRateNote}
                    </span>
                  </div>
                </div>
              </div>

              {/* PHONE NUMBER */}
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
                  className="w-full px-4 py-3 rounded-lg border-2 border-st-border-muted text-sm font-mono outline-none focus:border-st-amber bg-st-cream text-st-text"
                  style={{ fontSize: "16px" }}
                />
              </div>

              <button
                type="submit"
                disabled={!user || withdrawStep > 0 || numericCoinWithdraw <= 0}
                className="w-full py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] bg-st-amber text-white border-2 border-amber-700"
              >
                <WalletPayoutEmblem size={16} className="text-white" />
                <span>
                  {!user
                    ? language === "en"
                      ? "SIGN IN REQUIRED"
                      : "MASUK KE AKUN DULU"
                    : t.stepWithdrawBtn}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Back */}
        <div className="text-center pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg border-2 border-st-border-muted text-xs font-mono bg-st-card text-st-text-muted hover:border-st-dark transition shadow-sm active:scale-95"
          >
            <span>←</span>
            <span>{t.btnBackHome}</span>
          </Link>
        </div>
      </div>

      {/* ===== PROCESSING OVERLAY: DEPOSIT ===== */}
      {depositStep > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-xl border-2 border-st-dark p-6 st-shadow-lg bg-st-card text-st-text text-center space-y-4 animate-scale-up">
            <div className="w-12 h-12 mx-auto rounded-full border-4 border-st-pale border-t-st-primary animate-spin" />
            <div className="space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-widest text-st-primary font-bold">
                RECOIN SYSTEM
              </p>
              <h3 className="text-sm font-bold">
                {depositStep === 1 &&
                  (language === "en" ? "Compacting & Weighing..." : "Menghancurkan & Menimbang...")}
                {depositStep === 2 &&
                  (language === "en" ? "Verifying Compartments..." : "Verifikasi Kompartemen...")}
                {depositStep === 3 &&
                  (language === "en" ? "Crediting RECOIN..." : "Mengkreditkan Koin...")}
              </h3>
            </div>
            <div className="w-full h-2 bg-st-cream-dark rounded-full overflow-hidden border border-st-dark">
              <div
                className="h-full bg-st-primary transition-all duration-300"
                style={{ width: `${depositStep * 33}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===== PROCESSING OVERLAY: WITHDRAW ===== */}
      {withdrawStep > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-xl border-2 border-st-amber p-6 st-shadow-lg bg-st-card text-st-text text-center space-y-4 animate-scale-up">
            <div className="w-12 h-12 mx-auto rounded-full border-4 border-st-amber-light border-t-st-amber animate-spin" />
            <div className="space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-widest text-st-amber font-bold">
                E-WALLET GATEWAY
              </p>
              <h3 className="text-sm font-bold">
                {withdrawStep === 1 &&
                  (language === "en"
                    ? `Connecting to ${withdrawEwallet}...`
                    : `Menghubungkan ke ${withdrawEwallet}...`)}
                {withdrawStep === 2 &&
                  (language === "en" ? "Validating Account..." : "Memvalidasi Nomor...")}
                {withdrawStep === 3 &&
                  (language === "en" ? "Sending Balance..." : "Mengirim Saldo...")}
              </h3>
            </div>
            <div className="w-full h-2 bg-st-cream-dark rounded-full overflow-hidden border border-st-dark">
              <div
                className="h-full bg-st-amber transition-all duration-300"
                style={{ width: `${withdrawStep * 33}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===== POPUP: DEPOSIT RECEIPT ===== */}
      {showReceipt && receiptData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-sm rounded-xl border-2 border-st-dark p-5 st-shadow bg-st-card text-st-text my-auto animate-scale-up">
            <div className="flex flex-col items-center text-center space-y-2 pt-1">
              <div className="w-14 h-14 rounded-full flex items-center justify-center bg-st-amber-light text-st-amber shadow-sm">
                <CoinEmblem size={28} />
              </div>
              <div>
                <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-st-primary">
                  {t.receiptDepositSuccess}
                </span>
                <h2 className="text-2xl font-bold font-mono mt-0.5 inline-flex items-center gap-1 justify-center text-st-amber tabular-nums">
                  <CoinEmblem size={20} /> +{receiptData.totalCoins} RECOIN
                </h2>
                <p className="text-[11px] mt-0.5 text-st-text-muted">{t.receiptDepositDesc}</p>
              </div>
            </div>
            <div className="border-t border-dashed border-st-border-muted my-4" />
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptId}</span>
                <span className="font-mono font-semibold tabular-nums">{receiptData.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptTime}</span>
                <span className="text-[11px]">
                  {receiptData.createdAt} • {receiptData.formattedTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptDepositor}</span>
                <span className="font-semibold truncate max-w-[140px]">{receiptData.userName}</span>
              </div>
              <div className="pt-1 space-y-1">
                {receiptData.breakdown.map((b) => (
                  <div key={b.type} className="flex justify-between text-[11px] font-mono bg-st-cream px-2.5 py-1 rounded">
                    <span>
                      {b.label} ({b.grams}g)
                    </span>
                    <span className="text-st-amber font-bold">+{b.coins} Koin</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-2 border-t border-st-border-muted">
                <span className="text-st-text-muted">{t.receiptEstRate}</span>
                <span className="font-mono font-bold text-st-amber tabular-nums">
                  ≈ Rp{(receiptData.totalCoins * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")}
                </span>
              </div>
            </div>
            <div className="pt-5 space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowReceipt(false);
                    setBinGrams({ can: 0, snack: 0, paper: 0 });
                  }}
                  className="flex-1 py-2.5 rounded-lg border-2 border-st-border-muted text-xs font-semibold bg-st-cream text-st-text cursor-pointer active:scale-[0.98]"
                >
                  {t.btnWeighAgain}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowReceipt(false);
                    setBinGrams({ can: 0, snack: 0, paper: 0 });
                    document.getElementById("tukar-koin-section")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="flex-1 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider bg-st-amber text-white cursor-pointer active:scale-[0.98] border-2 border-amber-700"
                >
                  {t.btnRedeemCoins}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowReceipt(false);
                  router.push("/");
                }}
                className="w-full py-2 rounded-lg border-2 border-st-border-muted text-xs font-medium text-st-text-muted cursor-pointer"
              >
                {t.btnBackHome}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== POPUP: WITHDRAW RECEIPT ===== */}
      {showWithdrawReceipt && withdrawReceiptData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-sm rounded-xl border-2 border-st-dark p-5 st-shadow bg-st-card text-st-text my-auto animate-scale-up">
            <div className="flex flex-col items-center text-center space-y-2 pt-1">
              <div className="w-14 h-14 rounded-full flex items-center justify-center bg-st-pale text-st-primary shadow-sm">
                <WalletPayoutEmblem size={28} />
              </div>
              <div>
                <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-st-primary">
                  {t.receiptWithdrawSuccess}
                </span>
                <h2 className="text-2xl font-bold font-mono mt-0.5 text-st-primary tabular-nums">
                  Rp{withdrawReceiptData.rupiahReceived.toLocaleString("id-ID")}
                </h2>
                <p className="text-[11px] mt-0.5 text-st-text-muted">
                  {t.receiptWithdrawDesc} {withdrawReceiptData.ewalletType}
                </p>
              </div>
            </div>
            <div className="border-t border-dashed border-st-border-muted my-4" />
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptId}</span>
                <span className="font-mono font-semibold tabular-nums">{withdrawReceiptData.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptTime}</span>
                <span className="text-[11px]">{withdrawReceiptData.createdAt}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptRecipient}</span>
                <span className="font-semibold truncate max-w-[140px]">
                  {withdrawReceiptData.userName}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-st-text-muted">{t.receiptEwallet}</span>
                {selectedEwalletObj ? (
                  <div className="bg-white px-2 py-1 rounded border border-gray-200">
                    <img
                      src={selectedEwalletObj.logo}
                      alt={selectedEwalletObj.alt}
                      className="h-4 w-auto object-contain"
                    />
                  </div>
                ) : (
                  <span className="font-semibold text-st-amber">{withdrawReceiptData.ewalletType}</span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptPhone}</span>
                <span className="font-mono font-semibold tabular-nums">{withdrawReceiptData.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-st-text-muted">{t.receiptCoinsExchanged}</span>
                <span className="font-mono font-semibold text-st-amber tabular-nums inline-flex items-center gap-1">
                  - <CoinEmblem size={12} /> {withdrawReceiptData.coinsExchanged.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-st-border-muted">
                <span className="text-st-text-muted">{t.receiptStatus}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold font-mono text-[10px] bg-st-pale text-st-primary">
                  <span className="w-1.5 h-1.5 rounded-full bg-st-primary"></span>
                  {t.receiptStatusWithdrawn}
                </span>
              </div>
            </div>
            <div className="pt-5 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setShowWithdrawReceipt(false);
                  setCoinInput("");
                }}
                className="w-full py-3 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-st-primary border-2 border-st-dark cursor-pointer active:scale-[0.98]"
              >
                {t.btnDone}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowWithdrawReceipt(false);
                  router.push("/");
                }}
                className="w-full py-2 rounded-lg border-2 border-st-border-muted text-xs font-medium text-st-text-muted cursor-pointer"
              >
                {t.btnBackHome}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
