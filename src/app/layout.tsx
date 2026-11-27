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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-st-cream text-st-text min-h-screen flex flex-col antialiased" style={{ fontFamily: "'Sora', sans-serif" }}>
        <ThemeProvider>
          <LanguageProvider>
            <SplashScreen />
            <Navbar />
            <main className="flex-1">
              <PageTransition>{children}</PageTransition>
            </main>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
