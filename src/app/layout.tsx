import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { BaglantiUyarisi } from "@/components/baglanti-uyarisi";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Depo Stok Takip",
  description: "CENG 409 - Mobil Depo ve Stok Takip Sistemi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <BaglantiUyarisi />
        {children}
      </body>
    </html>
  );
}
