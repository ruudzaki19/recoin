"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginUser } from "@/lib/storage";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!identifier.trim() || !password) {
      setErrorMsg("Silakan lengkapi email / nomor HP dan password.");
      return;
    }
    setIsLoading(true);
    const res = loginUser(identifier, password);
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
          <h1 className="text-2xl font-extrabold">Selamat Datang Kembali</h1>
          <p className="text-xs mt-1 text-st-text-muted">
            Masuk dengan Email atau Nomor HP untuk memantau saldo dan riwayat setor sampah.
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-identifier"
              className="block text-[11px] font-bold uppercase tracking-wider mb-1 text-st-text-muted"
            >
              Email atau Nomor HP
            </label>
            <input
              id="login-identifier"
              name="identifier"
              type="text"
              required
              autoComplete="username"
              spellCheck={false}
              autoCapitalize="none"
              enterKeyHint="next"
              placeholder="nama@email.com atau 08xxxxxxxxxx"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-base sm:text-sm outline-none border-2 border-st-border-muted bg-st-cream text-st-text transition focus:border-st-primary"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-[11px] font-bold uppercase tracking-wider mb-1 text-st-text-muted"
            >
              Kata Sandi
            </label>
            <div className="relative flex items-center">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                enterKeyHint="done"
                placeholder="••••••••"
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
                title={showPassword ? "Sembunyikan" : "Lihat"}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 rounded-lg bg-st-primary text-white font-bold text-xs uppercase tracking-wider transition shadow-sm border-2 border-st-dark active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {isLoading ? "Memeriksa Akun..." : "MASUK KE AKUN →"}
          </button>
        </form>

        <div className="mt-5 pt-3 border-t border-st-border-muted text-center text-xs text-st-text-muted">
          Belum punya akun?{" "}
          <Link href="/register" className="text-st-amber font-bold hover:underline">
            Daftar sekarang
          </Link>
        </div>
      </div>
    </div>
  );
}
