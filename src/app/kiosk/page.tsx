"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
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
  CanEmblem,
  SnackEmblem,
  PaperEmblem,
  ScaleEmblem,
  CoinEmblem,
  WalletPayoutEmblem,
} from "@/components/Emblems";

type TrashCategory = "can" | "snack" | "paper";

interface TrashItem {
  id: number;
  type: TrashCategory;
  name: string;
  weight: number;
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

const SAMPLE_ITEMS: { type: TrashCategory; nameId: string; nameEn: string; minW: number; maxW: number }[] = [
  { type: "can", nameId: "Kaleng Soda", nameEn: "Soda Can", minW: 14, maxW: 20 },
  { type: "can", nameId: "Kaleng Kopi", nameEn: "Coffee Can", minW: 18, maxW: 26 },
  { type: "snack", nameId: "Bungkus Snack", nameEn: "Snack Pack", minW: 5, maxW: 10 },
  { type: "snack", nameId: "Kemasan Biskuit", nameEn: "Biscuit Pouch", minW: 8, maxW: 14 },
  { type: "paper", nameId: "Kardus Lipat", nameEn: "Cardboard", minW: 12, maxW: 24 },
  { type: "paper", nameId: "Kertas HVS", nameEn: "Scrap Paper", minW: 8, maxW: 16 },
];

const EWALLET_OPTIONS = [
  { id: "GoPay", logo: "/ewallet-gopay.png", alt: "GoPay" },
  { id: "OVO", logo: "/ewallet-ovo.png", alt: "OVO" },
  { id: "DANA", logo: "/ewallet-dana.png", alt: "DANA" },
];

export default function KioskPage() {
  const router = useRouter();
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // VENDING MACHINE STATE
  const [trayItems, setTrayItems] = useState<TrashItem[]>([]);
  const nextIdRef = useRef(1);
  const [binGrams, setBinGrams] = useState<Record<TrashCategory, number>>({ can: 0, snack: 0, paper: 0 });
  const [draggedItem, setDraggedItem] = useState<TrashItem | null>(null);
  const [hoverSlot, setHoverSlot] = useState<TrashCategory | null>(null);
  const [scanningSlot, setScanningSlot] = useState<TrashCategory | null>(null);
  const [lcdMessage, setLcdMessage] = useState<{ text: string; tone: "idle" | "ok" | "warn" }>({
    text: "READY • SILAKAN MASUKKAN SAMPAH",
    tone: "idle",
  });
  const [coinAnimating, setCoinAnimating] = useState(false);

  // DEPOSIT PROCESSING MODAL STATE
  const [depositStep, setDepositStep] = useState<number>(0); // 0 = idle, 1..3 = loading steps
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<DepositReceiptSummary | null>(null);

  // WITHDRAW STATE
  const [coinInput, setCoinInput] = useState<string>("500");
  const [withdrawEwallet, setWithdrawEwallet] = useState<string>("GoPay");
  const [withdrawPhone, setWithdrawPhone] = useState<string>("");
  const [withdrawStep, setWithdrawStep] = useState<number>(0); // 0 = idle, 1..3 = loading steps
  const [showWithdrawReceipt, setShowWithdrawReceipt] = useState(false);
  const [withdrawReceiptData, setWithdrawReceiptData] = useState<RedeemTransaction | null>(null);
  const [withdrawError, setWithdrawError] = useState<string>("");

  const createRandomItem = useCallback((forcedType?: TrashCategory): TrashItem => {
    const pool = forcedType ? SAMPLE_ITEMS.filter((s) => s.type === forcedType) : SAMPLE_ITEMS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const weight = Math.floor(Math.random() * (picked.maxW - picked.minW + 1)) + picked.minW;
    const id = nextIdRef.current++;
    return {
      id,
      type: picked.type,
      name: language === "en" ? picked.nameEn : picked.nameId,
      weight,
    };
  }, [language]);

  // Initial mixed items in tray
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
    if (type === "can") return language === "en" ? "Can" : "Kaleng";
    if (type === "snack") return language === "en" ? "Packaging" : "Kemasan";
    return language === "en" ? "Paper" : "Kertas";
  };

  const renderEmblem = (type: TrashCategory, size = 24, className = "") => {
    if (type === "can") return <CanEmblem size={size} className={className} />;
    if (type === "snack") return <SnackEmblem size={size} className={className} />;
    return <PaperEmblem size={size} className={className} />;
  };

