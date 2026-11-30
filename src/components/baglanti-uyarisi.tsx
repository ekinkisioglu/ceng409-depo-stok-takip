"use client";

import { useSyncExternalStore } from "react";

function abone(geriCagir: () => void) {
  window.addEventListener("online", geriCagir);
  window.addEventListener("offline", geriCagir);
  return () => {
    window.removeEventListener("online", geriCagir);
    window.removeEventListener("offline", geriCagir);
  };
}

function anlikDurum() {
  return !navigator.onLine;
}

function sunucuDurumu() {
  return false;
}

export function BaglantiUyarisi() {
  const cevrimdisi = useSyncExternalStore(abone, anlikDurum, sunucuDurumu);

  if (!cevrimdisi) return null;

  return (
    <div className="bg-red-600 px-4 py-2 text-center text-sm font-medium text-white">
      ⚠ Bağlantı yok — internete geri bağlanana kadar işlem gönderemezsiniz.
    </div>
  );
}
