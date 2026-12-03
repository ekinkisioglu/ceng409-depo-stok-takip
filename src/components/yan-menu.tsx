"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CikisButonu } from "@/components/cikis-butonu";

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

const ROL_ETIKETI: Record<string, string> = {
  depo_personeli: "Depo Personeli",
  depo_sorumlusu: "Depo Sorumlusu",
};

export function YanMenu({ rol, adSoyad }: { rol: string; adSoyad: string }) {
  const pathname = usePathname();
  const ogeler = rol === "depo_sorumlusu" ? [...ORTAK_OGELER, ...SORUMLU_OGELER] : ORTAK_OGELER;

  return (
    <nav className="flex w-28 shrink-0 flex-col border-r border-zinc-200 bg-zinc-50">
      <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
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
      </div>

      {adSoyad ? (
        <div className="flex flex-col gap-2 border-t border-zinc-200 p-2">
          <div className="flex flex-col gap-1 rounded-md bg-white px-2 py-2">
            <span className="truncate text-[11px] font-semibold text-zinc-900">
              {adSoyad}
            </span>
            <span className="w-fit rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-medium text-amber-800">
              {ROL_ETIKETI[rol] ?? rol}
            </span>
          </div>
          <CikisButonu
            etiket="Çıkış Yap"
            className="w-full rounded-md bg-zinc-900 px-2 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"
          />
        </div>
      ) : null}
    </nav>
  );
}
