"use client";

export type DisaAktarSatiri = {
  tarih: string;
  tur: string;
  urun: string;
  miktar: number;
  kaynak: string;
  hedef: string;
  kullanici: string;
  durum: string;
};

function csvHucre(deger: string | number) {
  const metin = String(deger);
  if (/[",\n;]/.test(metin)) {
    return `"${metin.replace(/"/g, '""')}"`;
  }
  return metin;
}

export function ExcelAktarButonu({ satirlar }: { satirlar: DisaAktarSatiri[] }) {
  function disaAktar() {
    const basliklar = [
      "Tarih",
      "Tür",
      "Ürün",
      "Miktar",
      "Kaynak",
      "Hedef",
      "Kullanıcı",
      "Durum",
    ];
    const satirMetinleri = satirlar.map((s) =>
      [s.tarih, s.tur, s.urun, s.miktar, s.kaynak, s.hedef, s.kullanici, s.durum]
        .map(csvHucre)
        .join(";"),
    );
    // Excel'in Türkçe karakterleri doğru göstermesi için UTF-8 BOM eklenir.
    const csv = "﻿" + [basliklar.join(";"), ...satirMetinleri].join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hareket-gecmisi-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={disaAktar}
      disabled={satirlar.length === 0}
      className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
    >
      Excel&apos;e Aktar
    </button>
  );
}
