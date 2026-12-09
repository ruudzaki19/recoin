"use client";

import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/lib/language";
import RvmShowcaseGraphic from "@/components/RvmShowcaseGraphic";
import { CoinEmblem, ScaleEmblem, WalletPayoutEmblem } from "@/components/Emblems";

const EWALLET_PARTNERS = [
  { id: "GoPay", src: "/ewallet-gopay.png" },
  { id: "OVO", src: "/ewallet-ovo.png" },
  { id: "DANA", src: "/ewallet-dana.png" },
  { id: "ShopeePay", src: "/ewallet-shopeepay.png" },
];

export default function AboutPage() {
  const { language, t } = useLanguage();

  const steps =
    language === "en"
      ? [
          {
            num: "01",
            title: "Connect on RVM Screen",
            desc: "Sign in with your RECOIN email or phone number right on the machine screen.",
          },
          {
            num: "02",
            title: "Sort & Auto-Weigh",
            desc: "Insert cans, food wrappers, or paper into the matching chute for 10g-precision weighing.",
          },
          {
            num: "03",
            title: "Cash Out at Kiosk",
            desc: "Coins sync to your web wallet and can be redeemed anytime to GoPay, OVO, DANA, or ShopeePay.",
          },
        ]
      : [
          {
            num: "01",
            title: "Login di Layar RVM",
            desc: "Masuk dengan email atau nomor HP akun web langsung di layar mesin RVM.",
          },
          {
            num: "02",
            title: "Sortir & Timbang Otomatis",
            desc: "Masukkan kaleng, kemasan makanan, atau kertas ke lubang yang sesuai untuk ditimbang presisi per 10 gram.",
          },
          {
            num: "03",
            title: "Cairkan di Kios Web",
            desc: "Koin masuk ke akun web Anda dan dapat ditukarkan kapan saja ke GoPay, OVO, DANA, atau ShopeePay.",
          },
        ];

  const features =
    language === "en"
      ? [
          "Smart RVM simulation with optical sorting, combo multiplier, and IoT bin capacity monitoring",
          "Instant coin synchronization between the RVM machine and your RECOIN web account",
          "Persistent daily recycling missions with +50 bonus coins upon target completion",
          "Direct e-wallet cash out (GoPay, OVO, DANA, ShopeePay) with full deposit & payout history",
        ]
      : [
          "Demo Smart RVM dengan sensor optik sortir, combo multiplier, & pemantauan kapasitas IoT bin",
          "Sinkronisasi koin langsung antara mesin RVM dan akun web RECOIN Anda",
          "Misi setor harian dengan bonus +50 koin saat target kategori tercapai",
          "Penarikan saldo ke GoPay, OVO, DANA, & ShopeePay disertai riwayat setor dan tarik tunai",
        ];

  return (
    <div className="min-h-screen py-10 sm:py-14 px-4 sm:px-6 text-st-text">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center space-y-2.5 max-w-2xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full border-2 border-st-primary bg-st-pale text-st-primary font-mono text-[11px] font-bold uppercase tracking-widest">
            {language === "en" ? "About Project" : "Tentang Kami"}
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            {language === "en" ? "RECOIN Smart RVM Ecosystem" : "Ekosistem Smart RVM RECOIN"}
          </h1>
          <p className="text-sm text-st-text-muted leading-relaxed">
            {language === "en"
              ? "Turning everyday beverage cans, food packaging, and paper waste into instant digital rewards."
              : "Mengubah sampah kaleng minuman, kemasan makanan, dan kertas menjadi koin bernilai saldo e-wallet secara instan."}
          </p>
        </div>

        {/* Main Showcase: Miniature RVM + Mission Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Miniature RVM like Home Page */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-st-dark bg-st-cream-dark/70 st-shadow">
            <RvmShowcaseGraphic language={language} />
            <p className="mt-4 text-[11px] font-mono font-bold text-st-text-muted text-center">
              {language === "en"
                ? "Click the miniature RVM above to try the interactive demo"
                : "Klik miniatur RVM di atas untuk mencoba demo mesin"}
            </p>
          </div>

          {/* Right: Circular Mission & Core Features */}
          <div className="lg:col-span-7 space-y-5">
            <div className="p-6 rounded-2xl border-2 border-st-dark bg-st-card st-shadow space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-st-pale text-st-primary flex items-center justify-center">
                  <ScaleEmblem size={20} />
                </div>
                <h2 className="text-lg font-extrabold">
                  {language === "en" ? "Our Circular Mission" : "Misi Sirkular Kami"}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-st-text-muted">
                {language === "en"
                  ? "RECOIN is built to encourage responsible waste sorting by giving immediate, measurable incentives. Every aluminium can, snack wrapper, or paper sheet inserted into the Smart RVM is verified by optical sensors, weighed automatically, and converted into coins ready to cash out at Kiosk & Trade."
                  : "RECOIN dirancang untuk membangun kebiasaan memilah sampah dengan memberikan insentif nyata secara langsung. Setiap kaleng aluminium, kemasan makanan, maupun kertas yang dimasukkan ke unit Smart RVM dipindai sensor optik, ditimbang otomatis per 10 gram, lalu dikonversi menjadi koin yang dapat dicairkan di menu Kios & Transaksi."}
              </p>

              <div className="p-4 rounded-xl border border-st-border-muted bg-st-cream space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-st-primary flex items-center gap-1.5">
                  <CoinEmblem size={15} />
                  <span>{language === "en" ? "Key System Features" : "Keunggulan Sistem RECOIN"}</span>
                </h3>
                <ul className="text-xs space-y-2 text-st-text-muted">
                  {features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-st-primary font-bold mt-0.5">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Supported E-Wallets */}
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono font-bold text-st-text-muted mr-1">
                  {language === "en" ? "Payout Partners:" : "Mitra Pencairan:"}
                </span>
                {EWALLET_PARTNERS.map((w) => (
                  <div
                    key={w.id}
                    className="h-8 px-3 rounded-lg border border-st-border-muted bg-white flex items-center justify-center"
                  >
                    <Image src={w.src} alt={w.id} width={72} height={22} className="h-3.5 w-auto object-contain" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3-Step Workflow Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((step) => (
            <div
              key={step.num}
              className="p-5 rounded-xl border-2 border-st-dark bg-st-card st-shadow-sm space-y-2"
            >
              <span className="inline-block px-2.5 py-0.5 rounded bg-st-amber-light text-st-amber font-mono text-xs font-extrabold">
                STEP {step.num}
              </span>
              <h3 className="text-sm font-extrabold">{step.title}</h3>
              <p className="text-xs text-st-text-muted leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/demo"
            className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider bg-st-primary text-white border-2 border-st-dark st-shadow-sm hover:opacity-90 active:scale-95 inline-flex items-center gap-2"
          >
            <ScaleEmblem size={16} />
            <span>{t.btnDeposit}</span>
          </Link>
          <Link
            href="/kiosk"
            className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider bg-st-amber text-white border-2 border-amber-700 st-shadow-sm hover:opacity-90 active:scale-95 inline-flex items-center gap-2"
          >
            <WalletPayoutEmblem size={16} />
            <span>{t.btnWithdraw}</span>
          </Link>
          <Link
            href="/"
            className="px-5 py-3 rounded-xl font-mono font-bold text-xs border-2 border-st-border-muted bg-st-card text-st-text-muted hover:border-st-dark active:scale-95"
          >
            ← {t.btnBackHome}
          </Link>
        </div>
      </div>
    </div>
  );
}
