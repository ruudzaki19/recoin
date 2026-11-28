"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerUser } from "@/lib/storage";
import { CoinEmblem } from "@/components/Emblems";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [ewallet, setEwallet] = useState("GoPay");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!fullName || !phone || !email || !password) { setErrorMsg("Harap isi seluruh formulir pendaftaran."); return; }
    setIsLoading(true);
    const res = registerUser({
      id: "REC-" + Date.now().toString(36).toUpperCase(),
      fullName, email, password, phone, ewalletType: ewallet,
      coinBalance: 0, totalCoinsEarned: 0, totalRupiahWithdrawn: 0, totalGrams: 0,
      createdAt: new Date().toLocaleDateString("id-ID"),
    });
    if (res.success) {
      router.push("/");
      setTimeout(() => window.location.reload(), 200);
    } else {
      setErrorMsg(res.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-st-cream text-st-text">
      <div className="w-full max-w-md border-2 border-st-dark rounded-xl p-7 bg-st-card st-shadow-lg">
        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-mono uppercase tracking-wider mb-3 border-2 border-st-primary bg-st-pale text-st-primary font-semibold">
            PORTAL PENGGUNA
          </div>
          <h1 className="text-2xl font-extrabold">Register Akun RECOIN</h1>
          <p className="text-xs mt-1 text-st-text-muted">
            Kaitkan nomor e-wallet untuk pencairan instan di mesin vending.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg border-2 border-red-300 bg-red-500/10 text-red-600 text-xs text-center font-medium">
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5" autoComplete="off">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted">Nama Lengkap</label>
            <input type="text" required autoComplete="off" placeholder="Masukkan nama lengkap" value={fullName} onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition focus:border-st-primary" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted">Nomor HP</label>
              <input type="tel" required autoComplete="off" placeholder="08xxxxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg px-3 py-3 text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition font-mono focus:border-st-primary" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted">E-Wallet</label>
              <select value={ewallet} onChange={(e) => setEwallet(e.target.value)}
                className="w-full rounded-lg px-3 py-3 text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition cursor-pointer focus:border-st-primary">
                <option value="GoPay">GoPay</option>
                <option value="DANA">DANA</option>
                <option value="OVO">OVO</option>
                <option value="ShopeePay">ShopeePay</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted">Email</label>
            <input type="email" required autoComplete="off" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition focus:border-st-primary" />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted">Password</label>
            <div className="relative flex items-center">
              <input type={showPassword ? "text" : "password"} required autoComplete="new-password" placeholder="Buat kata sandi aman" value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg px-4 py-3 text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition pr-11 focus:border-st-primary" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 p-1 text-st-text-muted cursor-pointer">
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          <button type="submit" disabled={isLoading}
            className="w-full mt-2 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] bg-st-amber text-white border-2 border-amber-700">
            <CoinEmblem size={16} />
            <span>{isLoading ? "Mendaftarkan Akun..." : "REGISTER AKUN BARU"}</span>
          </button>
        </form>

        <div className="mt-5 pt-3 border-t border-st-border-muted text-center text-xs text-st-text-muted">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold hover:underline text-st-primary">Masuk di sini</Link>
        </div>
      </div>
    </div>
  );
}
