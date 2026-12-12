import type { Metadata } from "next";
import { Suspense } from "react";
import {
  El_Messiri,
  Plus_Jakarta_Sans,
  Geist,
  Geist_Mono,
} from "next/font/google";
import { CartProvider } from "@/context/CartContext";
import Header from "@/components/Header";
import StoreFooter from "@/components/StoreFooter";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const elMessiri = El_Messiri({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-el-messiri",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-menu",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Beautys.ma | Soins & Cosmétiques Authentiques au Maroc",
  description:
    "Découvrez ISDIN, CeraVe, The Ordinary et La Roche-Posay avec livraison rapide partout au Maroc et paiement à la livraison.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${elMessiri.variable} ${jakarta.variable}`}
    >
      <body
        style={{ fontFamily: "var(--font-menu), sans-serif" }}
      className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen w-full flex-col overflow-x-hidden bg-white text-[#1F1F1F] antialiased`}
      >
        <CartProvider>
        <Suspense fallback={null}>
          <Header />
        </Suspense>
          <main className="w-full flex-grow">{children}</main>
        <Suspense fallback={null}>
          <StoreFooter />
        </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
