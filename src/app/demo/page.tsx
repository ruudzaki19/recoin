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
} from "@/lib/storage";
import { useLanguage } from "@/lib/language";
import { CoinEmblem, WalletPayoutEmblem } from "@/components/Emblems";
import {
  TrashCategory,
  TrashVariantId,
  TRASH_VARIANTS,
  TrashGraphic,
} from "@/components/TrashIllustrations";

interface TrashItem {
  id: number;
  variant: TrashVariantId;
  type: TrashCategory;
  code: string;
  label: string;
  weight: number;
  co2PerGram: number;
  rotate: number;
  scale: number;
  floatAlt: boolean;
}

interface SensorLogEntry {
  id: number;
  code: string;
  label: string;
  category: TrashCategory;
  weight: number;
  coins: number;
  co2: number;
  status: "accepted" | "rejected" | "full";
  time: string;
}

type ScreenTab = "setor" | "iot" | "misi";

const MAX_BIN_GRAMS = 5000;
const MISSION_TARGET: Record<TrashCategory, number> = { can: 2, snack: 2, paper: 1 };
const MISSION_BONUS_COINS = 50;

function CrusherGear({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 1l1.8 2.8 3.2-.8.4 3.3 3.2.8-1.1 3.1 2.5 2.1-2.5 2.1 1.1 3.1-3.2.8-.4 3.3-3.2-.8L12 23l-1.8-2.8-3.2.8-.4-3.3-3.2-.8 1.1-3.1L3 12l2.5-2.1-1.1-3.1 3.2-.8.4-3.3 3.2.8L12 1zm0 7a4 4 0 100 8 4 4 0 000-8z" />
    </svg>
  );
}

