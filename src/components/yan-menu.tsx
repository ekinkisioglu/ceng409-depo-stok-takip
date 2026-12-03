"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CikisButonu } from "@/components/cikis-butonu";
import { useMenuBaglami } from "@/components/menu-baglami";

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
  const { acik, kapat } = useMenuBaglami();
  const ogeler = rol === "depo_sorumlusu" ? [...ORTAK_OGELER, ...SORUMLU_OGELER] : ORTAK_OGELER;

  return (
    <>
      {/* Mobilde menü açıkken arkayı karartan katman — masaüstünde hiç görünmez. */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 md:hidden ${
          acik ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={kapat}
        aria-hidden="true"
      />

      <nav
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-zinc-200 bg-zinc-50 transition-transform duration-200 md:sticky md:top-0 md:h-screen md:w-28 md:translate-x-0 ${
          acik ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
          {ogeler.map((o) => {
            const aktif = pathname === o.href;
            return (
              <Link
                key={o.href}
                href={o.href}
                onClick={kapat}
                className={`rounded-md px-2 py-2 text-sm font-medium leading-tight md:text-[11px] ${
                  aktif ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                {o.label}
              </Link>
            );
          })}
        </div>

        {adSoyad ? (
          <div className="flex shrink-0 flex-col gap-2 border-t border-zinc-200 p-2">
            <div className="flex flex-col gap-1 rounded-md bg-white px-2 py-2">
              <span className="truncate text-xs font-semibold text-zinc-900 md:text-[11px]">
                {adSoyad}
              </span>
              <span className="w-fit rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 md:text-[9px]">
                {ROL_ETIKETI[rol] ?? rol}
              </span>
            </div>
            <CikisButonu
              etiket="Çıkış Yap"
              className="w-full rounded-md bg-zinc-900 px-2 py-2 text-xs font-semibold text-white disabled:opacity-50 md:py-1.5 md:text-[11px]"
            />
          </div>
        ) : null}
      </nav>
    </>
  );
}
