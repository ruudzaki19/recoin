"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  TRASH_TYPES,
  saveVendingTransaction,
  getActiveUser,
  loginUser,
  logoutUser,
  updateUserProfile,
  UserAccount,
  VendingTransaction,
  MissionCounts,
  COIN_TO_RUPIAH_RATE,
} from "@/lib/storage";
import { useLanguage } from "@/lib/language";
import { CoinEmblem } from "@/components/Emblems";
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
  status: "accepted" | "rejected" | "full";
  time: string;
}

type ScreenTab = "setor" | "log" | "misi" | "iot";

const MAX_BIN_GRAMS = 5000;
const MISSION_TARGET: Record<TrashCategory, number> = { can: 10, snack: 10, paper: 10 };
const MISSION_BONUS_COINS = 50;
const EMPTY_MISSION: MissionCounts = { can: 0, snack: 0, paper: 0 };

function CrusherGear({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 1l1.8 2.8 3.2-.8.4 3.3 3.2.8-1.1 3.1 2.5 2.1-2.5 2.1 1.1 3.1-3.2.8-.4 3.3-3.2-.8L12 23l-1.8-2.8-3.2.8-.4-3.3-3.2-.8 1.1-3.1L3 12l2.5-2.1-1.1-3.1 3.2-.8.4-3.3 3.2.8L12 1zm0 7a4 4 0 100 8 4 4 0 000-8z" />
    </svg>
  );
}