  // Handle item inserted into a machine slot
  const handleInsertToSlot = useCallback(
    (item: TrashItem, targetSlot: TrashCategory) => {
      if (!user) return;

      if (item.type !== targetSlot) {
        setLcdMessage({
          text:
            language === "en"
              ? `SENSOR ALERT: ${item.name} belongs in ${getCategoryLabel(item.type)} slot!`
              : `SENSOR: ${item.name} harus ke Slot ${getCategoryLabel(item.type)}!`,
          tone: "warn",
        });
        return;
      }

      // Accept item into slot
      setScanningSlot(targetSlot);
      setTrayItems((prev) => {
        const remaining = prev.filter((i) => i.id !== item.id);
        return remaining.length < 3 ? [...remaining, createRandomItem()] : remaining;
      });

      const earnedForItem = Math.round((item.weight / 10) * getRate(targetSlot));
      setBinGrams((prev) => ({
        ...prev,
        [targetSlot]: prev[targetSlot] + item.weight,
      }));

      setLcdMessage({
        text: `DETECTED: ${item.name.toUpperCase()} • +${item.weight}g • +${earnedForItem} KOIN`,
        tone: "ok",
      });

      setCoinAnimating(true);
      setTimeout(() => setCoinAnimating(false), 450);
      setTimeout(() => setScanningSlot(null), 550);
    },
    [user, language, createRandomItem]
  );

  // Totals across 3 compartments
  const canCoins = Math.round((binGrams.can / 10) * getRate("can"));
  const snackCoins = Math.round((binGrams.snack / 10) * getRate("snack"));
  const paperCoins = Math.round((binGrams.paper / 10) * getRate("paper"));
  const totalGrams = binGrams.can + binGrams.snack + binGrams.paper;
  const totalCoinsEarned = canCoins + snackCoins + paperCoins;

  const numericCoinWithdraw = parseInt(coinInput, 10) || 0;
  const rupiahEstimated = numericCoinWithdraw * COIN_TO_RUPIAH_RATE;

  // STEP 2: CONVERT WASTE TO COINS (Professional loading sequence)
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

