"use client";

import { useState, useEffect, useCallback } from "react";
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

interface TransactionReceipt extends VendingTransaction {
  formattedTime: string;
}

/* Each trash item that spawns on the conveyor */
interface TrashItem {
  id: number;
  type: "can" | "snack" | "paper";
  weight: number; // gram per item
  x: number; // position %
  dropping: boolean;
}

const ITEM_WEIGHTS = { can: 15, snack: 5, paper: 8 };
const ITEM_LABELS = { can: "🥫", snack: "🍬", paper: "📦" };

export default function KioskPage() {
  const router = useRouter();
  const { t, language } = useLanguage();

  const [user, setUser] = useState<UserAccount | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // GAME STATE
  const [selectedType, setSelectedType] = useState<"can" | "snack" | "paper">("can");
  const [collectedGrams, setCollectedGrams] = useState(0);
  const [items, setItems] = useState<TrashItem[]>([]);
  const [nextId, setNextId] = useState(1);
  const [coinAnimating, setCoinAnimating] = useState(false);

  // SUBMIT STATE
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<TransactionReceipt | null>(null);

  // WITHDRAW STATE
  const [coinInput, setCoinInput] = useState<string>("500");
  const [withdrawEwallet, setWithdrawEwallet] = useState<string>("GoPay");
  const [withdrawPhone, setWithdrawPhone] = useState<string>("");
  const [isProcessingWithdraw, setIsProcessingWithdraw] = useState(false);
  const [showWithdrawReceipt, setShowWithdrawReceipt] = useState(false);
  const [withdrawReceiptData, setWithdrawReceiptData] = useState<RedeemTransaction | null>(null);
  const [withdrawError, setWithdrawError] = useState<string>("");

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

  // Spawn items on the conveyor
  const spawnItem = useCallback(() => {
    const weight = ITEM_WEIGHTS[selectedType];
    const newItem: TrashItem = {
      id: nextId,
      type: selectedType,
      weight,
      x: 10 + Math.random() * 70,
      dropping: false,
    };
    setNextId((prev) => prev + 1);
    setItems((prev) => [...prev.slice(-11), newItem]); // max 12 items
  }, [selectedType, nextId]);

  // Click an item to "drop" it into the vending machine
  const dropItem = useCallback((itemId: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, dropping: true } : item
      )
    );

    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    setCoinAnimating(true);
    setTimeout(() => setCoinAnimating(false), 500);

    setTimeout(() => {
      setCollectedGrams((prev) => prev + item.weight);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    }, 450);
  }, [items]);

  // Auto-spawn items periodically
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      spawnItem();
    }, 1800);
    return () => clearInterval(interval);
  }, [user, spawnItem]);

  const activeCategory = TRASH_TYPES.find((t) => t.id === selectedType) || TRASH_TYPES[0];
  const totalCoinsEarned = Math.round((collectedGrams / 10) * activeCategory.ratePer10GramCoins);

  const numericCoinWithdraw = parseInt(coinInput, 10) || 0;
  const rupiahEstimated = numericCoinWithdraw * COIN_TO_RUPIAH_RATE;

  const getTrashTitle = (id: string) => {
    if (id === "can") return t.canName;
    if (id === "snack") return t.snackName;
    return t.paperName;
  };

  // SUBMIT DEPOSIT
  const handleSetor = () => {
    if (!user) {
      alert(language === "en" ? "Please sign in first!" : "Silakan masuk ke akun terlebih dahulu!");
      router.push("/login");
      return;
    }
    if (collectedGrams <= 0) {
      alert(language === "en" ? "Tap items on the conveyor first!" : "Ketuk sampah di conveyor terlebih dahulu!");
      return;
    }

    setIsSubmitting(true);
    const now = new Date();
    const formattedDate = now.toLocaleDateString(language === "en" ? "en-US" : "id-ID", {
      day: "numeric", month: "long", year: "numeric",
    });
    const formattedTime = now.toLocaleTimeString(language === "en" ? "en-US" : "id-ID", {
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }) + (language === "en" ? " UTC+7" : " WIB");

    const newTx: VendingTransaction = {
      id: "REC-" + Date.now().toString(36).toUpperCase(),
      userId: user.id,
      userName: user.fullName,
      userEmail: user.email,
      trashType: getTrashTitle(activeCategory.id),
      weightGram: collectedGrams,
      earnedCoins: totalCoinsEarned,
      createdAt: formattedDate,
    };

    saveVendingTransaction(newTx);
    setTimeout(() => {
      setReceiptData({ ...newTx, formattedTime });
      setIsSubmitting(false);
      setShowReceipt(true);
    }, 600);
  };

  // SUBMIT WITHDRAW
  const handleTukarUang = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError("");
    if (!user) { setWithdrawError(t.withdrawErrLogin); router.push("/login"); return; }
    if (numericCoinWithdraw <= 0) { setWithdrawError(t.withdrawErrAmount); return; }
    if (numericCoinWithdraw > (user.coinBalance || 0)) { setWithdrawError(`${t.withdrawErrInsufficient} (${user.coinBalance || 0} RECOIN).`); return; }
    if (!withdrawPhone) { setWithdrawError(t.withdrawErrPhone); return; }

    setIsProcessingWithdraw(true);
    setTimeout(() => {
      const res = redeemCoinsToEwallet(numericCoinWithdraw, withdrawEwallet, withdrawPhone);
      setIsProcessingWithdraw(false);
      if (res.success && res.data) {
        setWithdrawReceiptData(res.data);
        setShowWithdrawReceipt(true);
      } else {
        setWithdrawError(res.message);
      }
    }, 600);
  };

  const handleCoinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let clean = e.target.value.replace(/\D/g, "");
    if (clean.length > 1 && clean.startsWith("0")) clean = clean.replace(/^0+/, "");
    setCoinInput(clean);
  };

  return (
    <div className="min-h-screen py-8 sm:py-10 px-3.5 sm:px-6 bg-st-cream text-st-text">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-1 px-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.kioskTitle}</h1>
          <p className="text-xs text-st-text-muted">
            {user ? (
              <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
                <span>{t.kioskSubtitleConnected} <strong>{user.fullName}</strong> •</span>
                <span className="font-mono font-bold inline-flex items-center gap-1 text-st-amber">
                  <CoinEmblem size={14} />
                  {(user.coinBalance || 0).toLocaleString(language === "en" ? "en-US" : "id-ID")} RECOIN
                </span>
              </span>
            ) : (
              language === "en"
                ? "Sign in to weigh recyclables and cash out coins."
                : "Masuk ke akun untuk menyetor sampah atau mencairkan saldo."
            )}
          </p>
        </div>

        {/* AUTH REQUIRED */}
        {!isCheckingAuth && !user && (
          <div className="p-5 rounded-xl border-2 border-st-amber bg-st-card text-center space-y-3 st-shadow">
            <div className="w-11 h-11 rounded-xl mx-auto flex items-center justify-center text-xl bg-st-amber-light text-st-amber">🔒</div>
            <h2 className="text-base font-bold">{language === "en" ? "Authentication Required" : "Akses Memerlukan Akun"}</h2>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Link href="/login" className="px-5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-st-primary border-2 border-st-dark shadow-sm active:scale-95">{t.navLogin}</Link>
              <Link href="/register" className="px-5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider border-2 border-st-border-muted text-st-text active:scale-95">{t.navRegister}</Link>
            </div>
          </div>
        )}

        {/* ===== MINI-GAME: VENDING MACHINE SIMULATOR ===== */}
        <div
          id="timbang-section"
          className={`rounded-xl border-2 border-st-dark bg-st-card st-shadow overflow-hidden transition ${
            !user ? "opacity-50 pointer-events-none select-none" : ""
          }`}
        >
          {/* Header */}
          <div className="px-5 py-3 border-b-2 border-st-dark flex items-center justify-between bg-st-primary text-white">
            <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
              <ScaleEmblem size={18} className="text-white" />
              {language === "en" ? "Vending Machine Simulator" : "Simulator Vending Machine"}
            </h2>
            <span className="text-[10px] font-mono bg-white/20 px-2 py-1 rounded">DEMO MODE</span>
          </div>

          {/* Category Selector */}
          <div className="px-5 pt-4 pb-3">
            <label className="text-[11px] font-semibold uppercase tracking-wider block mb-2 text-st-text-muted">
              {t.stepDepositLabelCategory}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["can", "snack", "paper"] as const).map((type) => {
                const isSelected = selectedType === type;
                const trash = TRASH_TYPES.find(t => t.id === type)!;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => { setSelectedType(type); setItems([]); setCollectedGrams(0); }}
                    className={`p-2.5 rounded-lg border-2 text-center text-xs font-bold transition cursor-pointer flex flex-col items-center gap-1 active:scale-[0.97] ${
                      isSelected
                        ? "bg-st-pale border-st-primary text-st-primary shadow-sm"
                        : "bg-st-cream border-st-border-muted text-st-text-muted hover:border-st-light"
                    }`}
                  >
                    <span className="text-xl">{ITEM_LABELS[type]}</span>
                    <span className="text-[10px]">{getTrashTitle(type).split(" ")[0]}</span>
                    <span className="text-[9px] font-mono text-st-amber">🪙 {trash.ratePer10GramCoins}k/10g</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CONVEYOR BELT - Interactive area */}
          <div className="px-5 pb-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-st-text-muted mb-1.5 flex items-center justify-between">
              <span>{language === "en" ? "Tap items to drop into machine ↓" : "Ketuk sampah untuk masukkan ke mesin ↓"}</span>
              <button
                type="button"
                onClick={spawnItem}
                className="px-2 py-0.5 rounded bg-st-pale text-st-primary text-[10px] font-bold border border-st-light/40 hover:bg-st-light/30 transition cursor-pointer active:scale-95"
              >
                + {language === "en" ? "Add" : "Tambah"}
              </button>
            </div>

            {/* Conveyor area */}
            <div className="relative bg-st-cream-dark border-2 border-st-dark rounded-xl min-h-[120px] overflow-hidden">
              {/* Conveyor belt strip at bottom */}
              <div className="absolute bottom-0 inset-x-0 h-3 conveyor-belt rounded-b-lg" />

              {/* Trash items */}
              {items.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs text-st-text-muted font-medium animate-pulse">
                    {language === "en" ? "Items will appear here..." : "Sampah akan muncul di sini..."}
                  </span>
                </div>
              )}
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => !item.dropping && dropItem(item.id)}
                  className={`vending-item absolute bottom-4 w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 border-st-dark bg-st-card flex flex-col items-center justify-center shadow-md text-lg cursor-pointer ${
                    item.dropping ? "dropping pointer-events-none" : "animate-scale-up hover:shadow-lg"
                  }`}
                  style={{ left: `${item.x}%` }}
                  disabled={item.dropping}
                >
                  <span>{ITEM_LABELS[item.type]}</span>
                  <span className="text-[8px] font-mono font-bold text-st-primary tabular-nums">{item.weight}g</span>
                </button>
              ))}
            </div>
          </div>

          {/* SCALE / WEIGHING RESULT */}
          <div className="px-5 py-4 bg-st-cream-dark border-t-2 border-st-dark">
            <div className="flex items-center justify-between gap-4">
              {/* Scale visualization */}
              <div className="flex items-center gap-3">
                <div className={`w-14 h-14 rounded-xl border-2 border-st-dark bg-st-card flex items-center justify-center shadow-sm scale-plate ${collectedGrams > 0 ? "weighing" : ""}`}>
                  <ScaleEmblem size={28} className="text-st-primary" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-mono font-semibold text-st-text-muted">
                    {language === "en" ? "Scale Reading" : "Pembacaan Timbangan"}
                  </div>
                  <div className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums text-st-primary ${coinAnimating ? "animate-weight-bounce" : ""}`}>
                    {collectedGrams} <span className="text-sm">gram</span>
                  </div>
                </div>
              </div>

              {/* Coins earned */}
              <div className="text-right">
                <div className="text-[10px] uppercase font-mono font-semibold text-st-text-muted">
                  {t.stepDepositPayoutLabel}
                </div>
                <div className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums text-st-amber inline-flex items-center gap-1 ${coinAnimating ? "animate-coin-pop" : ""}`}>
                  <CoinEmblem size={22} />
                  {totalCoinsEarned}
                </div>
                <div className="text-[10px] font-mono text-st-text-muted tabular-nums">
                  ≈ Rp{(totalCoinsEarned * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")}
                </div>
              </div>
            </div>
          </div>

          {/* Submit button */}
          <div className="px-5 pb-5 pt-3">
            <button
              type="button"
              onClick={handleSetor}
              disabled={!user || isSubmitting || collectedGrams <= 0}
              className="w-full py-3 rounded-lg text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] bg-st-primary border-2 border-st-dark"
            >
              <CoinEmblem size={16} className="text-white" />
              <span>
                {!user
                  ? (language === "en" ? "SIGN IN REQUIRED" : "MASUK KE AKUN DULU")
                  : isSubmitting ? t.stepDepositProcessing : t.stepDepositBtn}
              </span>
            </button>
          </div>
        </div>

        {/* SECTION 2: TUKAR KOIN */}
        <div
          id="tukar-koin-section"
          className={`rounded-xl border-2 border-st-amber bg-st-card st-shadow overflow-hidden transition scroll-mt-20 ${
            !user ? "opacity-50 pointer-events-none select-none" : ""
          }`}
        >
          <div className="px-5 py-3 border-b-2 border-amber-700 flex items-center justify-between bg-st-amber text-white">
            <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
              <WalletPayoutEmblem size={18} className="text-white" />
              {t.stepWithdrawTitle}
            </h2>
          </div>

          <div className="p-5 space-y-4">
            {withdrawError && (
              <div className="p-3 rounded-lg border-2 border-red-300 text-xs text-center font-semibold bg-red-500/10 text-red-600">
                ⚠️ {withdrawError}
              </div>
            )}

            <form onSubmit={handleTukarUang} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted">
                    {t.stepWithdrawCoinsLabel}
                  </label>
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
                  <div className="px-4 py-3 rounded-lg border-2 border-st-border-muted font-mono font-bold flex items-center justify-between bg-st-cream text-st-primary tabular-nums" style={{ fontSize: "16px" }}>
                    <span>Rp{rupiahEstimated.toLocaleString("id-ID")}</span>
                    <span className="text-[10px] font-normal text-st-text-muted">{t.stepWithdrawRateNote}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted">
                    {t.stepWithdrawEwalletLabel}
                  </label>
                  <select
                    disabled={!user}
                    value={withdrawEwallet}
                    onChange={(e) => setWithdrawEwallet(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-st-border-muted text-sm outline-none cursor-pointer focus:border-st-amber bg-st-cream text-st-text"
                    style={{ fontSize: "16px" }}
                  >
                    <option value="GoPay">GoPay</option>
                    <option value="DANA">DANA</option>
                    <option value="OVO">OVO</option>
                  </select>
                </div>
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
              </div>

              <button
                type="submit"
                disabled={!user || isProcessingWithdraw || numericCoinWithdraw <= 0}
                className="w-full mt-1 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] bg-st-amber text-white border-2 border-amber-700"
              >
                <WalletPayoutEmblem size={16} className="text-white" />
                <span>
                  {!user
                    ? (language === "en" ? "SIGN IN REQUIRED" : "MASUK KE AKUN DULU")
                    : isProcessingWithdraw ? t.stepWithdrawProcessing : t.stepWithdrawBtn}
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

      {/* POPUP: DEPOSIT RECEIPT */}
      {showReceipt && receiptData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-black/70 backdrop-blur-sm overflow-y-auto animate-page-fade">
          <div className="w-full max-w-sm rounded-xl border-2 border-st-dark p-5 st-shadow bg-st-card text-st-text my-auto animate-scale-up">
            <div className="flex flex-col items-center text-center space-y-2 pt-1">
              <div className="w-14 h-14 rounded-full flex items-center justify-center bg-st-amber-light text-st-amber shadow-sm">
                <CoinEmblem size={28} />
              </div>
              <div>
                <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-st-primary">{t.receiptDepositSuccess}</span>
                <h2 className="text-2xl font-bold font-mono mt-0.5 inline-flex items-center gap-1 justify-center text-st-amber tabular-nums">
                  <CoinEmblem size={20} /> +{receiptData.earnedCoins} RECOIN
                </h2>
                <p className="text-[11px] mt-0.5 text-st-text-muted">{t.receiptDepositDesc}</p>
              </div>
            </div>
            <div className="border-t border-dashed border-st-border-muted my-4" />
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptId}</span><span className="font-mono font-semibold tabular-nums">{receiptData.id}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptTime}</span><span className="text-[11px]">{receiptData.createdAt} • {receiptData.formattedTime}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptDepositor}</span><span className="font-semibold truncate max-w-[140px]">{receiptData.userName}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptTrashType}</span><span className="font-medium">{receiptData.trashType}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptWeight}</span><span className="font-mono font-semibold text-st-primary tabular-nums">{receiptData.weightGram} g</span></div>
              <div className="flex justify-between pt-2 border-t border-st-border-muted">
                <span className="text-st-text-muted">{t.receiptEstRate}</span>
                <span className="font-mono font-bold text-st-amber tabular-nums">≈ Rp{(receiptData.earnedCoins * COIN_TO_RUPIAH_RATE).toLocaleString("id-ID")}</span>
              </div>
            </div>
            <div className="pt-5 space-y-2">
              <div className="flex gap-2">
                <button type="button" onClick={() => { setShowReceipt(false); setCollectedGrams(0); setItems([]); }} className="flex-1 py-2.5 rounded-lg border-2 border-st-border-muted text-xs font-semibold bg-st-cream text-st-text cursor-pointer active:scale-[0.98]">{t.btnWeighAgain}</button>
                <button type="button" onClick={() => { setShowReceipt(false); document.getElementById("tukar-koin-section")?.scrollIntoView({ behavior: "smooth" }); }} className="flex-1 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider bg-st-amber text-white cursor-pointer active:scale-[0.98] border-2 border-amber-700">{t.btnRedeemCoins}</button>
              </div>
              <button type="button" onClick={() => { setShowReceipt(false); router.push("/"); }} className="w-full py-2 rounded-lg border-2 border-st-border-muted text-xs font-medium text-st-text-muted cursor-pointer">{t.btnBackHome}</button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP: WITHDRAW RECEIPT */}
      {showWithdrawReceipt && withdrawReceiptData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-black/70 backdrop-blur-sm overflow-y-auto animate-page-fade">
          <div className="w-full max-w-sm rounded-xl border-2 border-st-dark p-5 st-shadow bg-st-card text-st-text my-auto animate-scale-up">
            <div className="flex flex-col items-center text-center space-y-2 pt-1">
              <div className="w-14 h-14 rounded-full flex items-center justify-center bg-st-pale text-st-primary shadow-sm">
                <WalletPayoutEmblem size={28} />
              </div>
              <div>
                <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-st-primary">{t.receiptWithdrawSuccess}</span>
                <h2 className="text-2xl font-bold font-mono mt-0.5 text-st-primary tabular-nums">
                  Rp{withdrawReceiptData.rupiahReceived.toLocaleString("id-ID")}
                </h2>
                <p className="text-[11px] mt-0.5 text-st-text-muted">{t.receiptWithdrawDesc} {withdrawReceiptData.ewalletType}</p>
              </div>
            </div>
            <div className="border-t border-dashed border-st-border-muted my-4" />
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptId}</span><span className="font-mono font-semibold tabular-nums">{withdrawReceiptData.id}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptTime}</span><span className="text-[11px]">{withdrawReceiptData.createdAt}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptRecipient}</span><span className="font-semibold truncate max-w-[140px]">{withdrawReceiptData.userName}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptEwallet}</span><span className="font-semibold text-st-amber">{withdrawReceiptData.ewalletType}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptPhone}</span><span className="font-mono font-semibold tabular-nums">{withdrawReceiptData.phone}</span></div>
              <div className="flex justify-between"><span className="text-st-text-muted">{t.receiptCoinsExchanged}</span><span className="font-mono font-semibold text-st-amber tabular-nums inline-flex items-center gap-1">- <CoinEmblem size={12} /> {withdrawReceiptData.coinsExchanged.toLocaleString("id-ID")}</span></div>
              <div className="flex justify-between pt-2 border-t border-st-border-muted">
                <span className="text-st-text-muted">{t.receiptStatus}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold font-mono text-[10px] bg-st-pale text-st-primary">
                  <span className="w-1.5 h-1.5 rounded-full bg-st-primary"></span>
                  {t.receiptStatusWithdrawn}
                </span>
              </div>
            </div>
            <div className="pt-5 space-y-2">
              <button type="button" onClick={() => { setShowWithdrawReceipt(false); setCoinInput("100"); }} className="w-full py-3 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-st-primary border-2 border-st-dark cursor-pointer active:scale-[0.98]">{t.btnDone}</button>
              <button type="button" onClick={() => { setShowWithdrawReceipt(false); router.push("/"); }} className="w-full py-2 rounded-lg border-2 border-st-border-muted text-xs font-medium text-st-text-muted cursor-pointer">{t.btnBackHome}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
