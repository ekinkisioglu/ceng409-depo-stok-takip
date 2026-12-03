"use client";

import { useMenuBaglami } from "@/components/menu-baglami";

export function MobilMenuButonu() {
  const { ac } = useMenuBaglami();
  return (
    <button
      type="button"
      onClick={ac}
      aria-label="Menü"
      className="text-xl leading-none text-slate-700 md:hidden"
    >
      ☰
    </button>
  );
}
