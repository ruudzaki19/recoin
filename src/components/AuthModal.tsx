"use client";

import { useState } from "react";
import { loginUser, registerUser, getActiveUser, UserAccount } from "@/lib/storage";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: UserAccount) => void;
}

export default function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    if (mode === "login") {
      const res = loginUser(email, password);
      setIsLoading(false);
      if (res.success) {
        const active = getActiveUser();
        if (active && onSuccess) onSuccess(active);
        onClose();
      } else {
        setErrorMsg(res.message);
      }
    } else {
      if (!fullName.trim() || !phone.trim()) {
        setIsLoading(false);
        setErrorMsg("Nama lengkap dan nomor HP wajib diisi.");
        return;
      }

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

      setIsLoading(false);
      if (res.success) {
        const active = getActiveUser();
        if (active && onSuccess) onSuccess(active);
        onClose();
      } else {
        setErrorMsg(res.message);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-page-fade">
      <div className="w-full max-w-md rounded-xl border-2 border-st-dark p-6 st-shadow relative bg-st-card text-st-text animate-scale-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 text-sm p-1 transition opacity-70 hover:opacity-100 cursor-pointer"
        >
          ✕
        </button>

        <div className="text-center mb-5">
          <h2 className="text-xl font-bold text-st-text">
            {mode === "login" ? "Masuk ke Akun RECOIN" : "Daftar Akun Baru"}
          </h2>
          <p className="text-xs mt-1 text-st-text-muted">
            {mode === "login"
              ? "Masuk dengan Email atau Nomor HP untuk melanjutkan transaksi."
              : "Buat akun untuk mengumpulkan koin dari sampah daur ulang."}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg border-2 border-red-400/50 text-xs text-center font-medium bg-red-500/10 text-red-500"
          >
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <div>
              <label
                htmlFor="modal-fullname"
                className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted"
              >
                Nama Lengkap
              </label>
              <input
                id="modal-fullname"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                placeholder="Nama lengkap"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border-2 border-st-border-muted text-base sm:text-sm outline-none focus:border-st-primary bg-st-cream text-st-text"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="modal-identifier"
              className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted"
            >
              {mode === "login" ? "Email atau Nomor HP" : "Email"}
            </label>
            <input
              id="modal-identifier"
              name="identifier"
              type={mode === "login" ? "text" : "email"}
              required
              autoComplete={mode === "login" ? "username" : "email"}
              spellCheck={false}
              placeholder={mode === "login" ? "nama@email.com atau 08xxxxxxxxxx" : "nama@email.com"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border-2 border-st-border-muted text-base sm:text-sm outline-none focus:border-st-primary bg-st-cream text-st-text"
            />
          </div>

          {mode === "register" && (
            <div>
              <label
                htmlFor="modal-phone"
                className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted"
              >
                Nomor HP
              </label>
              <input
                id="modal-phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                placeholder="08xxxxxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border-2 border-st-border-muted text-base sm:text-sm font-mono outline-none focus:border-st-primary bg-st-cream text-st-text"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="modal-password"
              className="text-[11px] font-semibold uppercase tracking-wider block mb-1 text-st-text-muted"
            >
              Kata Sandi
            </label>
            <input
              id="modal-password"
              name="password"
              type="password"
              required
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border-2 border-st-border-muted text-base sm:text-sm outline-none focus:border-st-primary bg-st-cream text-st-text"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 rounded-lg font-bold text-xs uppercase tracking-wider text-white transition shadow-sm cursor-pointer disabled:opacity-50 bg-st-primary border-2 border-st-dark active:scale-[0.98]"
          >
            {isLoading ? "Memproses..." : mode === "login" ? "Masuk Sekarang" : "Daftar Akun"}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-st-border-muted text-center text-xs text-st-text-muted">
          {mode === "login" ? (
            <span>
              Belum punya akun?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMsg("");
                }}
                className="font-semibold underline cursor-pointer text-st-primary"
              >
                Daftar di sini
              </button>
            </span>
          ) : (
            <span>
              Sudah punya akun?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg("");
                }}
                className="font-semibold underline cursor-pointer text-st-primary"
              >
                Masuk di sini
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
