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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!fullName.trim() || !phone.trim() || !email.trim() || !password) {
      setErrorMsg("Harap isi seluruh formulir pendaftaran.");
      return;
    }
    setIsLoading(true);
    const res = registerUser({
      id: "REC-" + Date.now().toString(36).toUpperCase(),
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      phone: phone.trim(),
      coinBalance: 0,
      totalCoinsEarned: 0,
      totalRupiahWithdrawn: 0,
      totalGrams: 0,
      missionCounts: { can: 0, snack: 0, paper: 0 },
      createdAt: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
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
            Buat akun untuk setor sampah di RVM dan kumpulkan koin ke dompet web Anda.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg border-2 border-red-400/50 bg-red-500/10 text-red-500 text-xs text-center font-medium"
          >
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="register-fullname"
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted"
            >
              Nama Lengkap
            </label>
            <input
              id="register-fullname"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              enterKeyHint="next"
              placeholder="Masukkan nama lengkap"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-base sm:text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition focus:border-st-primary"
            />
          </div>

          <div>
            <label
              htmlFor="register-phone"
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted"
            >
              Nomor HP
            </label>
            <input
              id="register-phone"
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              enterKeyHint="next"
              placeholder="08xxxxxxxxxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-base sm:text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition font-mono focus:border-st-primary"
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted"
            >
              Email
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-base sm:text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition focus:border-st-primary"
            />
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1 text-st-text-muted"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                enterKeyHint="done"
                placeholder="Buat kata sandi aman"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg px-4 py-3 text-base sm:text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition pr-11 focus:border-st-primary"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 p-1 text-st-text-muted cursor-pointer"
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 rounded-lg font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] bg-st-amber text-white border-2 border-amber-700"
          >
            <CoinEmblem size={16} />
            <span>{isLoading ? "Mendaftarkan Akun..." : "REGISTER AKUN BARU"}</span>
          </button>
        </form>

        <div className="mt-5 pt-3 border-t border-st-border-muted text-center text-xs text-st-text-muted">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold hover:underline text-st-primary">
            Masuk di sini
          </Link>
        </div>
      </div>
    </div>
  );
}
