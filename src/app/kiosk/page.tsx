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

interface TrashItem {
  id: number;
  type: TrashCategory;
  weight: number;
  rotate: number;
  scale: number;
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
  { id: "ShopeePay", logo: "/ewallet-shopeepay.png", alt: "ShopeePay" },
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

  // MACHINE DEPOSIT FLOW (IN RVM SCREEN)
  const [depositStep, setDepositStep] = useState<number>(0);
  const [machineSyncedCoins, setMachineSyncedCoins] = useState<number | null>(null);

  // WEB WALLET WITHDRAW FLOW (IN RIGHT PANEL)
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
    const scale = 0.9 + Math.random() * 0.2;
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

      setMachineSyncedCoins(null);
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

  // SEND COINS FROM RVM MACHINE TO WEB ACCOUNT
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
        }
      });

      setStoredBinGrams((prev) => ({
        can: prev.can + binGrams.can,
        snack: prev.snack + binGrams.snack,
        paper: prev.paper + binGrams.paper,
      }));

      setMachineSyncedCoins(totalCoinsEarned);
      setBinGrams({ can: 0, snack: 0, paper: 0 });
      setDepositStep(0);
    }, 1350);
  };

  // WITHDRAW FROM WEB WALLET TO E-WALLET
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
    <div className="min-h-screen py-6 sm:py-8 px-3.5 sm:px-6 text-st-text">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ===== LEFT COLUMN: SLIM STANDING RVM MACHINE + SCATTERED TRASH ===== */}
          <div className="lg:col-span-6 space-y-4">
            <div
              id="timbang-section"
              className={`relative mx-auto max-w-[335px] transition ${
                !user ? "opacity-60 pointer-events-none select-none" : ""
              }`}
            >
              {/* 3D Left Side Panel */}
              <div className="hidden sm:block absolute top-3 -left-3 bottom-5 w-3 rounded-l-xl border-2 border-r-0 border-[#14402c] bg-gradient-to-b from-[#1f6f4a] via-[#1f6f4a] to-[#d97706]" />

              {/* SLIM WHITE RVM CABINET */}
              <div className="relative rounded-2xl border-[3px] border-[#b7c2bb] bg-[#f7f7f4] text-[#17261e] shadow-[6px_8px_0px_0px_var(--st-shadow)] overflow-hidden">
                {/* 1. COMPACT LOGO HEADER (NO BOX FRAME) */}
                <div className="bg-white border-b border-[#e5e9e6] px-4 py-2 flex items-center justify-between">
                  <div className="w-20">
                    <Image
                      src="/logo-recoin.png"
                      alt="RECOIN"
                      width={200}
                      height={70}
                      priority
                      className="w-full h-auto object-contain brightness-90 contrast-125"
                      style={{ filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.2))" }}
                    />
                  </div>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      crushingSlot ? "bg-amber-400 animate-ping" : "bg-emerald-500 animate-pulse"
                    }`}
                  />
                </div>

                {/* 2. COMPACT & PROPORTIONAL RVM TOUCHSCREEN */}
                <div className="px-4 pt-3 pb-1.5">
                  <div className="rounded-xl border-[4px] border-[#1f6f4a] bg-[#14402c] p-0.5 shadow">
                    <div className="rounded-lg bg-[#eef3ee] overflow-hidden">
                      {/* Connected Session Strip */}
                      <div className="bg-[#1f6f4a] text-white px-2.5 py-1 flex items-center justify-between text-[9px] font-mono font-bold">
                        <span className="truncate max-w-[170px]">
                          {user ? `SYNC: ${user.fullName.toUpperCase()}` : "OFFLINE"}
                        </span>
                        <span className="text-emerald-200">{crushingSlot ? "CRUSHING" : "READY"}</span>
                      </div>

                      {/* Screen Body */}
                      <div className="p-2.5">
                        {depositStep > 0 ? (
                          <div className="py-5 text-center space-y-2 animate-scale-up">
                            <div className="w-7 h-7 mx-auto rounded-full border-[3px] border-[#dcebd9] border-t-[#1f6f4a] animate-spin" />
                            <p className="text-[10px] font-mono font-bold text-[#1f6f4a]">
                              {depositStep === 1 && "Menghancurkan..."}
                              {depositStep === 2 && "Menimbang..."}
                              {depositStep === 3 && "Kirim ke Akun Web..."}
                            </p>
                          </div>
                        ) : machineSyncedCoins !== null ? (
                          <div className="py-3 text-center space-y-1.5 bg-white rounded-lg border border-[#1f6f4a] animate-scale-up">
                            <div className="text-[10px] font-mono font-bold text-[#1f6f4a]">
                              ✓ TERKIRIM KE DOMPET WEB
                            </div>
                            <div className="text-xl font-extrabold font-mono text-[#d97706]">
                              +{machineSyncedCoins} KOIN
                            </div>
                            <button
                              type="button"
                              onClick={() => setMachineSyncedCoins(null)}
                              className="text-[10px] font-bold text-[#1f6f4a] underline cursor-pointer"
                            >
                              Setor Lagi
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="rounded-lg bg-white border border-[#d6e0d7] p-2 text-center">
                                <div className="text-[9px] font-mono font-bold text-[#5d6f64]">BERAT</div>
                                <div
                                  className={`text-base font-extrabold font-mono tabular-nums text-[#17261e] ${
                                    coinAnimating ? "animate-weight-bounce" : ""
                                  }`}
                                >
                                  {(totalGrams / 1000).toFixed(2)} <span className="text-[10px]">kg</span>
                                </div>
                              </div>
                              <div className="rounded-lg bg-white border border-[#d6e0d7] p-2 text-center">
                                <div className="text-[9px] font-mono font-bold text-[#5d6f64]">KOIN</div>
                                <div
                                  className={`text-base font-extrabold font-mono tabular-nums text-[#d97706] ${
                                    coinAnimating ? "animate-coin-pop" : ""
                                  }`}
                                >
                                  +{totalCoinsEarned}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={handleSetor}
                              disabled={!user || totalGrams <= 0}
                              className="w-full py-2 rounded-lg bg-[#1f6f4a] text-white font-bold text-[10px] uppercase tracking-wider cursor-pointer disabled:opacity-40 active:scale-[0.98] flex items-center justify-center gap-1"
                            >
                              <CoinEmblem size={12} />
                              <span>{language === "en" ? "SEND COINS TO WEB" : "KIRIM KOIN KE AKUN"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Tiny QR Scanner */}
                  <div className="flex justify-center mt-1.5">
                    <div className="w-6 h-6 rounded bg-[#111e17] border border-[#8fa096] flex items-center justify-center">
                      <div className="w-2.5 h-2.5 rounded-xs bg-white/85" />
                    </div>
                  </div>
                </div>

                {/* 3. THREE REALISTIC INTAKE HOLES */}
                <div className="px-3.5 pt-1 pb-4">
                  <div className="grid grid-cols-3 gap-2 items-start">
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
                          className={`rounded-lg p-1.5 flex flex-col items-center text-center transition-all ${
                            isRejected
                              ? "bg-red-100 ring-2 ring-red-500 scale-[0.97]"
                              : isHover
                              ? "bg-emerald-50 ring-2 ring-emerald-500 scale-[1.04]"
                              : ""
                          }`}
                        >
                          {isPaperSlot ? (
                            <div
                              data-slot={slot}
                              className={`relative w-full h-14 rounded-lg border-[3px] flex items-center justify-center transition-all overflow-hidden ${
                                isRejected
                                  ? "border-red-500 bg-[#1a0505] shadow-[0_0_12px_rgba(239,68,68,0.6),inset_0_6px_12px_rgba(0,0,0,0.95)]"
                                  : isHover
                                  ? "border-emerald-400 bg-[#051a0f] shadow-[0_0_14px_rgba(52,211,153,0.75),inset_0_6px_12px_rgba(0,0,0,0.95)] scale-105"
                                  : "border-[#34d399]/80 bg-[#07150d] shadow-[0_0_8px_rgba(52,211,153,0.3),inset_0_8px_14px_rgba(0,0,0,0.95)]"
                              }`}
                            >
                              <div
                                data-slot={slot}
                                className="w-4/5 h-2.5 rounded-full bg-black border border-emerald-400/40 pointer-events-none"
                              />
                              {isCrushing && (
                                <div className="absolute inset-x-0 h-0.5 bg-emerald-400 shadow-[0_0_8px_#34d399] animate-scan-beam z-20 pointer-events-none" />
                              )}
                              {isCrushing && (
                                <img
                                  src={getTrashImage(slot)}
                                  alt=""
                                  className="absolute w-9 h-9 object-contain rounded animate-crush-squash z-10 pointer-events-none"
                                />
                              )}
                            </div>
                          ) : (
                            <div
                              data-slot={slot}
                              className={`relative w-14 h-14 rounded-full border-[3px] flex items-center justify-center transition-all overflow-hidden ${
                                isRejected
                                  ? "border-red-500 bg-[#1a0505] shadow-[0_0_12px_rgba(239,68,68,0.6),inset_0_8px_14px_rgba(0,0,0,0.95)]"
                                  : isHover
                                  ? "border-emerald-400 bg-[#051a0f] shadow-[0_0_14px_rgba(52,211,153,0.75),inset_0_8px_14px_rgba(0,0,0,0.95)] scale-105"
                                  : "border-[#34d399]/80 bg-[#07150d] shadow-[0_0_8px_rgba(52,211,153,0.3),inset_0_10px_16px_rgba(0,0,0,0.95)]"
                              }`}
                            >
                              {isCrushing && (
                                <div className="absolute inset-x-0 h-0.5 bg-emerald-400 shadow-[0_0_8px_#34d399] animate-scan-beam z-20 pointer-events-none" />
                              )}
                              {isCrushing && (
                                <img
                                  src={getTrashImage(slot)}
                                  alt=""
                                  className="absolute w-9 h-9 object-contain rounded animate-crush-squash z-10 pointer-events-none"
                                />
                              )}
                            </div>
                          )}

                          <div className="mt-1.5 text-[10px] font-extrabold text-[#17261e]">
                            {getCategoryLabel(slot)}
                          </div>

                          {/* Crusher Gears */}
                          <div className="mt-1 w-full h-5 rounded border border-[#cfd8d0] bg-[#12261b] flex items-center justify-center gap-1 overflow-hidden">
                            <CrusherGear
                              className={`w-3.5 h-3.5 text-emerald-400/80 ${
                                isCrushing ? "animate-crush-spin text-amber-300" : ""
                              }`}
                            />
                            <CrusherGear
                              className={`w-3.5 h-3.5 text-emerald-500/70 ${
                                isCrushing ? "animate-crush-spin-rev text-amber-300" : ""
                              }`}
                            />
                          </div>

                          <div className="w-full mt-1">
                            <div className="w-full h-1 rounded-full bg-[#e3e7e3] overflow-hidden">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  fillPct > 85 ? "bg-red-500" : "bg-[#1f6f4a]"
                                }`}
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. STAINLESS BASE */}
                <div className="h-5 bg-gradient-to-b from-[#d1d5db] to-[#9ca3af] border-t-2 border-[#6b7280]" />
              </div>

              {/* Machine Feet */}
              <div className="mx-8 flex justify-between">
                <div className="w-7 h-2.5 bg-[#374151] rounded-b" />
                <div className="w-7 h-2.5 bg-[#374151] rounded-b" />
              </div>
            </div>

            {/* SCATTERED REAL TRASH UNDER MACHINE */}
            <div
              className={`rounded-2xl border-2 border-dashed border-st-dark/35 bg-[#ede7d7] p-3.5 space-y-1.5 transition ${
                !user ? "opacity-50 pointer-events-none select-none" : ""
              }`}
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setTrayItems((prev) => [...prev.slice(-7), createRandomItem()])}
                  className="px-2.5 py-1 rounded-lg bg-st-primary text-white text-[10px] font-bold border border-st-dark hover:opacity-90 active:scale-95 cursor-pointer"
                >
                  + {language === "en" ? "More Trash" : "Tambah Sampah"}
                </button>
              </div>

              <div className="min-h-[82px] flex flex-wrap items-center justify-around gap-3 py-1">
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
                        className="w-14 h-14 sm:w-16 sm:h-16 object-contain mix-blend-multiply pointer-events-none drop-shadow-sm"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ===== RIGHT COLUMN: RECOIN WEB WALLET & E-WALLET PAYOUT (4 LOGOS 2x2) ===== */}
          <div className="lg:col-span-6 space-y-5">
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

            {/* WEB WALLET CARD */}
            <div
              id="tukar-koin-section"
              className={`rounded-2xl border-2 border-st-dark bg-st-card st-shadow-lg overflow-hidden transition ${
                !user ? "opacity-50 pointer-events-none select-none" : ""
              }`}
            >
              {/* Wallet Header */}
              <div className="px-5 py-4 border-b-2 border-st-dark bg-st-primary text-white flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider opacity-80 block">
                    RECOIN WEB WALLET
                  </span>
                  <h2 className="text-base font-extrabold">
                    {user ? user.fullName : "Tamu"}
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

              <div className="p-5 space-y-4">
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
                            <img
                              src={wallet.logo}
                              alt={wallet.alt}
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

      {/* FLOATING DRAGGED TRASH ITEM */}
      {activeDrag && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2"
          style={{ left: activeDrag.x, top: activeDrag.y }}
        >
          <img
            src={getTrashImage(activeDrag.item.type)}
            alt=""
            className="w-20 h-20 object-contain scale-110 drop-shadow-xl rounded-xl"
          />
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
                {withdrawStep === 1 && `Menghubungkan ke ${withdrawEwallet}...`}
                {withdrawStep === 2 && "Memvalidasi Nomor Tujuan..."}
                {withdrawStep === 3 && "Mengirim Saldo Instan..."}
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

      {/* ===== POPUP: WITHDRAW RECEIPT ===== */}
      {withdrawReceipt && (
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
                  Rp{withdrawReceipt.rupiahReceived.toLocaleString("id-ID")}
                </h2>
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
                    <img
                      src={selectedEwalletObj.logo}
                      alt={selectedEwalletObj.alt}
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
                onClick={() => setWithdrawReceipt(null)}
                className="w-full py-3 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-st-primary border-2 border-st-dark cursor-pointer active:scale-[0.98]"
              >
                {t.btnDone}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
