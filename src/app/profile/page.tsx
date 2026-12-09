"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  getActiveUser,
  updateUserProfile,
  getStoredTransactions,
  getStoredRedeems,
  UserAccount,
  VendingTransaction,
  RedeemTransaction,
} from "@/lib/storage";
import { useLanguage } from "@/lib/language";
import { CoinEmblem, ScaleEmblem, WalletPayoutEmblem } from "@/components/Emblems";

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80",
];

type HistoryTab = "all" | "deposit" | "withdraw";

export default function ProfilePage() {
  const { language, setLanguage, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [deposits, setDeposits] = useState<VendingTransaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<RedeemTransaction[]>([]);
  const [historyTab, setHistoryTab] = useState<HistoryTab>("all");

  useEffect(() => {
    const sync = () => {
      const current = getActiveUser();
      setUser(current);
      if (current) {
        setFullName(current.fullName || "");
        setPhone(current.phone || "");
        setAvatarUrl(current.avatarUrl || "");

        const allDeposits = getStoredTransactions().filter(
          (tx) => tx.userId === current.id || tx.userEmail === current.email
        );
        const allWithdrawals = getStoredRedeems().filter((r) => r.userId === current.id);
        setDeposits(allDeposits);
        setWithdrawals(allWithdrawals);
      } else {
        setDeposits([]);
        setWithdrawals([]);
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice({
        type: "error",
        text: language === "en" ? "Please select a valid image file." : "Harap pilih file gambar (JPG, PNG, WebP).",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = document.createElement("img");
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_SIZE = 250;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")?.drawImage(img, 0, 0, width, height);
        setAvatarUrl(canvas.toDataURL("image/jpeg", 0.85));
        setNotice({
          type: "success",
          text: language === "en" ? "Photo loaded! Click SAVE below." : "Foto dimuat! Klik SIMPAN di bawah.",
        });
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!fullName.trim() || !phone.trim()) {
      setNotice({
        type: "error",
        text: language === "en" ? "Full name and phone required." : "Nama dan nomor HP wajib diisi.",
      });
      return;
    }
    const updated = updateUserProfile({ fullName, phone, avatarUrl });
    if (updated) {
      setUser(updated);
      setNotice({
        type: "success",
        text: language === "en" ? "Profile updated!" : "Profil berhasil disimpan!",
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 bg-st-cream text-st-text">
        <p className="text-sm mb-4 text-st-text-muted">
          {language === "en" ? "Sign in to manage profile." : "Login untuk mengakses profil."}
        </p>
        <Link
          href="/login"
          className="px-6 py-2.5 rounded-lg font-semibold text-xs text-white bg-st-primary border-2 border-st-dark"
        >
          {t.navLogin}
        </Link>
      </div>
    );
  }

  const extractTimestamp = (txId: string): number => {
    const parts = txId.split("-");
    const parsed = parts[1] ? parseInt(parts[1], 36) : NaN;
    return Number.isFinite(parsed) ? parsed : 0;
  };

  type UnifiedHistoryItem =
    | { kind: "deposit"; key: string; ts: number; title: string; detail: string; date: string; coins: number }
    | {
        kind: "withdraw";
        key: string;
        ts: number;
        title: string;
        detail: string;
        date: string;
        coins: number;
        rupiah: number;
      };

  const combinedHistory: UnifiedHistoryItem[] = [
    ...deposits.map((d) => ({
      kind: "deposit" as const,
      key: `dep-${d.id}`,
      ts: extractTimestamp(d.id),
      title: d.trashType,
      detail: `${d.weightGram.toLocaleString("id-ID")} gram`,
      date: d.createdAt,
      coins: d.earnedCoins,
    })),
    ...withdrawals.map((w) => ({
      kind: "withdraw" as const,
      key: `wd-${w.id}`,
      ts: extractTimestamp(w.id),
      title: `${language === "en" ? "Cash Out" : "Tarik Tunai"} • ${w.ewalletType}`,
      detail: w.phone,
      date: w.createdAt,
      coins: w.coinsExchanged,
      rupiah: w.rupiahReceived,
    })),
  ].sort((a, b) => b.ts - a.ts);

  const filteredHistory =
    historyTab === "all"
      ? combinedHistory
      : combinedHistory.filter((item) => item.kind === historyTab);

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 bg-st-cream text-st-text">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-mono uppercase tracking-wider border-2 border-st-primary bg-st-pale text-st-primary font-semibold">
            PORTAL PENGGUNA
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            {language === "en" ? "Account Profile" : "Profil Akun Pengguna"}
          </h1>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl border-2 border-st-dark bg-st-card text-center st-shadow-sm">
            <span className="text-xs block mb-1 text-st-text-muted">{t.walletCoinsLabel}</span>
            <span className="text-xl font-bold font-mono inline-flex items-center gap-1 text-st-amber tabular-nums">
              <CoinEmblem size={16} /> {(user.coinBalance || 0).toLocaleString("id-ID")}
            </span>
          </div>
          <div className="p-4 rounded-xl border-2 border-st-dark bg-st-card text-center st-shadow-sm">
            <span className="text-xs block mb-1 text-st-text-muted">{t.walletGramsLabel}</span>
            <span className="text-xl font-bold font-mono inline-flex items-center gap-1 text-st-primary tabular-nums">
              <ScaleEmblem size={16} /> {((user.totalGrams || 0) / 1000).toFixed(2)} Kg
            </span>
          </div>
          <div className="p-4 rounded-xl border-2 border-st-dark bg-st-card text-center st-shadow-sm">
            <span className="text-xs block mb-1 text-st-text-muted">{t.walletWithdrawnLabel}</span>
            <span className="text-xl font-bold font-mono inline-flex items-center gap-1 text-st-primary tabular-nums">
              <WalletPayoutEmblem size={16} /> Rp{(user.totalRupiahWithdrawn || 0).toLocaleString("id-ID")}
            </span>
          </div>
        </div>

        {/* Transaction History (Setor Sampah & Tarik Tunai - Without any codes) */}
        <section id="history" className="p-5 sm:p-6 rounded-xl border-2 border-st-dark bg-st-card st-shadow space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-st-border-muted pb-3">
            <div>
              <h2 className="text-base font-extrabold">
                {language === "en" ? "Deposit & Cash Out History" : "Riwayat Setor Sampah & Tarik Tunai"}
              </h2>
              <p className="text-xs text-st-text-muted mt-0.5">
                {language === "en"
                  ? "Complete record of your waste deposits and e-wallet withdrawals."
                  : "Catatan lengkap setor sampah di mesin RVM dan penarikan tunai e-wallet."}
              </p>
            </div>
            <div className="flex items-center gap-1.5 bg-st-cream p-1 rounded-lg border border-st-border-muted self-start">
              {(
                [
                  { id: "all", label: language === "en" ? "All" : "Semua" },
                  { id: "deposit", label: language === "en" ? "Deposits" : "Setor" },
                  { id: "withdraw", label: language === "en" ? "Cash Out" : "Tarik Tunai" },
                ] as { id: HistoryTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHistoryTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition ${
                    historyTab === tab.id
                      ? "bg-st-primary text-white shadow-xs"
                      : "text-st-text-muted hover:text-st-text"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-st-text-muted border-2 border-dashed border-st-border-muted rounded-xl bg-st-cream/50">
              {language === "en"
                ? "No deposit or withdrawal history yet."
                : "Belum ada riwayat setor sampah maupun tarik tunai."}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {filteredHistory.map((item) => (
                <div
                  key={item.key}
                  className="p-3.5 rounded-xl border border-st-border-muted bg-st-cream flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                        item.kind === "deposit"
                          ? "bg-st-pale border-st-primary/30 text-st-primary"
                          : "bg-st-amber-light border-st-amber/30 text-st-amber"
                      }`}
                    >
                      {item.kind === "deposit" ? <ScaleEmblem size={17} /> : <WalletPayoutEmblem size={17} />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            item.kind === "deposit"
                              ? "bg-st-pale text-st-primary"
                              : "bg-st-amber-light text-st-amber"
                          }`}
                        >
                          {item.kind === "deposit"
                            ? language === "en"
                              ? "Deposit"
                              : "Setor Sampah"
                            : language === "en"
                            ? "Cash Out"
                            : "Tarik Tunai"}
                        </span>
                        <span className="text-xs font-bold text-st-text truncate">{item.title}</span>
                      </div>
                      <div className="text-[11px] text-st-text-muted mt-1">
                        {item.detail} • {item.date}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono tabular-nums">
                    {item.kind === "deposit" ? (
                      <div className="text-sm font-extrabold text-st-primary">
                        +{item.coins.toLocaleString("id-ID")} Koin
                      </div>
                    ) : (
                      <>
                        <div className="text-sm font-extrabold text-st-primary">
                          +Rp{item.rupiah.toLocaleString("id-ID")}
                        </div>
                        <div className="text-[11px] text-st-amber font-semibold">
                          -{item.coins.toLocaleString("id-ID")} Koin
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Language */}
        <div className="p-5 rounded-xl border-2 border-st-dark bg-st-card st-shadow-sm">
          <div className="flex items-center justify-between border-b border-st-border-muted pb-3 mb-3">
            <h2 className="text-sm font-bold">{language === "en" ? "Language" : "Bahasa"}</h2>
            <span className="text-lg">🌐</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(["id", "en"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`p-3 rounded-lg border-2 text-left font-semibold text-xs transition cursor-pointer flex items-center justify-between active:scale-[0.98] ${
                  language === lang
                    ? "bg-st-pale border-st-primary text-st-primary"
                    : "bg-st-cream border-st-border-muted text-st-text-muted"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{lang === "id" ? "🇮🇩" : "🇬🇧"}</span>
                  <span>{lang === "id" ? "Bahasa Indonesia" : "English"}</span>
                </div>
                {language === lang && <span className="w-1.5 h-1.5 rounded-full bg-st-primary"></span>}
              </button>
            ))}
          </div>
        </div>

        {/* Profile Form */}
        <div className="border-2 border-st-dark rounded-xl p-5 sm:p-7 bg-st-card st-shadow space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-4 border-b border-st-border-muted pb-5">
            <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-st-primary flex items-center justify-center text-xl font-bold bg-st-pale text-st-primary shrink-0">
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={fullName}
                  width={64}
                  height={64}
                  className="w-full h-full object-cover"
                  unoptimized
                />
              ) : (
                (fullName || "U").charAt(0).toUpperCase()
              )}
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-base font-bold">{fullName || "Pengguna RECOIN"}</h2>
              <p className="text-xs font-mono text-st-text-muted">{user.email}</p>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-medium border border-st-light/40 bg-st-pale text-st-primary mt-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-st-primary"></span>
                {language === "en" ? `Joined ${user.createdAt}` : `Bergabung ${user.createdAt}`}
              </span>
            </div>
          </div>

          {/* Upload */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-st-text-muted">
                {language === "en" ? "Profile Photo" : "Foto Profil"}
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl("")}
                  className="text-xs font-medium text-red-500 hover:underline cursor-pointer"
                >
                  {language === "en" ? "Remove" : "Hapus"}
                </button>
              )}
            </div>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg border-2 border-st-primary text-xs font-semibold bg-st-pale text-st-primary cursor-pointer hover:opacity-90 transition active:scale-[0.98]"
              >
                📁 {language === "en" ? "Choose file..." : "Pilih dari Galeri..."}
              </button>
              {PRESET_AVATARS.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAvatarUrl(url)}
                  className={`w-10 h-10 rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                    avatarUrl === url ? "border-st-primary scale-105" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={url}
                    alt={`Avatar ${idx + 1}`}
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                </button>
              ))}
            </div>
          </div>

          {notice && (
            <div
              className={`p-3 rounded-lg border-2 text-xs text-center font-semibold ${
                notice.type === "success"
                  ? "bg-st-pale border-st-primary text-st-primary"
                  : "bg-red-500/10 border-red-400/50 text-red-500"
              }`}
            >
              {notice.text}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label
                htmlFor="profile-fullname"
                className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted"
              >
                {language === "en" ? "Full Name" : "Nama Lengkap"}
              </label>
              <input
                id="profile-fullname"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg px-4 py-3 text-base sm:text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition focus:border-st-primary"
              />
            </div>
            <div>
              <label
                htmlFor="profile-phone"
                className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted"
              >
                {language === "en" ? "Phone Number" : "Nomor HP"}
              </label>
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg px-4 py-3 text-base sm:text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text font-mono transition focus:border-st-primary"
              />
            </div>
            <div>
              <label
                htmlFor="profile-email"
                className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted"
              >
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={user.email}
                className="w-full rounded-lg px-4 py-3 text-base sm:text-sm outline-none border-2 border-st-border-muted opacity-60 cursor-not-allowed font-mono bg-st-cream-dark text-st-text-muted"
              />
            </div>
            <button
              type="submit"
              className="w-full mt-2 py-3 rounded-lg font-bold text-xs uppercase tracking-wider text-white bg-st-primary border-2 border-st-dark transition shadow-sm cursor-pointer active:scale-[0.98]"
            >
              {language === "en" ? "SAVE CHANGES" : "SIMPAN PERUBAHAN PROFIL"}
            </button>
          </form>
        </div>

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
    </div>
  );
}
