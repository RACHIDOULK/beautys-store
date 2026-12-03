import type { Metadata } from "next";
import { El_Messiri, Geist, Geist_Mono } from "next/font/google";
import { CartProvider } from "@/context/CartContext";
import WhatsAppButton from "@/components/WhatsAppButton";
import Footer from "@/components/Footer";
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
  weight: ["500", "600"],
  variable: "--font-el-messiri",
});

export const metadata: Metadata = {
  title: "Beautys Morocco",
  description: "Votre destination beauté au Maroc.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${elMessiri.variable} min-h-full flex flex-col`}
      >
        <CartProvider>
          <div className="flex-1">
            {children}
          </div>
          <Footer />
          <WhatsAppButton />
        </CartProvider>
      </body>
    </html>
  );
}
