"use client";

import Link from "next/link";
import { useState } from "react";

const MENU_OGELERI = [
  { href: "/ana-sayfa", label: "Ana Ekran" },
  { href: "/urun-ara", label: "Ürün Ara" },
  { href: "/stok-giris", label: "Stok Girişi" },
  { href: "/stok-cikis", label: "Stok Çıkışı" },
  { href: "/transfer", label: "Transfer" },
  { href: "/sayim", label: "Sayım" },
  { href: "/gecmis", label: "Stok Sorgula / Geçmiş" },
  { href: "/gorevler", label: "Görevlerim" },
  { href: "/depo-doluluk", label: "Depo Doluluk" },
  { href: "/yonetim", label: "Yönetim Paneli" },
  { href: "/gorev-ata", label: "+ Yeni Görev Ata" },
  { href: "/urun-ekle", label: "+ Yeni Ürün Ekle" },
];

export function KayarMenu() {
  const [acik, setAcik] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        aria-label="Menü"
        className="text-xl leading-none text-zinc-700"
      >
        ☰
      </button>

      <div
        className={`fixed inset-0 z-50 flex transition-opacity duration-200 ${
          acik ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!acik}
      >
        <div
          className="absolute inset-0 bg-black/40"
          onClick={() => setAcik(false)}
        />
        <nav
          className={`relative flex h-full w-64 flex-col gap-1 overflow-y-auto bg-white p-4 shadow-lg transition-transform duration-200 ${
            acik ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-zinc-900">Menü</span>
            <button
              type="button"
              onClick={() => setAcik(false)}
              aria-label="Menüyü kapat"
              className="text-xl leading-none text-zinc-500"
            >
              ×
            </button>
          </div>
          {MENU_OGELERI.map((o) => (
            <Link
              key={o.href}
              href={o.href}
              onClick={() => setAcik(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {o.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