  // STEP 3: WITHDRAW TO E-WALLET (Professional loading sequence)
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
    <div className="min-h-screen py-8 sm:py-10 px-3.5 sm:px-6 bg-st-cream text-st-text">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header + Business Flow Stepper */}
        <div className="text-center space-y-3 px-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.kioskTitle}</h1>
          <p className="text-xs text-st-text-muted">
            {user ? (
              <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
                <span>
                  {t.kioskSubtitleConnected} <strong>{user.fullName}</strong> •
                </span>
                <span className="font-mono font-bold inline-flex items-center gap-1 text-st-amber">
                  <CoinEmblem size={14} />
                  {(user.coinBalance || 0).toLocaleString(language === "en" ? "en-US" : "id-ID")} RECOIN
                </span>
              </span>
            ) : language === "en" ? (
              "Sign in to weigh recyclables and cash out coins."
            ) : (
              "Masuk ke akun untuk menyetor sampah dan mencairkan saldo."
            )}
          </p>

          {/* Compact 3-Step Flow Indicator */}
          <div className="flex items-center justify-center gap-2 text-[11px] font-mono pt-1 flex-wrap">
            <span className="px-2.5 py-1 rounded-md border border-st-dark bg-st-pale text-st-primary font-bold">
              1. Drag/Pilah Sampah
            </span>
            <span className="text-st-text-muted">→</span>
            <span className="px-2.5 py-1 rounded-md border border-st-dark bg-st-card text-st-text font-semibold">
              2. Tukar Koin
            </span>
            <span className="text-st-text-muted">→</span>
            <span className="px-2.5 py-1 rounded-md border border-st-dark bg-st-amber-light text-st-amber font-bold">
              3. Cairkan E-Wallet
            </span>
          </div>
        </div>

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

        {/* ===== UNIT REVERSE VENDING MACHINE (RVM) ===== */}
        <div
          id="timbang-section"
          className={`rounded-2xl border-2 border-st-dark bg-st-card st-shadow-lg overflow-hidden transition ${
            !user ? "opacity-50 pointer-events-none select-none" : ""
          }`}
        >
          {/* Machine Top Bezel */}
          <div className="px-5 py-3.5 border-b-2 border-st-dark flex items-center justify-between bg-st-primary text-white">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-pulse" />
              <h2 className="text-sm sm:text-base font-extrabold tracking-wide uppercase">
                RECOIN RVM-01 UNIT
              </h2>
            </div>
            <span className="text-[10px] font-mono bg-black/25 px-2.5 py-1 rounded border border-white/20">
              SENSOR AKTIF
            </span>
          </div>

          {/* Digital LCD Sensor Screen */}
          <div className="p-4 sm:p-5 bg-st-cream-dark border-b-2 border-st-dark">
            <div
              className={`rounded-xl border-2 border-st-dark p-3.5 font-mono transition-colors ${
                lcdMessage.tone === "warn"
                  ? "bg-red-950 text-red-300"
                  : lcdMessage.tone === "ok"
                  ? "bg-[#0e261a] text-emerald-300"
                  : "bg-[#11241a] text-emerald-400"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] opacity-75 mb-1">
                <span>OPTICAL + LOAD CELL SENSOR</span>
                <span className="tabular-nums">TOTAL: {totalGrams}g</span>
              </div>
              <div className="text-xs sm:text-sm font-bold tracking-wide truncate">
                &gt; {lcdMessage.text}
              </div>
            </div>
          </div>

          {/* 3 SORTING SLOTS (DROP ZONES ON THE VENDING MACHINE) */}
          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-st-text-muted">
                {language === "en"
                  ? "Drag waste into the matching machine slot (or tap item)"
                  : "Seret (drag) sampah ke lubang slot mesin yang sesuai (atau ketuk)"}
              </span>
              {totalGrams > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setBinGrams({ can: 0, snack: 0, paper: 0 });
                    setLcdMessage({ text: "TIMBANGAN DIRESET • READY", tone: "idle" });
                  }}
                  className="text-[10px] font-mono font-bold px-2 py-1 rounded border border-st-border-muted text-st-text-muted hover:text-red-500 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            {/* 3 Machine Intake Slots */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              {(["can", "snack", "paper"] as TrashCategory[]).map((slot) => {
                const isHover = hoverSlot === slot;
                const isScanning = scanningSlot === slot;
                const grams = binGrams[slot];
                const coins = Math.round((grams / 10) * getRate(slot));

                return (
                  <div
                    key={slot}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (hoverSlot !== slot) setHoverSlot(slot);
                    }}
                    onDragLeave={() => setHoverSlot(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setHoverSlot(null);
                      if (draggedItem) {
                        handleInsertToSlot(draggedItem, slot);
                        setDraggedItem(null);
                      }
                    }}
                    className={`relative rounded-xl border-2 p-3 sm:p-4 flex flex-col items-center text-center transition-all overflow-hidden ${
                      isHover
                        ? "border-st-primary bg-st-pale scale-[1.03] ring-2 ring-st-primary/40"
                        : isScanning
                        ? "border-st-amber bg-st-amber-light"
                        : "border-st-dark bg-st-cream"
                    }`}
                  >
                    {/* Laser scan beam when receiving item */}
                    {isScanning && (
                      <div className="absolute inset-x-0 h-1 bg-emerald-400 shadow-[0_0_8px_#34d399] animate-scan-beam pointer-events-none z-10" />
                    )}

                    {/* Circular Intake Hole */}
                    <div
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-4 flex items-center justify-center mb-2 transition-transform ${
                        isHover
                          ? "border-st-primary bg-st-dark text-white scale-110"
                          : "border-st-dark bg-[#0e2218] text-emerald-300"
                      }`}
                    >
                      {renderEmblem(slot, 24)}
                    </div>

                    <div className="text-xs sm:text-sm font-extrabold text-st-text">
                      {getCategoryLabel(slot)}
                    </div>
                    <div className="text-[10px] font-mono text-st-amber font-bold">
                      {getRate(slot)} Koin / 10g
                    </div>

                    {/* Compartment Weight Meter */}
                    <div className="w-full mt-2.5 pt-2 border-t border-st-border-muted flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="font-bold text-st-primary">{grams}g</span>
                      <span className="font-bold text-st-amber">+{coins}🪙</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* MIXED TRASH TRAY (DRAGGABLE ITEMS) */}
            <div className="rounded-xl border-2 border-dashed border-st-dark/50 bg-st-cream-dark p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-st-text-muted">
                  {language === "en" ? "Recyclables Tray (Mixed)" : "Baki Sampah Kamu (Campuran)"}
                </span>
                <button
                  type="button"
                  onClick={() => setTrayItems((prev) => [...prev.slice(-7), createRandomItem()])}
                  className="px-2.5 py-1 rounded-lg bg-st-primary text-white text-[10px] font-bold border border-st-dark hover:opacity-90 active:scale-95 cursor-pointer"
                >
                  + {language === "en" ? "Spawn Trash" : "Tambah Sampah"}
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {trayItems.map((item) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedItem(item)}
                    onDragEnd={() => {
                      setDraggedItem(null);
                      setHoverSlot(null);
                    }}
                    onClick={() => handleInsertToSlot(item, item.type)}
                    title="Drag ke slot mesin atau klik untuk langsung masukkan"
                    className="group rounded-xl border-2 border-st-dark bg-st-card p-2.5 flex flex-col items-center justify-center text-center cursor-grab active:cursor-grabbing hover:-translate-y-1 hover:border-st-primary active:scale-95 st-shadow-sm select-none animate-scale-up"
                  >
                    <div className="w-9 h-9 rounded-lg bg-st-pale text-st-primary flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                      {renderEmblem(item.type, 22)}
                    </div>
                    <span className="text-[10px] font-bold text-st-text leading-tight line-clamp-1">
                      {item.name}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-st-amber tabular-nums mt-0.5">
                      {item.weight}g
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* MACHINE SCALE SUMMARY & CONVERT TO COINS BUTTON */}
          <div className="px-5 py-4 bg-st-cream-dark border-t-2 border-st-dark space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 border-st-dark bg-st-card flex items-center justify-center shadow-sm scale-plate ${
                    totalGrams > 0 ? "weighing" : ""
                  }`}
                >
                  <ScaleEmblem size={26} className="text-st-primary" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-mono font-semibold text-st-text-muted">
                    {language === "en" ? "Total Scale Weight" : "Total Berat Terdeteksi"}
                  </div>
                  <div
                    className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums text-st-primary ${
                      coinAnimating ? "animate-weight-bounce" : ""
                    }`}
                  >
                    {totalGrams} <span className="text-sm">gram</span>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-[10px] uppercase font-mono font-semibold text-st-text-muted">
                  {t.stepDepositPayoutLabel}
                </div>
                <div
                  className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums text-st-amber inline-flex items-center gap-1 ${
                    coinAnimating ? "animate-coin-pop" : ""
                  }`}
                >
                  <CoinEmblem size={22} />
                  {totalCoinsEarned}
                </div>
                <div className="text-[10px] font-mono text-st-text-muted tabular-nums">
                  ≈ Rp{(totalCoinsEarned * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSetor}
              disabled={!user || depositStep > 0 || totalGrams <= 0}
              className="w-full py-3.5 rounded-xl text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] bg-st-primary border-2 border-st-dark"
            >
              <CoinEmblem size={16} className="text-white" />
              <span>
                {!user
                  ? language === "en"
                    ? "SIGN IN REQUIRED"
                    : "MASUK KE AKUN DULU"
                  : t.stepDepositBtn}
              </span>
            </button>
          </div>
        </div>

        {/* ===== SECTION 2: TUKAR KOIN KE E-WALLET (LOGO GAMBAR ASLI) ===== */}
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
                <label className="text-[11px] font-semibold uppercase tracking-wider block mb-2 text-st-text-muted">
                  {t.stepWithdrawEwalletLabel}
                </label>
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

      {/* ===== PROFESSIONAL PROCESSING OVERLAY: DEPOSIT ===== */}
      {depositStep > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-page-fade">
          <div className="w-full max-w-xs rounded-xl border-2 border-st-dark p-6 st-shadow-lg bg-st-card text-st-text text-center space-y-4 animate-scale-up">
            <div className="w-12 h-12 mx-auto rounded-full border-4 border-st-pale border-t-st-primary animate-spin" />
            <div className="space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-widest text-st-primary font-bold">
                RECOIN SYSTEM PROCESSING
              </p>
              <h3 className="text-sm font-bold">
                {depositStep === 1 &&
                  (language === "en" ? "Calibrating Load Cell Scale..." : "Kalibrasi Sensor Timbangan...")}
                {depositStep === 2 &&
                  (language === "en" ? "Verifying 3 Waste Compartments..." : "Verifikasi Kompartemen Sampah...")}
                {depositStep === 3 &&
                  (language === "en" ? "Crediting RECOIN to Wallet..." : "Mengkreditkan Koin ke Dompet...")}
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

      {/* ===== PROFESSIONAL PROCESSING OVERLAY: WITHDRAW ===== */}
      {withdrawStep > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-page-fade">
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
                  (language === "en" ? "Validating Account Number..." : "Memvalidasi Nomor Tujuan...")}
                {withdrawStep === 3 &&
                  (language === "en" ? "Dispatching Instant Transfer..." : "Mengirim Saldo Instan...")}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-black/70 backdrop-blur-sm overflow-y-auto animate-page-fade">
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
                    setLcdMessage({ text: "READY • SILAKAN MASUKKAN SAMPAH", tone: "idle" });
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-black/70 backdrop-blur-sm overflow-y-auto animate-page-fade">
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
                  setCoinInput("100");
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
