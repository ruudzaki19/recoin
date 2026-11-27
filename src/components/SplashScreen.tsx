"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

export default function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFadeOut(true);
      const hideTimer = setTimeout(() => {
        setVisible(false);
      }, 450);
      return () => clearTimeout(hideTimer);
    }, 1250);

    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-st-cream px-6 transition-all duration-500 ease-out ${
        fadeOut ? "opacity-0 scale-[1.02] pointer-events-none" : "opacity-100 scale-100 pointer-events-auto"
      }`}
    >
      <div className="w-full max-w-sm rounded-xl border-2 border-st-dark bg-st-card p-8 st-shadow-lg flex flex-col items-center text-center">
        <div className="w-56 sm:w-64 flex items-center justify-center mb-3 bg-st-primary rounded-lg p-4 border-2 border-st-dark">
          <Image
            src="/logo-recoin.png"
            alt="RECOIN Logo"
            width={480}
            height={160}
            priority
            className="w-full h-auto object-contain"
          />
        </div>

        <p className="text-st-primary font-mono text-[11px] uppercase tracking-[0.25em] font-bold mt-2">
          Recycle Waste • Earn Coin
        </p>

        <div className="w-full h-2.5 bg-st-cream-dark rounded-md mt-6 overflow-hidden border-2 border-st-dark">
          <div className="h-full bg-st-primary animate-splash-progress"></div>
        </div>
      </div>
    </div>
  );
}
