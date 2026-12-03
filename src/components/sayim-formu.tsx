"use client";

import { useMemo, useState } from "react";
import { ComboBox } from "@/components/combo-box";
import { BarkodButonu } from "@/components/barkod-butonu";
import { createClient } from "@/lib/supabase/client";
import type { Konum, StokSatiri } from "@/lib/referans-veri";

type FormAlanlari = {
  urun_kodu: string;
  depo_kodu: string;
  raf_kodu: string;
  miktar: string;
  not: string;
};

type Props = {
  urunler: { code: string; name: string; category: string }[];
  depolar: { code: string; name: string }[];
  konumlar: Konum[];
  stoklar: StokSatiri[];
  kendiDepoKodlari: string[];
};

export function SayimFormu({ urunler, depolar, konumlar, stoklar, kendiDepoKodlari }: Props) {
  const depoSinirli = kendiDepoKodlari.length > 0;
  const bosForm: FormAlanlari = {
    urun_kodu: "",
    depo_kodu: kendiDepoKodlari.length === 1 ? kendiDepoKodlari[0] : "",
    raf_kodu: "",
    miktar: "",
    not: "",
  };

  const [form, setForm] = useState<FormAlanlari>(bosForm);
  const [hata, setHata] = useState<string | null>(null);
  const [sonuc, setSonuc] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  const urunSecenekleri = useMemo(
    () => urunler.map((u) => ({ value: u.code, label: `${u.code} — ${u.name}` })),
    [urunler],
  );
  const depoSecenekleriTumu = useMemo(
    () => depolar.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` })),
    [depolar],
  );
  const depoSecenekleri = useMemo(
    () =>
      depoSinirli
        ? depoSecenekleriTumu.filter((d) => kendiDepoKodlari.includes(d.value))
        : depoSecenekleriTumu,
    [depoSecenekleriTumu, depoSinirli, kendiDepoKodlari],
  );
  // Ürünün kategorisine göre depodaki "uygun" raflar (aynı reyonun A/B
  // Blok ikilisi) sistemce bulunur. Tek seçenek varsa otomatik kilitlenir;
  // iki seçenek varsa kullanıcı hangisini saydığını seçer.
  const uygunRaflar = useMemo(() => {
    if (!form.urun_kodu || !form.depo_kodu) return [];
    const urunKategori = urunler.find((u) => u.code === form.urun_kodu)?.category;
    if (!urunKategori) return [];
    return konumlar.filter(
      (k) => k.depo_kodu === form.depo_kodu && k.category === urunKategori,
    );
  }, [konumlar, urunler, form.urun_kodu, form.depo_kodu]);
  const seciliRaf = useMemo(
    () =>
      uygunRaflar.length === 1
        ? uygunRaflar[0]
        : uygunRaflar.find((k) => k.code === form.raf_kodu) ?? null,
    [uygunRaflar, form.raf_kodu],
  );
  const stokHaritasiRaf = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of stoklar) m.set(`${s.urun_kodu}|${s.depo_kodu}|${s.raf_kodu}`, s.miktar);
    return m;
  }, [stoklar]);
  const rafSecenekleri = useMemo(
    () =>
      uygunRaflar.map((k) => {
        const miktar = stokHaritasiRaf.get(`${form.urun_kodu}|${form.depo_kodu}|${k.code}`) ?? 0;
        return { value: k.code, label: `${k.code} — ${k.name} (sistemde: ${miktar})` };
      }),
    [uygunRaflar, stokHaritasiRaf, form.urun_kodu, form.depo_kodu],
  );

  function alanDegisti(alan: keyof FormAlanlari, deger: string) {
    setForm((f) => ({ ...f, [alan]: deger }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHata(null);
    setSonuc(null);
    setYukleniyor(true);

    if (!seciliRaf) {
      setHata(
        uygunRaflar.length > 1
          ? "Lütfen bir raf seçin."
          : "Lütfen önce ürün ve depo seçin.",
      );
      setYukleniyor(false);
      return;
    }

    const supabase = createClient();

    const { data, error } = await supabase.rpc("kayit_sayim", {
      p_product_code: form.urun_kodu.trim(),
      p_warehouse_code: form.depo_kodu.trim(),
      p_location_code: seciliRaf.code,
      p_counted_quantity: Number(form.miktar),
      p_note: form.not || null,
    });

    setYukleniyor(false);

    if (error) {
      setHata(error.message);
      return;
    }

    if (Number(data) === 0) {
      setSonuc("Fark yok — sistemdeki stok fiziksel sayımla uyumlu.");
    } else {
      setSonuc(
        `Fark tespit edildi (${data}). Düzeltme talebi Depo Sorumlusu onayına gönderildi; stok miktarı onaylanana kadar değişmeyecek.`,
      );
    }
    setForm(bosForm);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Ürün kodu
        <div className="flex gap-2">
          <div className="flex-1">
            <ComboBox
              value={form.urun_kodu}
              onChange={(v) => alanDegisti("urun_kodu", v)}
              secenekler={urunSecenekleri}
              placeholder="P-1001"
              required
            />
          </div>
          <BarkodButonu onTara={(kod) => alanDegisti("urun_kodu", kod)} />
        </div>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Depo kodu
        {depoSinirli && kendiDepoKodlari.length === 1 ? (
          <input
            type="text"
            value={form.depo_kodu}
            readOnly
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
          />
        ) : (
          <ComboBox
            value={form.depo_kodu}
            onChange={(v) => alanDegisti("depo_kodu", v)}
            secenekler={depoSecenekleri}
            placeholder="DEPO-A"
            required
          />
        )}
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Raf kodu
        {uygunRaflar.length <= 1 ? (
          <input
            type="text"
            value={seciliRaf ? `${seciliRaf.code} — ${seciliRaf.name}` : ""}
            readOnly
            placeholder="Önce ürün ve depo seçin"
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
          />
        ) : (
          <ComboBox
            value={form.raf_kodu}
            onChange={(v) => alanDegisti("raf_kodu", v)}
            secenekler={rafSecenekleri}
            placeholder="RAF-1A"
            required
          />
        )}
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Fiziksel sayım miktarı
        <input
          type="number"
          min={0}
          step="any"
          required
          value={form.miktar}
          onChange={(e) => alanDegisti("miktar", e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Not (opsiyonel)
        <input
          type="text"
          value={form.not}
          onChange={(e) => alanDegisti("not", e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </label>

      {hata ? <p className="text-sm text-red-600">{hata}</p> : null}
      {sonuc ? <p className="text-sm text-green-600">✅ {sonuc}</p> : null}

      <button
        type="submit"
        disabled={yukleniyor}
        className="mt-2 rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {yukleniyor ? "Kaydediliyor..." : "Sayımı Kaydet"}
      </button>
    </form>
  );
}