export default function DemoPage() {
  const { language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);

  // RVM SCREEN LOGIN & LOADING STATE
  const [rvmIdentifier, setRvmIdentifier] = useState("");
  const [rvmPassword, setRvmPassword] = useState("");
  const [showRvmPassword, setShowRvmPassword] = useState(false);
  const [rvmLoginError, setRvmLoginError] = useState("");
  const [isConnectingRvm, setIsConnectingRvm] = useState(false);
  const [connectStage, setConnectStage] = useState(1);

  // SCREEN MODE TABS INSIDE RVM TOUCHSCREEN
  const [screenTab, setScreenTab] = useState<ScreenTab>("setor");

  // Initial deterministic tray showing all 7 distinct real-brand trash variants
  const [trayItems, setTrayItems] = useState<TrashItem[]>(() => {
    const initialSpecs: { variant: TrashVariantId; weight: number; rotate: number }[] = [
      { variant: "can-cocacola", weight: 18, rotate: -8 },
      { variant: "snack-bengbeng", weight: 11, rotate: 6 },
      { variant: "paper-box", weight: 20, rotate: -4 },
      { variant: "can-pepsi", weight: 20, rotate: 9 },
      { variant: "snack-oreo", weight: 13, rotate: -9 },
      { variant: "can-sprite", weight: 15, rotate: 5 },
      { variant: "snack-chitato", weight: 14, rotate: -6 },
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

  // SMART DIFFERENTIATOR STATE: COMBO + AI SCANNER + PERSISTENT MISSION
  const [streakCount, setStreakCount] = useState(0);
  const [missionCounts, setMissionCounts] = useState<MissionCounts>(EMPTY_MISSION);
  const [lastScanText, setLastScanText] = useState<string>("");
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
  const [crushingVariant, setCrushingVariant] = useState<TrashVariantId>("can-cocacola");
  const [rejectedSlot, setRejectedSlot] = useState<TrashCategory | null>(null);
  const [coinAnimating, setCoinAnimating] = useState(false);

  // DEPOSIT FLOW
  const [depositStep, setDepositStep] = useState<number>(0);
  const [machineSyncedCoins, setMachineSyncedCoins] = useState<{
    coins: number;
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
        rotate,
        scale,
        floatAlt: id % 2 === 0,
      };
    },
    [language]
  );

  useEffect(() => {
    const sync = () => {
      const active = getActiveUser();
      setUser(active);
      if (active?.missionCounts) {
        setMissionCounts(active.missionCounts);
      } else if (!active) {
        setMissionCounts(EMPTY_MISSION);
      }
    };
    sync();
    window.addEventListener("recoin_user_updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("recoin_user_updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const handleRvmLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setRvmLoginError("");
    if (!rvmIdentifier.trim() || !rvmPassword) {
      setRvmLoginError(
        language === "en"
          ? "Please enter email/phone and password."
          : "Isi email / nomor HP dan kata sandi."
      );
      return;
    }

    const res = loginUser(rvmIdentifier, rvmPassword);
    if (!res.success) {
      setRvmLoginError(res.message);
      return;
    }

    setRvmIdentifier("");
    setRvmPassword("");
    setIsConnectingRvm(true);
    setConnectStage(1);
    setTimeout(() => setConnectStage(2), 650);
    setTimeout(() => {
      setIsConnectingRvm(false);
      setScreenTab("setor");
    }, 1350);
  };

  const handleRvmDisconnect = () => {
    logoutUser();
    setUser(null);
    setBinGrams({ can: 0, snack: 0, paper: 0 });
    setStreakCount(0);
    setLastScanText("");
    setSensorLogs([]);
    setMachineSyncedCoins(null);
    setScreenTab("setor");
  };

  const getRate = (type: TrashCategory) =>
    TRASH_TYPES.find((c) => c.id === type)?.ratePer10GramCoins || 0;

  const multiplier = streakCount >= 5 ? 1.5 : streakCount >= 3 ? 1.2 : 1.0;

  const missionDone =
    missionCounts.can >= MISSION_TARGET.can &&
    missionCounts.snack >= MISSION_TARGET.snack &&
    missionCounts.paper >= MISSION_TARGET.paper;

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
      if (!user || isConnectingRvm) return;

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
          status: "full",
        });
        setTimeout(() => setRejectedSlot(null), 550);
        return;
      }

      const nextStreak = streakCount + 1;
      const nextMult = nextStreak >= 5 ? 1.5 : nextStreak >= 3 ? 1.2 : 1.0;
      const estItemCoins = Math.round(((item.weight / 10) * getRate(targetSlot)) * nextMult);

      setMachineSyncedCoins(null);
      setCrushingSlot(targetSlot);
      setCrushingVariant(item.variant);
      setStreakCount(nextStreak);
      setLastScanText(`${item.code} • ${item.weight}g • +${estItemCoins}🪙`);

      const updatedMission: MissionCounts = {
        ...missionCounts,
        [targetSlot]: Math.min(MISSION_TARGET[targetSlot], (missionCounts[targetSlot] || 0) + 1),
      };
      setMissionCounts(updatedMission);
      updateUserProfile({ missionCounts: updatedMission });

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
        status: "accepted",
      });

      setCoinAnimating(true);
      setTimeout(() => setCoinAnimating(false), 450);
      setTimeout(() => setCrushingSlot(null), 650);
    },
    [
      binGrams,
      createRandomItem,
      isConnectingRvm,
      language,
      missionCounts,
      pushSensorLog,
      storedBinGrams,
      streakCount,
      user,
    ]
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
    if (!user || totalGrams <= 0) return;

    setDepositStep(1);
    setTimeout(() => setDepositStep(2), 420);
    setTimeout(() => setDepositStep(3), 850);
    setTimeout(() => {
      const finalCoins = totalCoinsEarned;
      const hadMissionBonus = missionBonus > 0;

      const now = new Date();
      const formattedDate = now.toLocaleDateString(language === "en" ? "en-US" : "id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const formattedTime =
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }) + " WIB";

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
            createdAt: `${formattedDate} • ${formattedTime}`,
          };
          saveVendingTransaction(tx);
        }
      });

      // Only reset mission counts if the full mission target (10/10/10) was completed & bonus awarded
      if (hadMissionBonus) {
        updateUserProfile({ missionCounts: EMPTY_MISSION });
        setMissionCounts(EMPTY_MISSION);
      }

      setStoredBinGrams((prev) => ({
        can: prev.can + binGrams.can,
        snack: prev.snack + binGrams.snack,
        paper: prev.paper + binGrams.paper,
      }));

      setMachineSyncedCoins({
        coins: finalCoins,
        missionBonus: hadMissionBonus,
      });
      setBinGrams({ can: 0, snack: 0, paper: 0 });
      setStreakCount(0);
      setDepositStep(0);
    }, 1250);
  };

  const handleEmptyBins = () => {
    setStoredBinGrams({ can: 0, snack: 0, paper: 0 });
    setBinPickupNotice(true);
    setTimeout(() => setBinPickupNotice(false), 2000);
  };

  const isMachineReady = Boolean(user && !isConnectingRvm);
  const totalMissionProgress = missionCounts.can + missionCounts.snack + missionCounts.paper;

  return (
    <div className="min-h-screen py-6 sm:py-8 px-3.5 sm:px-6 text-st-text">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* ===== SINGLE CENTERED REALISTIC SMART RVM CABINET ===== */}
        <div id="timbang-section" className="relative mx-auto max-w-[460px] sm:max-w-[500px]">
          {/* 3D Left Side Panel */}
          <div className="hidden sm:block absolute top-3 -left-3.5 bottom-5 w-3.5 rounded-l-xl border-2 border-r-0 border-[#14402c] bg-gradient-to-b from-[#1f6f4a] via-[#1f6f4a] to-[#d97706]" />

          {/* WHITE SMART RVM CABINET */}
          <div className="relative rounded-2xl border-[3px] border-[#b7c2bb] bg-[#f7f7f4] text-[#17261e] shadow-[7px_9px_0px_0px_var(--st-shadow)] overflow-hidden">
            {/* 1. COMPACT LOGO HEADER + SENSOR STATUS (No AI RVM-01 badge) */}
            <div className="bg-white border-b border-[#e5e9e6] px-4 py-2 flex items-center justify-between">
              <div className="w-36 h-9 overflow-hidden flex items-center justify-start">
                <Image
                  src="/logo-recoin.png"
                  alt="RECOIN"
                  width={320}
                  height={320}
                  priority
                  className="w-40 h-40 -ml-5 translate-y-[2%] max-w-none shrink-0 object-contain brightness-95 contrast-115"
                />
              </div>
              <div className="flex items-center gap-2">
                {isMachineReady && multiplier > 1 && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-800">
                    COMBO {multiplier}x
                  </span>
                )}
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    !isMachineReady
                      ? "bg-amber-400 animate-pulse"
                      : rejectedSlot
                      ? "bg-red-500 animate-ping"
                      : crushingSlot
                      ? "bg-amber-400 animate-ping"
                      : "bg-emerald-600 animate-pulse"
                  }`}
                />
              </div>
            </div>

            {/* 2. ALL-IN-ONE RVM TOUCHSCREEN */}
            <div className="px-4 pt-3.5 pb-2">
              <div className="rounded-xl border-[4px] border-[#1f6f4a] bg-[#14402c] p-0.5 shadow">
                <div className="rounded-lg bg-[#eef3ee] overflow-hidden">
                  {isConnectingRvm ? (
                    /* ===== BRIEF LOADING SCREEN AFTER RVM LOGIN ===== */
                    <div className="p-6 min-h-[248px] flex flex-col items-center justify-center text-center space-y-4 bg-[#eef3ee] animate-scale-up">
                      <div className="w-32 h-10 overflow-hidden flex items-center justify-center">
                        <Image
                          src="/logo-recoin.png"
                          alt="RECOIN"
                          width={240}
                          height={240}
                          className="w-32 h-32 max-w-none shrink-0 object-contain"
                        />
                      </div>
                      <div className="w-10 h-10 rounded-full border-[3.5px] border-[#cfe0d3] border-t-[#1f6f4a] animate-spin" />
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-[#14402c]">
                          {connectStage === 1
                            ? language === "en"
                              ? "Connecting to RECOIN Web Account..."
                              : "Menghubungkan ke Akun Web RECOIN..."
                            : language === "en"
                            ? "Syncing Balance & Mission Progress..."
                            : "Menyinkronkan Saldo & Progres Misi..."}
                        </p>
                        <p className="text-[10px] font-mono text-[#5d6f64]">
                          {language === "en" ? "Preparing RVM screen..." : "Menyiapkan layar utama mesin RVM..."}
                        </p>
                      </div>
                      <div className="w-44 h-1.5 rounded-full bg-[#d6e0d7] overflow-hidden">
                        <div
                          className="h-full bg-[#1f6f4a] transition-all duration-500"
                          style={{ width: connectStage === 1 ? "45%" : "95%" }}
                        />
                      </div>
                    </div>
                  ) : !user ? (
                    /* ===== INITIAL RVM WELCOME + LOGIN SCREEN ===== */
                    <div className="p-3.5 sm:p-4 min-h-[248px] flex flex-col justify-center bg-[#eef3ee]">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
                        {/* Left: Logo RECOIN + Short Description */}
                        <div className="sm:col-span-5 flex flex-col items-center sm:items-start text-center sm:text-left space-y-2 sm:border-r sm:border-[#d6e0d7] sm:pr-3">
                          <div className="w-40 h-11 overflow-hidden flex items-center justify-center sm:justify-start">
                            <Image
                              src="/logo-recoin.png"
                              alt="RECOIN Logo"
                              width={320}
                              height={320}
                              className="w-44 h-44 sm:-ml-6 translate-y-[2%] max-w-none shrink-0 object-contain"
                            />
                          </div>
                          <p className="text-[11px] leading-relaxed text-[#3e5246] font-medium">
                            {language === "en"
                              ? "Deposit aluminium cans, food wrappers, and paper to earn coins synced directly to your RECOIN web wallet."
                              : "Setor kaleng, kemasan makanan, dan kertas menjadi koin yang otomatis masuk ke akun web RECOIN Anda."}
                          </p>
                          <div className="text-[10px] font-mono font-bold text-[#1f6f4a] bg-[#dcebd9] px-2 py-0.5 rounded border border-[#7fb58f]/50">
                            1 KOIN = Rp{COIN_TO_RUPIAH_RATE}
                          </div>
                        </div>

                        {/* Right: Login Form */}
                        <div className="sm:col-span-7 bg-white rounded-xl border border-[#d6e0d7] p-3 shadow-xs space-y-2.5">
                          <div>
                            <h2 className="text-xs font-extrabold text-[#17261e]">
                              {language === "en" ? "Sign In to Start" : "Masuk untuk Mulai Setor"}
                            </h2>
                            <p className="text-[10px] text-[#5d6f64]">
                              {language === "en"
                                ? "Use your web Email or Phone Number"
                                : "Gunakan Email atau Nomor HP akun web Anda"}
                            </p>
                          </div>

                          {rvmLoginError && (
                            <div
                              role="alert"
                              className="px-2.5 py-1.5 rounded bg-red-50 border border-red-300 text-red-700 text-[10px] font-semibold"
                            >
                              ⚠️ {rvmLoginError}
                            </div>
                          )}

                          <form onSubmit={handleRvmLogin} className="space-y-2">
                            <div>
                              <label htmlFor="rvm-identifier" className="sr-only">
                                Email atau Nomor HP
                              </label>
                              <input
                                id="rvm-identifier"
                                name="identifier"
                                type="text"
                                required
                                autoComplete="username"
                                spellCheck={false}
                                autoCapitalize="none"
                                placeholder={language === "en" ? "Email or Phone No." : "Email atau No. HP"}
                                value={rvmIdentifier}
                                onChange={(e) => setRvmIdentifier(e.target.value)}
                                className="w-full px-2.5 py-2 rounded-lg border border-[#cfd8d0] bg-[#f7f9f7] text-[#17261e] text-xs outline-none focus:border-[#1f6f4a]"
                              />
                            </div>
                            <div className="relative flex items-center">
                              <label htmlFor="rvm-password" className="sr-only">
                                Kata Sandi
                              </label>
                              <input
                                id="rvm-password"
                                name="password"
                                type={showRvmPassword ? "text" : "password"}
                                required
                                autoComplete="current-password"
                                placeholder={language === "en" ? "Password" : "Kata sandi"}
                                value={rvmPassword}
                                onChange={(e) => setRvmPassword(e.target.value)}
                                className="w-full px-2.5 py-2 pr-8 rounded-lg border border-[#cfd8d0] bg-[#f7f9f7] text-[#17261e] text-xs outline-none focus:border-[#1f6f4a]"
                              />
                              <button
                                type="button"
                                aria-pressed={showRvmPassword}
                                aria-label={showRvmPassword ? "Sembunyikan sandi" : "Lihat sandi"}
                                onClick={() => setShowRvmPassword(!showRvmPassword)}
                                className="absolute right-2 text-xs text-[#5d6f64] cursor-pointer"
                              >
                                {showRvmPassword ? "🙈" : "👁️"}
                              </button>
                            </div>
                            <button
                              type="submit"
                              className="w-full py-2 rounded-lg bg-[#1f6f4a] text-white text-[11px] font-bold uppercase tracking-wider hover:opacity-90 active:scale-[0.98] cursor-pointer"
                            >
                              {language === "en" ? "CONNECT & SIGN IN →" : "MASUK & HUBUNGKAN →"}
                            </button>
                          </form>

                          <div className="text-center text-[10px] text-[#5d6f64] pt-0.5">
                            {language === "en" ? "No account yet?" : "Belum punya akun?"}{" "}
                            <Link href="/register" className="font-bold text-[#d97706] hover:underline">
                              {language === "en" ? "Register" : "Daftar di sini"}
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* ===== CONNECTED MAIN RVM SCREEN (SETOR, LOG, MISI, IOT BIN) ===== */
                    <>
                      {/* Top Web-Synced Account Bar Inside Machine Screen */}
                      <div className="bg-[#1f6f4a] text-white px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[8px] font-mono uppercase tracking-wider opacity-80 block">
                            WEB-SYNCED ACCOUNT
                          </span>
                          <div className="text-xs font-extrabold truncate">{user.fullName}</div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right">
                            <div className="text-sm font-extrabold font-mono text-amber-300 tabular-nums leading-tight">
                              🪙 {(user.coinBalance || 0).toLocaleString("id-ID")}
                            </div>
                            <div className="text-[9px] font-mono text-white/80 tabular-nums">
                              ≈ Rp{((user.coinBalance || 0) * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleRvmDisconnect}
                            title={language === "en" ? "Sign out from RVM" : "Keluar dari RVM"}
                            className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-[9px] font-bold text-white cursor-pointer"
                          >
                            {language === "en" ? "Exit" : "Keluar"}
                          </button>
                        </div>
                      </div>

                      {/* Interactive Touchscreen Tabs */}
                      <div className="bg-[#14402c] px-2.5 py-1.5 grid grid-cols-4 gap-1">
                        {(
                          [
                            { id: "setor", label: "SETOR" },
                            { id: "log", label: `LOG (${sensorLogs.length})` },
                            { id: "misi", label: "MISI" },
                            { id: "iot", label: "IOT BIN" },
                          ] as { id: ScreenTab; label: string }[]
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setScreenTab(tab.id)}
                            className={`py-1 rounded text-[9px] font-mono font-bold cursor-pointer transition ${
                              screenTab === tab.id
                                ? "bg-amber-400 text-[#14402c] font-extrabold"
                                : "bg-white/10 text-white/85 hover:bg-white/20"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {/* Touchscreen Body */}
                      <div className="p-3 min-h-[196px] flex flex-col justify-between">
                        {screenTab === "log" ? (
                          /* TAB 2: REAL-TIME SENSOR AUDIT INSIDE RVM SCREEN */
                          <div className="space-y-2 animate-scale-up">
                            <div className="flex items-center justify-between border-b border-[#d6e0d7] pb-1.5">
                              <div>
                                <span className="text-[8px] font-mono font-bold uppercase tracking-wider text-[#d97706] block">
                                  REAL-TIME SENSOR AUDIT
                                </span>
                                <h2 className="text-xs font-extrabold text-[#17261e]">
                                  {language === "en" ? "Optical & Scale Log" : "Log Sensor Optik & Timbangan"}
                                </h2>
                              </div>
                              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-[#dcebd9] text-[#1f6f4a]">
                                STREAK: {streakCount}
                              </span>
                            </div>

                            {sensorLogs.length === 0 ? (
                              <div className="py-7 text-center text-[10px] font-mono text-[#5d6f64] border-2 border-dashed border-[#cfd8d0] rounded-lg bg-white/60">
                                {language === "en"
                                  ? "Waiting for trash input..."
                                  : "Menunggu sampah dimasukkan ke lubang RVM..."}
                              </div>
                            ) : (
                              <div className="space-y-1.5 max-h-[145px] overflow-y-auto pr-0.5">
                                {sensorLogs.map((log) => (
                                  <div
                                    key={log.id}
                                    className={`px-2.5 py-1.5 rounded-lg border text-[10px] flex items-center justify-between gap-2 ${
                                      log.status === "accepted"
                                        ? "bg-white border-[#d6e0d7]"
                                        : "bg-red-50 border-red-300 text-red-700"
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="font-bold truncate flex items-center gap-1">
                                        <span className="font-mono text-[9px] px-1 py-0.2 rounded bg-[#eef3ee] border border-[#d6e0d7]">
                                          {log.code}
                                        </span>
                                        <span className="truncate">{log.label}</span>
                                      </div>
                                      <div className="text-[9px] font-mono text-[#5d6f64]">
                                        {log.time} • {log.weight}g
                                      </div>
                                    </div>
                                    <div className="shrink-0 font-mono font-extrabold text-right">
                                      {log.status === "accepted" ? (
                                        <span className="text-[#d97706]">+{log.coins} 🪙</span>
                                      ) : log.status === "full" ? (
                                        <span className="text-[9px]">PENUH</span>
                                      ) : (
                                        <span className="text-[9px]">SALAH</span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : screenTab === "misi" ? (
                          /* TAB 3: PERSISTENT ECO-MISSION (10 / 10 / 10) */
                          <div className="space-y-2.5 animate-scale-up">
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-[8px] font-mono font-bold uppercase tracking-wider text-[#1f6f4a] block">
                                  MISI DAUR ULANG
                                </span>
                                <h2 className="text-xs font-extrabold text-[#17261e]">
                                  {language === "en"
                                    ? `Mission Target (+${MISSION_BONUS_COINS} Bonus)`
                                    : `Target Setor (+${MISSION_BONUS_COINS} Koin Bonus)`}
                                </h2>
                              </div>
                              <span
                                className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                                  missionDone
                                    ? "bg-[#dcebd9] border-[#1f6f4a] text-[#1f6f4a]"
                                    : "bg-amber-100 border-amber-300 text-amber-800"
                                }`}
                              >
                                {missionDone ? "✓ TERCAPAI" : "BERJALAN"}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              {(["can", "snack", "paper"] as TrashCategory[]).map((cat) => {
                                const val = Math.min(missionCounts[cat] || 0, MISSION_TARGET[cat]);
                                const tgt = MISSION_TARGET[cat];
                                const pct = Math.round((val / tgt) * 100);
                                const done = val >= tgt;
                                return (
                                  <div
                                    key={cat}
                                    className={`rounded-lg border p-2 text-center space-y-1 ${
                                      done ? "bg-[#dcebd9] border-[#1f6f4a]" : "bg-white border-[#d6e0d7]"
                                    }`}
                                  >
                                    <div className="text-[9px] font-mono font-bold text-[#5d6f64]">
                                      {cat === "can" ? "KALENG" : cat === "snack" ? "KEMASAN" : "KERTAS"}
                                    </div>
                                    <div className="text-sm font-extrabold font-mono text-[#17261e]">
                                      {val} / {tgt}
                                    </div>
                                    <div className="w-full h-1.5 rounded-full bg-[#e3e7e3] overflow-hidden">
                                      <div
                                        className="h-full bg-[#1f6f4a] transition-all duration-300"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="rounded-lg bg-white border border-[#d6e0d7] px-3 py-2 flex items-center justify-between text-[10px] font-mono">
                              <span className="text-[#5d6f64] font-bold">
                                {language === "en" ? "TOTAL PROGRESS" : "TOTAL PROGRES MISI"}
                              </span>
                              <span className="font-extrabold text-[#1f6f4a]">
                                {totalMissionProgress} / 30 ITEM
                              </span>
                            </div>
                          </div>
                        ) : screenTab === "iot" ? (
                          /* TAB 4: IOT BIN TELEMETRY INSIDE RVM SCREEN */
                          <div className="space-y-2 animate-scale-up">
                            <div className="flex items-center justify-between text-[9px] font-mono font-bold text-[#14402c]">
                              <span>TELEMETRI KOMPARTEMEN</span>
                              <span className="text-[#1f6f4a]">MAX 5.0 kg</span>
                            </div>
                            {(["can", "snack", "paper"] as TrashCategory[]).map((slot) => {
                              const currentTotal = storedBinGrams[slot] + binGrams[slot];
                              const pct = Math.min(100, Math.round((currentTotal / MAX_BIN_GRAMS) * 100));
                              return (
                                <div key={slot} className="bg-white rounded-lg border border-[#d6e0d7] px-2.5 py-1.5">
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
                              className="w-full py-2 rounded-lg bg-[#14402c] text-white font-mono font-bold text-[10px] uppercase tracking-wider hover:opacity-90 active:scale-[0.98] cursor-pointer"
                            >
                              {binPickupNotice ? "✓ BIN DIKOSONGKAN PETUGAS" : "SIMULASI PICK-UP PETUGAS"}
                            </button>
                          </div>
                        ) : depositStep > 0 ? (
                          /* TAB 1: DEPOSIT PROCESSING */
                          <div className="my-auto py-6 text-center space-y-2.5 animate-scale-up">
                            <div className="w-8 h-8 mx-auto rounded-full border-[3px] border-[#dcebd9] border-t-[#1f6f4a] animate-spin" />
                            <p className="text-[11px] font-mono font-bold text-[#1f6f4a]">
                              {depositStep === 1 && "Memverifikasi Sensor Optik..."}
                              {depositStep === 2 && "Menghitung Berat & Combo..."}
                              {depositStep === 3 && "Sinkron ke Dompet Web..."}
                            </p>
                          </div>
                        ) : machineSyncedCoins !== null ? (
                          /* TAB 1: DEPOSIT SUCCESS */
                          <div className="my-auto py-4 px-3 text-center space-y-2 bg-white rounded-lg border border-[#1f6f4a] animate-scale-up">
                            <div className="text-[10px] font-mono font-bold text-[#1f6f4a]">
                              ✓ TERKIRIM KE DOMPET WEB
                            </div>
                            <div className="text-2xl font-extrabold font-mono text-[#d97706]">
                              +{machineSyncedCoins.coins} KOIN
                            </div>
                            {machineSyncedCoins.missionBonus && (
                              <div className="text-[10px] font-mono font-bold text-[#1f6f4a]">
                                ★ Termasuk +{MISSION_BONUS_COINS} Bonus Misi!
                              </div>
                            )}
                            <div className="flex items-center justify-center gap-3 pt-1">
                              <button
                                type="button"
                                onClick={() => setMachineSyncedCoins(null)}
                                className="text-[11px] font-bold text-[#1f6f4a] underline cursor-pointer"
                              >
                                Setor Lagi
                              </button>
                              <Link href="/kiosk" className="text-[11px] font-bold text-[#d97706] underline">
                                Cairkan di Kios →
                              </Link>
                            </div>
                          </div>
                        ) : (
                          /* TAB 1: MAIN WEIGHING + AI BADGES + COMBO + MISSION MINI PROGRESS */
                          <div className="space-y-2.5">
                            {/* Feature Status Badges */}
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="px-2 py-0.5 rounded bg-[#dcebd9] border border-[#7fb58f] text-[#14402c] text-[8px] font-mono font-bold">
                                AI OPTICAL SORT
                              </span>
                              <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-800 text-[8px] font-mono font-bold">
                                COMBO {multiplier}x
                              </span>
                              <span className="px-2 py-0.5 rounded bg-white border border-[#d6e0d7] text-[#5d6f64] text-[8px] font-mono font-bold">
                                IOT BIN READY
                              </span>
                              <span className="ml-auto px-2 py-0.5 rounded bg-white border border-[#d6e0d7] text-[#1f6f4a] text-[8px] font-mono font-bold">
                                MISI: {totalMissionProgress}/30
                              </span>
                            </div>

                            {/* Live AI Scan Ticker */}
                            <div
                              className={`rounded-lg px-2.5 py-1.5 text-[10px] font-mono font-bold flex items-center justify-between border ${
                                rejectedSlot
                                  ? "bg-red-50 border-red-300 text-red-700"
                                  : "bg-white border-[#d6e0d7] text-[#14402c]"
                              }`}
                            >
                              <span className="truncate">
                                {lastScanText || "DRAG SAMPAH KE LUBANG SESUAI JENIS"}
                              </span>
                              <span className="shrink-0 ml-1 text-[9px] text-[#5d6f64]">
                                STREAK {streakCount}
                              </span>
                            </div>

                            {/* 3 Telemetry Metrics (BERAT, COMBO, KOIN - No CO2) */}
                            <div className="grid grid-cols-3 gap-2">
                              <div className="rounded-lg bg-white border border-[#d6e0d7] p-2 text-center">
                                <div className="text-[8px] font-mono font-bold text-[#5d6f64]">BERAT</div>
                                <div
                                  className={`text-base font-extrabold font-mono tabular-nums text-[#17261e] ${
                                    coinAnimating ? "animate-weight-bounce" : ""
                                  }`}
                                >
                                  {(totalGrams / 1000).toFixed(2)}
                                  <span className="text-[10px]">kg</span>
                                </div>
                              </div>
                              <div className="rounded-lg bg-white border border-[#d6e0d7] p-2 text-center">
                                <div className="text-[8px] font-mono font-bold text-[#5d6f64]">COMBO</div>
                                <div className="text-base font-extrabold font-mono tabular-nums text-[#1f6f4a]">
                                  {multiplier}x
                                </div>
                              </div>
                              <div className="rounded-lg bg-white border border-[#d6e0d7] p-2 text-center">
                                <div className="text-[8px] font-mono font-bold text-[#5d6f64]">KOIN</div>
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
                              disabled={totalGrams <= 0}
                              className="w-full py-2.5 rounded-lg bg-[#1f6f4a] text-white font-bold text-[11px] uppercase tracking-wider cursor-pointer disabled:opacity-40 active:scale-[0.98] flex items-center justify-center gap-1.5"
                            >
                              <CoinEmblem size={14} />
                              <span>
                                {language === "en" ? "SEND COINS TO WALLET" : "KIRIM KOIN KE AKUN"}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Tiny Optical Lens */}
              <div className="flex justify-center mt-2">
                <div className="w-7 h-7 rounded bg-[#141a17] border border-[#8fa096] flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-xs bg-[#4ca87a]/85 animate-pulse" />
                </div>
              </div>
            </div>

            {/* 3. THREE REALISTIC INTAKE HOLES */}
            <div className={`px-4 pt-1 pb-4 transition-opacity ${!isMachineReady ? "opacity-60" : "opacity-100"}`}>
              <div className="grid grid-cols-3 gap-3 items-start">
                {(["can", "snack", "paper"] as TrashCategory[]).map((slot) => {
                  const isHover = isMachineReady && hoverSlot === slot;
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
                      className={`rounded-xl p-1.5 flex flex-col items-center text-center transition-all ${
                        isRejected
                          ? "bg-red-100 ring-2 ring-red-500 scale-[0.97]"
                          : isHover
                          ? "bg-emerald-50 ring-2 ring-[#2a8c5e] scale-[1.04]"
                          : ""
                      }`}
                    >
                      {isPaperSlot ? (
                        <div
                          data-slot={slot}
                          className={`relative w-full h-16 rounded-lg border-[3px] flex items-center justify-center transition-all overflow-hidden ${
                            isRejected
                              ? "border-red-500 bg-[#1a0505] shadow-[inset_0_6px_12px_rgba(0,0,0,0.95)]"
                              : isHover
                              ? "border-[#2a8c5e] bg-[#0b1f15] shadow-[inset_0_6px_12px_rgba(0,0,0,0.95)] scale-105"
                              : "border-[#2b7a55] bg-[#0c1611] shadow-[inset_0_8px_14px_rgba(0,0,0,0.95)]"
                          }`}
                        >
                          <div
                            data-slot={slot}
                            className="w-4/5 h-3 rounded-full bg-black border border-[#4ca87a]/40 pointer-events-none"
                          />
                          {isCrushing && (
                            <div className="absolute inset-x-0 h-0.5 bg-[#4ca87a] shadow-[0_0_8px_#4ca87a] animate-scan-beam z-20 pointer-events-none" />
                          )}
                          {isCrushing && (
                            <div className="absolute z-10 pointer-events-none animate-crush-squash">
                              <TrashGraphic variant={crushingVariant} className="w-11 h-11" />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div
                          data-slot={slot}
                          className={`relative w-16 h-16 rounded-full border-[3px] flex items-center justify-center transition-all overflow-hidden ${
                            isRejected
                              ? "border-red-500 bg-[#1a0505] shadow-[inset_0_8px_14px_rgba(0,0,0,0.95)]"
                              : isHover
                              ? "border-[#2a8c5e] bg-[#0b1f15] shadow-[inset_0_8px_14px_rgba(0,0,0,0.95)] scale-105"
                              : "border-[#2b7a55] bg-[#0c1611] shadow-[inset_0_10px_16px_rgba(0,0,0,0.95)]"
                          }`}
                        >
                          {isCrushing && (
                            <div className="absolute inset-x-0 h-0.5 bg-[#4ca87a] shadow-[0_0_8px_#4ca87a] animate-scan-beam z-20 pointer-events-none" />
                          )}
                          {isCrushing && (
                            <div className="absolute z-10 pointer-events-none animate-crush-squash">
                              <TrashGraphic variant={crushingVariant} className="w-11 h-11" />
                            </div>
                          )}
                        </div>
                      )}

                      <div className="mt-1.5 text-[10px] font-extrabold text-[#17261e]">
                        {getCategoryLabel(slot)}
                      </div>

                      {/* Crusher Gears */}
                      <div className="mt-1 w-full h-5 rounded border border-[#cfd8d0] bg-[#142019] flex items-center justify-center gap-1.5 overflow-hidden">
                        <CrusherGear
                          className={`w-3.5 h-3.5 text-[#6fa382] ${
                            isCrushing ? "animate-crush-spin text-amber-300" : ""
                          }`}
                        />
                        <CrusherGear
                          className={`w-3.5 h-3.5 text-[#4ca87a] ${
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
          <div className="mx-10 flex justify-between">
            <div className="w-8 h-2.5 bg-[#374151] rounded-b" />
            <div className="w-8 h-2.5 bg-[#374151] rounded-b" />
          </div>
        </div>

        {/* ===== SCATTERED TRANSPARENT ANIMATED TRASH UNDER MACHINE ===== */}
        <div className="max-w-xl mx-auto pt-1 space-y-2">
          <div className="flex items-center justify-between px-1 gap-2">
            <span className="text-[11px] font-mono font-bold text-st-text-muted uppercase tracking-wider">
              {!isMachineReady
                ? language === "en"
                  ? "Sign in on the RVM screen above to start depositing"
                  : "Masuk akun di layar RVM di atas untuk mulai menyetor sampah"
                : language === "en"
                ? "Drag Trash Into Chute"
                : "Seret Sampah Ke Lubang Mesin"}
            </span>
            {isMachineReady && (
              <button
                type="button"
                onClick={() => setTrayItems((prev) => [...prev.slice(-7), createRandomItem()])}
                className="px-3 py-1.5 rounded-lg bg-st-primary text-white text-[10px] font-bold border-2 border-st-dark hover:opacity-90 active:scale-95 cursor-pointer st-shadow-sm shrink-0"
              >
                + {language === "en" ? "More Trash" : "Tambah Sampah"}
              </button>
            )}
          </div>

          <div
            className={`min-h-[98px] flex flex-wrap items-center justify-around gap-3 py-2 transition-opacity ${
              !isMachineReady ? "opacity-45 pointer-events-none select-none" : "opacity-100"
            }`}
          >
            {trayItems.map((item) => {
              const isBeingDragged = activeDrag?.item.id === item.id;
              return (
                <div
                  key={item.id}
                  title={`${item.label} (${item.weight}g)`}
                  onPointerDown={(e) => {
                    if (!isMachineReady) return;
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
                      className="w-16 h-16 sm:w-18 sm:h-18 pointer-events-none drop-shadow-[0_4px_6px_rgba(20,64,44,0.22)]"
                    />
                  </div>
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
          <TrashGraphic
            variant={activeDrag.item.variant}
            className="w-20 h-20 scale-110 drop-shadow-[0_10px_14px_rgba(0,0,0,0.28)]"
          />
        </div>
      )}
    </div>
  );
}
