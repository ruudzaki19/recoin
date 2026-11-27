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
      }, 480);
      return () => clearTimeout(hideTimer);
    }, 1450);

    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-st-primary transition-all duration-500 ease-out ${
        fadeOut ? "opacity-0 scale-105 pointer-events-none" : "opacity-100 scale-100 pointer-events-auto"
      }`}
    >
      {/* Live Motion Animated Grid Background */}
      <div className="absolute inset-0 splash-grid-bg pointer-events-none" />

      {/* Live Motion Floating Eco Rings & Shapes */}
      <div className="absolute top-[14%] left-[10%] w-24 h-24 rounded-full border-2 border-dashed border-white/20 animate-splash-float-1 pointer-events-none" />
      <div className="absolute bottom-[16%] right-[12%] w-32 h-32 rounded-full border-2 border-white/15 animate-splash-float-2 pointer-events-none" />
      <div className="absolute top-[22%] right-[18%] w-4 h-4 rounded-full bg-amber-400/50 animate-ping pointer-events-none" />
      <div className="absolute bottom-[24%] left-[18%] w-3 h-3 rounded-full bg-st-light/70 animate-pulse pointer-events-none" />

      {/* Center Rotating Orbit + Logo RECOIN Only (No Box) */}
      <div className="relative flex items-center justify-center">
        <div className="absolute w-72 h-72 sm:w-88 sm:h-88 rounded-full border border-dashed border-white/25 animate-splash-spin pointer-events-none" />
        <div className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-white/15 animate-splash-spin-rev pointer-events-none" />

        <div className="relative z-10 w-64 sm:w-80 animate-splash-logo flex items-center justify-center">
          <Image
            src="/logo-recoin.png"
            alt="RECOIN Logo"
            width={560}
            height={180}
            priority
            className="w-full h-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
          />
        </div>
      </div>
    </div>
  );
}