export default function DemoPage() {
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // SCREEN MODE TABS ON RVM
  const [screenTab, setScreenTab] = useState<ScreenTab>("setor");

  // Initial deterministic tray showing all 7 distinct trash variants (zero hydration mismatch)
  const [trayItems, setTrayItems] = useState<TrashItem[]>(() => {
    const initialSpecs: { variant: TrashVariantId; weight: number; rotate: number }[] = [
      { variant: "can-soda", weight: 18, rotate: -8 },
      { variant: "snack-pouch", weight: 12, rotate: 6 },
      { variant: "paper-box", weight: 22, rotate: -4 },
      { variant: "can-coffee", weight: 24, rotate: 9 },
      { variant: "snack-bar", weight: 10, rotate: -10 },
      { variant: "can-energy", weight: 15, rotate: 5 },
      { variant: "snack-sachet", weight: 7, rotate: -6 },
    ];
    return initialSpecs.map((spec, idx) => {
      const meta = TRASH_VARIANTS.find((v) => v.id === spec.variant)!;
      return {
        id: idx + 1,
        variant: meta.id,
        type: meta.category,
        code: meta.code,
        label: meta.labelId,
        weight: spec.weight,
        co2PerGram: meta.co2PerGram,
        rotate: spec.rotate,
        scale: 1,
        floatAlt: idx % 2 === 1,
      };
    });
  });
  const nextIdRef = useRef(8);
  const logIdRef = useRef(1);

  const [binGrams, setBinGrams] = useState<Record<TrashCategory, number>>({ can: 0, snack: 0, paper: 0 });
  const [storedBinGrams, setStoredBinGrams] = useState<Record<TrashCategory, number>>({
    can: 420,
    snack: 260,
    paper: 540,
  });

  // SMART DIFFERENTIATOR STATE: COMBO + AI SCANNER + MISSION + CO2
  const [streakCount, setStreakCount] = useState(0);
  const [sessionCounts, setSessionCounts] = useState<Record<TrashCategory, number>>({
    can: 0,
    snack: 0,
    paper: 0,
  });
  const [lastScanText, setLastScanText] = useState<string>("");
  const [totalCo2Saved, setTotalCo2Saved] = useState(0);
  const [sensorLogs, setSensorLogs] = useState<SensorLogEntry[]>([]);
  const [binPickupNotice, setBinPickupNotice] = useState(false);

  // POINTER DRAG STATE
  const [activeDrag, setActiveDrag] = useState<{
    item: TrashItem;
    x: number;
    y: number;
  } | null>(null);
  const [hoverSlot, setHoverSlot] = useState<TrashCategory | null>(null);
  const [crushingSlot, setCrushingSlot] = useState<TrashCategory | null>(null);
  const [crushingVariant, setCrushingVariant] = useState<TrashVariantId>("can-soda");
  const [rejectedSlot, setRejectedSlot] = useState<TrashCategory | null>(null);
  const [coinAnimating, setCoinAnimating] = useState(false);

  // DEPOSIT FLOW
  const [depositStep, setDepositStep] = useState<number>(0);
  const [machineSyncedCoins, setMachineSyncedCoins] = useState<{
    coins: number;
    isGuest: boolean;
    missionBonus: boolean;
  } | null>(null);

  const createRandomItem = useCallback(
    (forcedVariant?: TrashVariantId): TrashItem => {
      const meta = forcedVariant
        ? TRASH_VARIANTS.find((v) => v.id === forcedVariant)!
        : TRASH_VARIANTS[Math.floor(Math.random() * TRASH_VARIANTS.length)];
      const [minW, maxW] = meta.weightRange;
      const weight = Math.floor(Math.random() * (maxW - minW + 1)) + minW;
      const rotate = Math.floor(Math.random() * 28) - 14;
      const scale = 0.94 + Math.random() * 0.16;
      const id = nextIdRef.current++;
      return {
        id,
        variant: meta.id,
        type: meta.category,
        code: meta.code,
        label: language === "en" ? meta.labelEn : meta.labelId,
        weight,
        co2PerGram: meta.co2PerGram,
        rotate,
        scale,
        floatAlt: id % 2 === 0,
      };
    },
    [language]
  );

  useEffect(() => {
    const sync = () => {
      setUser(getActiveUser());
      setIsCheckingAuth(false);
    };
    sync();
    window.addEventListener("recoin_user_updated", sync);
    return () => window.removeEventListener("recoin_user_updated", sync);
  }, []);

  const getRate = (type: TrashCategory) =>
    TRASH_TYPES.find((c) => c.id === type)?.ratePer10GramCoins || 0;

  const multiplier = streakCount >= 5 ? 1.5 : streakCount >= 3 ? 1.2 : 1.0;

  const missionDone =
    sessionCounts.can >= MISSION_TARGET.can &&
    sessionCounts.snack >= MISSION_TARGET.snack &&
    sessionCounts.paper >= MISSION_TARGET.paper;

  const canCoins = Math.round((binGrams.can / 10) * getRate("can"));
  const snackCoins = Math.round((binGrams.snack / 10) * getRate("snack"));
  const paperCoins = Math.round((binGrams.paper / 10) * getRate("paper"));
  const baseCoins = canCoins + snackCoins + paperCoins;
  const comboBonusCoins = Math.round(baseCoins * (multiplier - 1));
  const missionBonus = missionDone && baseCoins > 0 ? MISSION_BONUS_COINS : 0;
  const totalGrams = binGrams.can + binGrams.snack + binGrams.paper;
  const totalCoinsEarned = baseCoins + comboBonusCoins + missionBonus;

  const getCategoryLabel = (type: TrashCategory) => {
    if (type === "can") return language === "en" ? "1. CAN" : "1. KALENG";
    if (type === "snack") return language === "en" ? "2. PACK" : "2. KEMASAN";
    return language === "en" ? "3. PAPER" : "3. KERTAS";
  };

  const pushSensorLog = useCallback((entry: Omit<SensorLogEntry, "id" | "time">) => {
    const time = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setSensorLogs((prev) => [{ ...entry, id: logIdRef.current++, time }, ...prev.slice(0, 4)]);
  }, []);

  const handleInsertToSlot = useCallback(
    (item: TrashItem, targetSlot: TrashCategory) => {
      if (item.type !== targetSlot) {
        setRejectedSlot(targetSlot);
        setStreakCount(0);
        setLastScanText(
          language === "en"
            ? `REJECTED: ${item.code} WRONG CHUTE`
            : `DITOLAK: ${item.code} SALAH LUBANG`
        );
        pushSensorLog({
          code: item.code,
          label: item.label,
          category: item.type,
          weight: item.weight,
          coins: 0,
          co2: 0,
          status: "rejected",
        });
        setTimeout(() => setRejectedSlot(null), 550);
        return;
      }

      if (storedBinGrams[targetSlot] + binGrams[targetSlot] + item.weight > MAX_BIN_GRAMS) {
        setRejectedSlot(targetSlot);
        setLastScanText(
          language === "en" ? `BIN FULL: ${targetSlot.toUpperCase()}` : `BIN PENUH: ${targetSlot.toUpperCase()}`
        );
        pushSensorLog({
          code: item.code,
          label: item.label,
          category: item.type,
          weight: item.weight,
          coins: 0,
          co2: 0,
          status: "full",
        });
        setTimeout(() => setRejectedSlot(null), 550);
        return;
      }

      const nextStreak = streakCount + 1;
      const nextMult = nextStreak >= 5 ? 1.5 : nextStreak >= 3 ? 1.2 : 1.0;
      const estItemCoins = Math.round(((item.weight / 10) * getRate(targetSlot)) * nextMult);
      const co2Saved = Math.round(item.weight * item.co2PerGram);

      setMachineSyncedCoins(null);
      setCrushingSlot(targetSlot);
      setCrushingVariant(item.variant);
      setStreakCount(nextStreak);
      setTotalCo2Saved((prev) => prev + co2Saved);
      setLastScanText(`${item.code} • ${item.weight}g • +${estItemCoins}🪙`);

      setSessionCounts((prev) => ({
        ...prev,
        [targetSlot]: prev[targetSlot] + 1,
      }));

      setTrayItems((prev) => {
        const remaining = prev.filter((i) => i.id !== item.id);
        return remaining.length < 5 ? [...remaining, createRandomItem()] : remaining;
      });

      setBinGrams((prev) => ({
        ...prev,
        [targetSlot]: prev[targetSlot] + item.weight,
      }));

      pushSensorLog({
        code: item.code,
        label: item.label,
        category: item.type,
        weight: item.weight,
        coins: estItemCoins,
        co2: co2Saved,
        status: "accepted",
      });

      setCoinAnimating(true);
      setTimeout(() => setCoinAnimating(false), 450);
      setTimeout(() => setCrushingSlot(null), 650);
    },
    [binGrams, createRandomItem, language, pushSensorLog, storedBinGrams, streakCount]
  );

  // Global Pointer Move & Up listeners for smooth dragging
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

  // SEND COINS FROM RVM MACHINE TO WEB ACCOUNT
  const handleSetor = () => {
    if (totalGrams <= 0) return;

    setDepositStep(1);
    setTimeout(() => setDepositStep(2), 420);
    setTimeout(() => setDepositStep(3), 850);
    setTimeout(() => {
      const finalCoins = totalCoinsEarned;
      const hadMissionBonus = missionBonus > 0;

      if (user) {
        const now = new Date();
        const formattedDate = now.toLocaleDateString(language === "en" ? "en-US" : "id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });

        (["can", "snack", "paper"] as TrashCategory[]).forEach((cat, idx) => {
          const g = binGrams[cat];
          if (g > 0) {
            const catBase = Math.round((g / 10) * getRate(cat));
            const catBonus = Math.round(catBase * (multiplier - 1));
            const extraMission = idx === 0 && hadMissionBonus ? MISSION_BONUS_COINS : 0;
            const catInfo = TRASH_TYPES.find((x) => x.id === cat)!;
            const tx: VendingTransaction = {
              id: "REC-" + Date.now().toString(36).toUpperCase() + "-" + cat.toUpperCase(),
              userId: user.id,
              userName: user.fullName,
              userEmail: user.email,
              trashType: catInfo.name,
              weightGram: g,
              earnedCoins: catBase + catBonus + extraMission,
              createdAt: formattedDate,
            };
            saveVendingTransaction(tx);
          }
        });
      }

      setStoredBinGrams((prev) => ({
        can: prev.can + binGrams.can,
        snack: prev.snack + binGrams.snack,
        paper: prev.paper + binGrams.paper,
      }));

      setMachineSyncedCoins({
        coins: finalCoins,
        isGuest: !user,
        missionBonus: hadMissionBonus,
      });
      setBinGrams({ can: 0, snack: 0, paper: 0 });
      setSessionCounts({ can: 0, snack: 0, paper: 0 });
      setStreakCount(0);
      setDepositStep(0);
    }, 1250);
  };

  const handleEmptyBins = () => {
    setStoredBinGrams({ can: 0, snack: 0, paper: 0 });
    setBinPickupNotice(true);
    setTimeout(() => setBinPickupNotice(false), 2000);
  };

  return (
    <div className="min-h-screen py-6 sm:py-8 px-3.5 sm:px-6 text-st-text">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ===== LEFT COLUMN: SMART RVM MACHINE + TRANSPARENT ANIMATED TRASH ===== */}
          <div className="lg:col-span-6 space-y-4">
            <div id="timbang-section" className="relative mx-auto max-w-[355px]">
              {/* 3D Left Side Panel */}
              <div className="hidden sm:block absolute top-3 -left-3 bottom-5 w-3 rounded-l-xl border-2 border-r-0 border-[#14402c] bg-gradient-to-b from-[#1f6f4a] via-[#1f6f4a] to-[#d97706]" />

              {/* SLIM WHITE SMART RVM CABINET */}
              <div className="relative rounded-2xl border-[3px] border-[#b7c2bb] bg-[#f7f7f4] text-[#17261e] shadow-[6px_8px_0px_0px_var(--st-shadow)] overflow-hidden">
                {/* 1. COMPACT LOGO HEADER + SENSOR STATUS */}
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
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-[#eef3ee] border border-[#d6e0d7] text-[#1f6f4a]">
                      {multiplier > 1 ? `COMBO ${multiplier}x` : "AI RVM-01"}
                    </span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        rejectedSlot
                          ? "bg-red-500 animate-ping"
                          : crushingSlot
                          ? "bg-amber-400 animate-ping"
                          : "bg-emerald-500 animate-pulse"
                      }`}
                    />
                  </div>
                </div>

                {/* 2. SMART TOUCHSCREEN WITH 3 INTERACTIVE MODES */}
                <div className="px-4 pt-3 pb-1.5">
                  <div className="rounded-xl border-[4px] border-[#1f6f4a] bg-[#14402c] p-0.5 shadow">
                    <div className="rounded-lg bg-[#eef3ee] overflow-hidden">
                      {/* Connected Session Strip + Screen Tabs */}
                      <div className="bg-[#1f6f4a] text-white px-2.5 py-1.5 flex items-center justify-between gap-2 text-[9px] font-mono font-bold">
                        <span className="truncate max-w-[125px]">
                          {user ? `SYNC: ${user.fullName.toUpperCase()}` : "MODE: DEMO TAMU"}
                        </span>
                        <div className="flex items-center gap-1">
                          {(
                            [
                              { id: "setor", label: "SETOR" },
                              { id: "iot", label: "IOT BIN" },
                              { id: "misi", label: "MISI" },
                            ] as { id: ScreenTab; label: string }[]
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setScreenTab(tab.id)}
                              className={`px-1.5 py-0.5 rounded text-[8px] cursor-pointer transition ${
                                screenTab === tab.id
                                  ? "bg-amber-400 text-[#14402c] font-extrabold"
                                  : "bg-white/15 text-white/85 hover:bg-white/25"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Screen Body */}
                      <div className="p-2.5">
                        {screenTab === "iot" ? (
                          /* TAB 2: IOT BIN TELEMETRY */
                          <div className="space-y-2 animate-scale-up">
                            <div className="flex items-center justify-between text-[9px] font-mono font-bold text-[#14402c]">
                              <span>TELEMETRI KOMPARTEMEN</span>
                              <span className="text-emerald-700">MAX 5.0 kg</span>
                            </div>
                            {(["can", "snack", "paper"] as TrashCategory[]).map((slot) => {
                              const currentTotal = storedBinGrams[slot] + binGrams[slot];
                              const pct = Math.min(100, Math.round((currentTotal / MAX_BIN_GRAMS) * 100));
                              return (
                                <div key={slot} className="bg-white rounded border border-[#d6e0d7] px-2 py-1">
                                  <div className="flex justify-between text-[9px] font-mono font-bold">
                                    <span>{getCategoryLabel(slot)}</span>
                                    <span className={pct > 80 ? "text-red-600" : "text-[#1f6f4a]"}>
                                      {currentTotal}g ({pct}%)
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 rounded-full bg-[#e3e7e3] mt-1 overflow-hidden">
                                    <div
                                      className={`h-full transition-all duration-300 ${
                                        pct > 80 ? "bg-red-500" : "bg-[#1f6f4a]"
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                            <button
                              type="button"
                              onClick={handleEmptyBins}
                              className="w-full py-1.5 rounded bg-[#14402c] text-white font-mono font-bold text-[9px] uppercase tracking-wider hover:opacity-90 active:scale-[0.98] cursor-pointer"
                            >
                              {binPickupNotice
                                ? "✓ BIN DIKOSONGKAN PETUGAS"
                                : "SIMULASI PICK-UP PETUGAS"}
                            </button>
                          </div>
                        ) : screenTab === "misi" ? (
                          /* TAB 3: DAILY MISSION & CO2 IMPACT */
                          <div className="space-y-2 animate-scale-up">
                            <div className="flex items-center justify-between text-[9px] font-mono font-bold text-[#14402c]">
                              <span>MISI HARIAN (+{MISSION_BONUS_COINS} KOIN)</span>
                              <span className={missionDone ? "text-emerald-700" : "text-[#d97706]"}>
                                {missionDone ? "TERCAPAI!" : "AKTIF"}
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(["can", "snack", "paper"] as TrashCategory[]).map((cat) => {
                                const done = sessionCounts[cat] >= MISSION_TARGET[cat];
                                return (
                                  <div
                                    key={cat}
                                    className={`rounded border p-1.5 text-center ${
                                      done
                                        ? "bg-[#dcebd9] border-[#1f6f4a]"
                                        : "bg-white border-[#d6e0d7]"
                                    }`}
                                  >
                                    <div className="text-[8px] font-mono font-bold text-[#5d6f64]">
                                      {cat === "can" ? "KALENG" : cat === "snack" ? "KEMASAN" : "KERTAS"}
                                    </div>
                                    <div className="text-xs font-extrabold font-mono text-[#17261e]">
                                      {Math.min(sessionCounts[cat], MISSION_TARGET[cat])}/{MISSION_TARGET[cat]}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                            <div className="rounded bg-white border border-[#d6e0d7] px-2.5 py-1.5 flex items-center justify-between text-[10px] font-mono">
                              <span className="text-[#5d6f64] font-bold">JEJAK CO₂ DIHEMAT</span>
                              <span className="font-extrabold text-[#1f6f4a]">{totalCo2Saved} g</span>
                            </div>
                          </div>
                        ) : depositStep > 0 ? (
                          /* TAB 1: DEPOSIT PROCESSING */
                          <div className="py-5 text-center space-y-2 animate-scale-up">
                            <div className="w-7 h-7 mx-auto rounded-full border-[3px] border-[#dcebd9] border-t-[#1f6f4a] animate-spin" />
                            <p className="text-[10px] font-mono font-bold text-[#1f6f4a]">
                              {depositStep === 1 && "Memverifikasi Sensor Optik..."}
                              {depositStep === 2 && "Menghitung Berat & Combo..."}
                              {depositStep === 3 &&
                                (user ? "Sinkron ke Dompet Web..." : "Menyelesaikan Sesi Demo...")}
                            </p>
                          </div>
                        ) : machineSyncedCoins !== null ? (
                          /* TAB 1: DEPOSIT SUCCESS */
                          <div className="py-2.5 px-2 text-center space-y-1.5 bg-white rounded-lg border border-[#1f6f4a] animate-scale-up">
                            <div className="text-[10px] font-mono font-bold text-[#1f6f4a]">
                              {machineSyncedCoins.isGuest
                                ? "✓ SIMULASI DEMO SELESAI"
                                : "✓ TERKIRIM KE DOMPET WEB"}
                            </div>
                            <div className="text-xl font-extrabold font-mono text-[#d97706]">
                              +{machineSyncedCoins.coins} KOIN
                            </div>
                            {machineSyncedCoins.missionBonus && (
                              <div className="text-[9px] font-mono font-bold text-emerald-700">
                                ★ Termasuk +{MISSION_BONUS_COINS} Bonus Misi!
                              </div>
                            )}
                            <div className="flex items-center justify-center gap-3 pt-0.5">
                              <button
                                type="button"
                                onClick={() => setMachineSyncedCoins(null)}
                                className="text-[10px] font-bold text-[#1f6f4a] underline cursor-pointer"
                              >
                                Setor Lagi
                              </button>
                              {machineSyncedCoins.isGuest ? (
                                <Link href="/login" className="text-[10px] font-bold text-[#d97706] underline">
                                  Masuk Akun →
                                </Link>
                              ) : (
                                <Link href="/kiosk" className="text-[10px] font-bold text-[#d97706] underline">
                                  Cairkan E-Wallet →
                                </Link>
                              )}
                            </div>
                          </div>
                        ) : (
                          /* TAB 1: LIVE WEIGHING & AI SCANNER */
                          <div className="space-y-2">
                            {/* Live AI Scan Ticker */}
                            <div
                              className={`rounded px-2 py-1 text-[9px] font-mono font-bold flex items-center justify-between border ${
                                rejectedSlot
                                  ? "bg-red-50 border-red-300 text-red-700"
                                  : "bg-white border-[#d6e0d7] text-[#14402c]"
                              }`}
                            >
                              <span className="truncate">
                                {lastScanText || "DRAG SAMPAH KE LUBANG SESUAI JENIS"}
                              </span>
                              {multiplier > 1 && (
                                <span className="shrink-0 ml-1 px-1 rounded bg-amber-100 text-amber-800">
                                  {multiplier}x
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-3 gap-1.5">
                              <div className="rounded-lg bg-white border border-[#d6e0d7] p-1.5 text-center">
                                <div className="text-[8px] font-mono font-bold text-[#5d6f64]">BERAT</div>
                                <div
                                  className={`text-sm font-extrabold font-mono tabular-nums text-[#17261e] ${
                                    coinAnimating ? "animate-weight-bounce" : ""
                                  }`}
                                >
                                  {(totalGrams / 1000).toFixed(2)}
                                  <span className="text-[9px]">kg</span>
                                </div>
                              </div>
                              <div className="rounded-lg bg-white border border-[#d6e0d7] p-1.5 text-center">
                                <div className="text-[8px] font-mono font-bold text-[#5d6f64]">KOIN</div>
                                <div
                                  className={`text-sm font-extrabold font-mono tabular-nums text-[#d97706] ${
                                    coinAnimating ? "animate-coin-pop" : ""
                                  }`}
                                >
                                  +{totalCoinsEarned}
                                </div>
                              </div>
                              <div className="rounded-lg bg-white border border-[#d6e0d7] p-1.5 text-center">
                                <div className="text-[8px] font-mono font-bold text-[#5d6f64]">CO₂</div>
                                <div className="text-sm font-extrabold font-mono tabular-nums text-[#1f6f4a]">
                                  -{totalCo2Saved}
                                  <span className="text-[9px]">g</span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={handleSetor}
                              disabled={totalGrams <= 0}
                              className="w-full py-2 rounded-lg bg-[#1f6f4a] text-white font-bold text-[10px] uppercase tracking-wider cursor-pointer disabled:opacity-40 active:scale-[0.98] flex items-center justify-center gap-1"
                            >
                              <CoinEmblem size={12} />
                              <span>
                                {user
                                  ? language === "en"
                                    ? "SEND COINS TO WALLET"
                                    : "KIRIM KOIN KE AKUN"
                                  : language === "en"
                                  ? "FINISH DEMO DEPOSIT"
                                  : "SELESAIKAN SETOR DEMO"}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Tiny QR Optical Lens */}
                  <div className="flex justify-center mt-1.5">
                    <div className="w-6 h-6 rounded bg-[#111e17] border border-[#8fa096] flex items-center justify-center">
                      <div className="w-2.5 h-2.5 rounded-xs bg-emerald-300/85 animate-pulse" />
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
                                <div className="absolute z-10 pointer-events-none animate-crush-squash">
                                  <TrashGraphic variant={crushingVariant} className="w-10 h-10" />
                                </div>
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
                                <div className="absolute z-10 pointer-events-none animate-crush-squash">
                                  <TrashGraphic variant={crushingVariant} className="w-10 h-10" />
                                </div>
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

            {/* SCATTERED TRANSPARENT ANIMATED TRASH UNDER MACHINE (NO WHITE BOX!) */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-mono font-bold text-st-text-muted uppercase tracking-wider">
                  {language === "en" ? "Drag Trash Into Chute" : "Seret Sampah Ke Lubang Mesin"}
                </span>
                <button
                  type="button"
                  onClick={() => setTrayItems((prev) => [...prev.slice(-7), createRandomItem()])}
                  className="px-2.5 py-1 rounded-lg bg-st-primary text-white text-[10px] font-bold border-2 border-st-dark hover:opacity-90 active:scale-95 cursor-pointer st-shadow-sm"
                >
                  + {language === "en" ? "More Trash" : "Tambah Sampah"}
                </button>
              </div>

              <div className="min-h-[96px] flex flex-wrap items-center justify-around gap-3 py-2">
                {trayItems.map((item) => {
                  const isBeingDragged = activeDrag?.item.id === item.id;
                  return (
                    <div
                      key={item.id}
                      title={`${item.label} (${item.weight}g)`}
                      onPointerDown={(e) => {
                        if (e.button !== 0 && e.pointerType === "mouse") return;
                        e.preventDefault();
                        setActiveDrag({ item, x: e.clientX, y: e.clientY });
                      }}
                      style={{
                        transform: `rotate(${item.rotate}deg) scale(${item.scale})`,
                      }}
                      className={`drag-trash-item transition-transform hover:scale-115 ${
                        isBeingDragged ? "opacity-20" : "opacity-100"
                      }`}
                    >
                      <div className={item.floatAlt ? "animate-trash-float-alt" : "animate-trash-float"}>
                        <TrashGraphic
                          variant={item.variant}
                          className="w-15 h-15 sm:w-16 sm:h-16 pointer-events-none drop-shadow-[0_4px_6px_rgba(20,64,44,0.22)]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ===== RIGHT COLUMN: SYNC WALLET + AI SENSOR LOG + GO TO KIOSK ===== */}
          <div className="lg:col-span-6 space-y-5">
            {/* Account Sync / Guest Banner */}
            <div className="rounded-2xl border-2 border-st-dark bg-st-card st-shadow overflow-hidden">
              <div className="px-5 py-4 border-b-2 border-st-dark bg-st-primary text-white flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider opacity-80 block">
                    {user ? "WEB-SYNCED ACCOUNT" : "DEMO SIMULATION MODE"}
                  </span>
                  <h2 className="text-base font-extrabold">
                    {isCheckingAuth ? "..." : user ? user.fullName : "Mode Tamu (Demo)"}
                  </h2>
                </div>
                {user ? (
                  <div className="text-right">
                    <div className="text-xl font-extrabold font-mono text-amber-300 tabular-nums">
                      🪙 {(user.coinBalance || 0).toLocaleString("id-ID")}
                    </div>
                    <div className="text-[10px] font-mono text-white/80 tabular-nums">
                      ≈ Rp{((user.coinBalance || 0) * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")}
                    </div>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="px-3.5 py-2 rounded-lg bg-st-amber text-white text-xs font-bold border border-amber-700 hover:opacity-90 active:scale-95"
                  >
                    {t.navLogin}
                  </Link>
                )}
              </div>

              <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg bg-st-pale border border-st-primary/30 text-st-primary text-[10px] font-mono font-bold">
                    AI OPTICAL SORT
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-st-amber-light border border-st-amber/30 text-st-amber text-[10px] font-mono font-bold">
                    COMBO {multiplier}x
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-st-cream border border-st-border-muted text-st-text-muted text-[10px] font-mono font-bold">
                    IOT BIN READY
                  </span>
                </div>

                <Link
                  href="/kiosk"
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-st-amber text-white font-bold text-xs uppercase tracking-wider border-2 border-amber-700 flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98]"
                >
                  <WalletPayoutEmblem size={15} />
                  <span>{language === "en" ? "Redeem at Kiosk →" : "Tukar E-Wallet di Kios →"}</span>
                </Link>
              </div>
            </div>

            {/* LIVE AI SENSOR TELEMETRY LOG */}
            <div className="rounded-2xl border-2 border-st-dark bg-st-card p-5 st-shadow space-y-3">
              <div className="flex items-center justify-between border-b border-st-border-muted pb-2.5">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-st-amber block">
                    REAL-TIME SENSOR AUDIT
                  </span>
                  <h3 className="text-sm font-extrabold">
                    {language === "en" ? "Optical & Load-Cell Feed" : "Log Sensor Optik & Timbangan"}
                  </h3>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-st-pale text-st-primary">
                  STREAK: {streakCount}
                </span>
              </div>

              {sensorLogs.length === 0 ? (
                <div className="py-6 text-center text-xs font-mono text-st-text-muted border-2 border-dashed border-st-border-muted rounded-xl">
                  {language === "en"
                    ? "Waiting for trash input on RVM chutes..."
                    : "Menunggu sampah dimasukkan ke lubang RVM..."}
                </div>
              ) : (
                <div className="space-y-2">
                  {sensorLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 animate-scale-up ${
                        log.status === "accepted"
                          ? "bg-st-cream border-st-border-muted"
                          : "bg-red-500/10 border-red-400/50 text-red-600"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate flex items-center gap-1.5">
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-st-card border border-st-border-muted">
                            {log.code}
                          </span>
                          <span className="truncate">{log.label}</span>
                        </div>
                        <div className="text-[10px] font-mono text-st-text-muted mt-0.5">
                          {log.time} • {log.weight}g{" "}
                          {log.status === "accepted" ? `• -${log.co2}g CO₂` : ""}
                        </div>
                      </div>
                      <div className="shrink-0 font-mono font-extrabold text-right">
                        {log.status === "accepted" ? (
                          <span className="text-st-amber">+{log.coins} 🪙</span>
                        ) : log.status === "full" ? (
                          <span className="text-[10px]">BIN PENUH</span>
                        ) : (
                          <span className="text-[10px]">SALAH SLOT</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* DAILY MISSION CARD */}
            <div className="rounded-2xl border-2 border-st-dark bg-st-card p-5 st-shadow space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-st-primary block">
                    GAMIFIKASI ECO-MISSION
                  </span>
                  <h3 className="text-sm font-extrabold">
                    {language === "en"
                      ? `Daily Target (+${MISSION_BONUS_COINS} Bonus Coins)`
                      : `Target Setor Harian (+${MISSION_BONUS_COINS} Koin Bonus)`}
                  </h3>
                </div>
                <span
                  className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg border ${
                    missionDone
                      ? "bg-st-pale border-st-primary text-st-primary"
                      : "bg-st-amber-light border-st-amber/40 text-st-amber"
                  }`}
                >
                  {missionDone ? "✓ BONUS SIAP" : "BERJALAN"}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {(["can", "snack", "paper"] as TrashCategory[]).map((cat) => {
                  const val = Math.min(sessionCounts[cat], MISSION_TARGET[cat]);
                  const tgt = MISSION_TARGET[cat];
                  const pct = Math.round((val / tgt) * 100);
                  return (
                    <div
                      key={cat}
                      className="p-2.5 rounded-xl border border-st-border-muted bg-st-cream text-center space-y-1.5"
                    >
                      <div className="text-[10px] font-mono font-bold text-st-text-muted">
                        {cat === "can" ? "KALENG" : cat === "snack" ? "KEMASAN" : "KERTAS"}
                      </div>
                      <div className="text-sm font-extrabold font-mono">
                        {val} / {tgt}
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-st-border-muted overflow-hidden">
                        <div
                          className="h-full bg-st-primary transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FLOATING DRAGGED TRASH ITEM (100% TRANSPARENT, NO BACKGROUND BOX) */}
      {activeDrag && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2"
          style={{ left: activeDrag.x, top: activeDrag.y }}
        >
          <TrashGraphic
            variant={activeDrag.item.variant}
            className="w-20 h-20 scale-110 drop-shadow-[0_10px_14px_rgba(0,0,0,0.28)]"
          />
        </div>
      )}
    </div>
  );
}
