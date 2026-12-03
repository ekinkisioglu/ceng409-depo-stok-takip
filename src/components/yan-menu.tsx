"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ORTAK_OGELER = [
  { href: "/ana-sayfa", label: "Ana Ekran" },
  { href: "/urun-ara", label: "Ürün Ara" },
  { href: "/stok-giris", label: "Stok Girişi" },
  { href: "/stok-cikis", label: "Stok Çıkışı" },
  { href: "/transfer", label: "Transfer" },
  { href: "/sayim", label: "Sayım" },
  { href: "/gecmis", label: "Stok Sorgula / Geçmiş" },
  { href: "/gorevler", label: "Görevlerim" },
  { href: "/depo-doluluk", label: "Depo Doluluk" },
];

const SORUMLU_OGELER = [
  { href: "/yonetim", label: "Yönetim Paneli" },
  { href: "/gorev-ata", label: "+ Yeni Görev Ata" },
  { href: "/urun-ekle", label: "+ Yeni Ürün Ekle" },
];

export function YanMenu({ rol }: { rol: string }) {
  const pathname = usePathname();
  const ogeler = rol === "depo_sorumlusu" ? [...ORTAK_OGELER, ...SORUMLU_OGELER] : ORTAK_OGELER;

  return (
    <nav className="flex w-28 shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-zinc-200 bg-zinc-50 p-2">
      {ogeler.map((o) => {
        const aktif = pathname === o.href;
        return (
          <Link
            key={o.href}
            href={o.href}
            className={`rounded-md px-2 py-2 text-[11px] font-medium leading-tight ${
              aktif ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
