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
  { href: "/gorev-ata", label: "Görev Atama" },
  { href: "/urun-ekle", label: "+ Yeni Ürün Ekle" },
];

const ROL_ETIKETI: Record<string, string> = {
  depo_personeli: "Depo Personeli",
  depo_sorumlusu: "Depo Sorumlusu",
};

export function YanMenu({ rol, adSoyad }: { rol: string; adSoyad: string }) {
  const pathname = usePathname();
  const { acik, kapat } = useMenuBaglami();
  // Sorumlu bu sayfada personele verdiği görevleri izler; adı personelinkinden farklıdır.
  const ogeler =
    rol === "depo_sorumlusu"
      ? [
          ...ORTAK_OGELER.map((o) =>
            o.href === "/gorevler" ? { ...o, label: "Verilen Görevler" } : o,
          ),
          ...SORUMLU_OGELER,
        ]
      : ORTAK_OGELER;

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
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50 transition-transform duration-200 md:sticky md:top-0 md:h-screen md:w-60 md:translate-x-0 ${
          acik ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 px-3 py-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-sm">
            📦
          </span>
          <span className="text-sm font-semibold text-slate-900">Depo Takip</span>
        </div>
        <div className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {ogeler.map((o) => {
            const aktif = pathname === o.href;
            return (
              <Link
                key={o.href}
                href={o.href}
                onClick={kapat}
                className={`rounded-md px-3 py-2.5 text-sm font-medium leading-tight ${
                  aktif ? "bg-indigo-600 hover:bg-indigo-700 text-white" : "text-slate-700 hover:bg-slate-200"
                }`}
              >
                {o.label}
              </Link>
            );
          })}
        </div>

        {adSoyad ? (
          <div className="flex shrink-0 flex-col gap-2 border-t border-slate-200 p-3">
            <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                {adSoyad
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <span className="truncate text-sm font-semibold text-slate-900">
                  {adSoyad}
                </span>
                <span className="w-fit rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  {ROL_ETIKETI[rol] ?? rol}
                </span>
              </div>
            </div>
            <CikisButonu
              etiket="Çıkış Yap"
              className="w-full rounded-md bg-indigo-600 hover:bg-indigo-700 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            />
          </div>
        ) : null}
      </nav>
    </>
  );
}
