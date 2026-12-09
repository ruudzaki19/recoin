"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";
import { getActiveUser, logoutUser, UserAccount } from "@/lib/storage";
import { useLanguage } from "@/lib/language";
import { useTheme } from "@/lib/theme";
import { CoinEmblem } from "@/components/Emblems";

export default function Navbar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState<UserAccount | null>(null);
  const [profileDropdownPath, setProfileDropdownPath] = useState<string | null>(null);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);

  const profileDropdown = profileDropdownPath === pathname;
  const mobileMenuOpen = mobileMenuPath === pathname;
  const setProfileDropdown = (open: boolean) => setProfileDropdownPath(open ? pathname : null);
  const setMobileMenuOpen = (open: boolean) => setMobileMenuPath(open ? pathname : null);

  useEffect(() => {
    const syncUser = () => setUser(getActiveUser());
    syncUser();
    window.addEventListener("recoin_user_updated", syncUser);
    window.addEventListener("storage", syncUser);
    return () => {
      window.removeEventListener("recoin_user_updated", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, [pathname]);

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setProfileDropdown(false);
    setMobileMenuOpen(false);
    window.location.reload();
  };

  const navLinks = [
    { name: t.navHome, href: "/" },
    { name: t.navDemo, href: "/demo" },
    { name: t.navCatalog, href: "/catalog" },
    { name: t.navKiosk, href: "/kiosk" },
    { name: t.navAbout, href: "/about" },
  ];

  return (
    <header
      className="sticky top-0 z-50 w-full border-b-2 border-st-dark"
      style={{ backgroundColor: "var(--st-navbar)" }}
    >
      <div className="w-full px-3 sm:px-6 h-16 sm:h-[76px] flex items-center justify-between gap-2">
        {/* LOGO */}
        <Link href="/" className="flex items-center group shrink-0 active:opacity-75">
          <div className="relative h-14 sm:h-16 w-40 sm:w-52 overflow-hidden flex items-center justify-start">
            <Image
              src="/logo-recoin.png"
              alt="RECOIN Logo"
              width={480}
              height={480}
              priority
              className="w-52 h-52 sm:w-64 sm:h-64 -ml-7 sm:-ml-9 translate-y-[2%] max-w-none shrink-0 object-contain group-hover:scale-105 transition-transform duration-200"
            />
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6">
          {navLinks.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-semibold transition-all duration-200 pb-0.5 active:opacity-60 active:scale-95 ${
                  isActive
                    ? "text-white border-b-2 border-white"
                    : "text-white/75 hover:text-white"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-sm bg-white/10 border border-white/25 text-white hover:bg-white/20 active:scale-90 active:opacity-75 cursor-pointer"
            title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
            aria-label="Toggle Dark/Light Mode"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setProfileDropdown(!profileDropdown)}
                className="flex items-center gap-2.5 p-1.5 pl-3 rounded-xl bg-white/10 border border-white/20 transition hover:bg-white/15 active:scale-[0.97] cursor-pointer"
              >
                <div className="text-right">
                  <div className="text-xs font-semibold text-white max-w-[120px] truncate">
                    {user.fullName}
                  </div>
                  <div className="text-[11px] font-mono text-amber-300 font-bold flex items-center justify-end gap-1">
                    <CoinEmblem size={12} />
                    <span>{(user.coinBalance || 0).toLocaleString("id-ID")} RECOIN</span>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/30 flex items-center justify-center text-xs font-bold bg-white/10 text-white">
                  {user.avatarUrl ? (
                    <Image src={user.avatarUrl} alt={user.fullName} width={32} height={32} className="w-full h-full object-cover" unoptimized />
                  ) : (
                    (user.fullName || "U").charAt(0).toUpperCase()
                  )}
                </div>
              </button>

              {profileDropdown && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border-2 border-st-dark p-4 st-shadow z-50 bg-st-card text-st-text animate-scale-up">
                  <div className="border-b pb-3 mb-3 border-st-border-muted">
                    <span className="text-[10px] font-mono uppercase tracking-wider block text-st-primary font-semibold">
                      {t.navWalletTitle}
                    </span>
                    <p className="text-sm font-bold text-st-text truncate">{user.fullName}</p>
                    <div className="mt-2 p-2 rounded-lg bg-st-pale border border-st-light/40 flex items-center justify-between">
                      <span className="text-xs text-st-primary font-medium">{t.navCoinBalance}</span>
                      <span className="text-sm font-bold text-st-amber font-mono tabular-nums">
                        🪙 {(user.coinBalance || 0).toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 mb-3">
                    <Link
                      href="/profile#history"
                      onClick={() => setProfileDropdown(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold bg-st-pale border-st-primary/35 text-st-primary hover:opacity-90 active:scale-[0.98]"
                    >
                      <span>📜</span>
                      <span>{t.navHistoryAction}</span>
                    </Link>
                    <Link
                      href="/profile"
                      onClick={() => setProfileDropdown(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium bg-st-cream border-st-border-muted text-st-text hover:border-st-primary active:scale-[0.98]"
                    >
                      <span>⚙️</span>
                      <span>{t.navManageProfile}</span>
                    </Link>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="w-full py-2 rounded-lg border-2 border-red-300 text-xs font-semibold text-red-600 bg-red-500/10 hover:bg-red-500/20 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>{t.navLogout}</span>
                    <span>⏻</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="text-xs font-medium text-white/85 hover:text-white active:opacity-60 px-2 py-1.5"
              >
                {t.navLogin}
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 text-xs font-bold tracking-wide rounded-lg bg-st-card text-st-primary border border-st-dark hover:opacity-90 active:scale-95 shadow-sm"
              >
                {t.navRegister}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="md:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-base bg-white/10 border border-white/25 text-white active:scale-90 active:opacity-75 cursor-pointer"
            aria-label="Toggle Dark/Light Mode"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold text-white bg-white/10 border border-white/20 active:scale-95 transition cursor-pointer"
            aria-label="Open Navigation Menu"
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t-2 border-st-dark px-5 py-5 space-y-3 bg-st-card text-st-text shadow-xl animate-page-fade">
          {user && (
            <div className="p-3 rounded-xl bg-st-pale border border-st-light/40 flex items-center justify-between mb-2">
              <div>
                <span className="text-[10px] uppercase font-mono tracking-wider block text-st-text-muted">
                  {user.fullName}
                </span>
                <span className="text-sm font-bold font-mono inline-flex items-center gap-1 mt-0.5 text-st-amber">
                  <CoinEmblem size={14} />
                  {(user.coinBalance || 0).toLocaleString("id-ID")} RECOIN
                </span>
              </div>
              <Link
                href="/profile"
                className="px-3 py-1.5 rounded-lg border-2 border-st-primary text-xs font-semibold text-st-primary active:scale-95"
              >
                Profil
              </Link>
            </div>
          )}

          <nav className="flex flex-col space-y-1">
            {navLinks.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2.5 rounded-lg text-sm font-semibold transition flex items-center justify-between active:opacity-70 active:scale-[0.98] ${
                    isActive ? "bg-st-pale text-st-primary" : "text-st-text hover:bg-st-cream-dark"
                  }`}
                >
                  <span>{item.name}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-st-primary"></span>}
                </Link>
              );
            })}
          </nav>

          <div className="h-px bg-st-border-muted" />

          {user ? (
            <div className="space-y-2 pt-1">
              <Link
                href="/profile#history"
                className="block text-center py-3 text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm bg-st-primary text-white active:scale-[0.98]"
              >
                {t.navHistoryAction}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 text-xs font-semibold rounded-lg border-2 border-red-400/50 text-red-500 bg-red-500/10 cursor-pointer active:scale-[0.98]"
              >
                {t.navLogout}
              </button>
            </div>
          ) : (
            <div className="flex gap-2.5 pt-1">
              <Link
                href="/login"
                className="flex-1 text-center py-2.5 text-xs font-semibold rounded-lg border-2 border-st-border-muted text-st-text active:scale-95"
              >
                {t.navLogin}
              </Link>
              <Link
                href="/register"
                className="flex-1 text-center py-2.5 text-xs font-bold rounded-lg bg-st-primary text-white active:scale-95"
              >
                {t.navRegister}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
