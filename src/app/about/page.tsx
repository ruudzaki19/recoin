"use client";

import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="min-h-screen py-14 px-6 bg-st-cream text-st-text">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <span className="text-st-primary font-mono text-xs font-bold uppercase tracking-widest">
            Tentang Proyek
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold">RECOIN Ecosystem</h1>
        </div>

        <div className="p-6 rounded-xl border-2 border-st-dark bg-st-card st-shadow space-y-5">
          <div className="space-y-2">
            <h2 className="text-lg font-bold">Misi Sirkular Kami</h2>
            <p className="text-sm leading-relaxed text-st-text-muted">
              RECOIN dirancang untuk mengatasi kebiasaan membuang sampah sembarangan dengan memberikan insentif langsung. Setiap kaleng aluminium, kemasan makanan, atau kertas/kardus yang dimasukkan ke dalam unit Smart RVM di menu Demo dipindai sensor optik, ditimbang otomatis, dan dikonversi menjadi koin untuk dicairkan ke saldo GoPay, OVO, DANA, atau ShopeePay di Kios & Transaksi.
            </p>
          </div>

          <div className="p-4 rounded-lg border-2 border-st-border-muted bg-st-cream">
            <h3 className="text-sm font-bold mb-2">⚡ Fitur Utama Sistem:</h3>
            <ul className="text-xs space-y-1.5 list-disc list-inside text-st-text-muted">
              <li>Demo Smart RVM dengan sensor optik AI, combo multiplier, & telemetri IoT bin</li>
              <li>Penyaluran saldo otomatis ke GoPay, OVO, DANA, dan ShopeePay di Kios & Transaksi</li>
              <li>Misi harian & kalkulator penghematan jejak karbon (CO₂)</li>
              <li>Dukungan multi-bahasa (ID / EN) & mode gelap/terang</li>
            </ul>
          </div>
        </div>

        <div className="text-center pt-1">
          <Link href="/" className="text-xs font-mono transition hover:text-st-primary text-st-text-muted">
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
