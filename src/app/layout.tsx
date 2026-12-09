import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import SplashScreen from "@/components/SplashScreen";
import PageTransition from "@/components/PageTransition";
import { LanguageProvider } from "@/lib/language";
import { ThemeProvider } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "RECOIN - Reverse Vending Machine",
  description: "Tukar sampah kaleng dan kemasan menjadi saldo e-wallet instan",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-st-cream text-st-text min-h-screen flex flex-col antialiased relative overflow-x-hidden" style={{ fontFamily: "'Sora', sans-serif" }}>
        {/* Live Motion Industrial Background */}
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute inset-0 bg-live-grid" />
          <div className="absolute -top-16 -left-16 w-72 h-72 rounded-full border-[3px] border-dashed border-st-primary/25 animate-bg-float" />
          <div className="absolute top-[38%] -right-20 w-80 h-80 rounded-full border-[3px] border-st-amber/20 animate-bg-float-rev" />
          <div className="absolute -bottom-20 left-[15%] w-64 h-64 rounded-full border-[3px] border-dashed border-st-primary/20 animate-bg-float" />
        </div>

        <ThemeProvider>
          <LanguageProvider>
            <SplashScreen />
            <Navbar />
            <main className="flex-1 relative z-10">
              <PageTransition>{children}</PageTransition>
            </main>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
