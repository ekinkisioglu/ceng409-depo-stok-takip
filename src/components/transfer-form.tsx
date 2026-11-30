"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ComboBox } from "@/components/combo-box";
import { createClient } from "@/lib/supabase/client";
import type { Konum, StokSatiri } from "@/lib/referans-veri";

type FormAlanlari = {
  urun_kodu: string;
  kaynak_depo: string;
  hedef_depo: string;
  miktar: string;
  not: string;
};

type Props = {
  urunKoduBaslangic?: string;
  urunler: { code: string; name: string; category: string; unit: string }[];
  depolar: { code: string; name: string }[];
  konumlar: Konum[];
  stoklar: StokSatiri[];
  kendiDepoKodlari: string[];
};

export function TransferForm({
  urunKoduBaslangic = "",
  urunler,
  depolar,
  konumlar,
  stoklar,
  kendiDepoKodlari,
}: Props) {
  const router = useRouter();
  // Depo Personeli yalnızca kendi atandığı depodan transfer başlatabilir;
  // tek depoya atanmışsa seçim yapmasına gerek yok, otomatik doldurulur.
  const kaynakSinirli = kendiDepoKodlari.length > 0;
  const bosForm: FormAlanlari = {
    urun_kodu: urunKoduBaslangic,
    kaynak_depo: kendiDepoKodlari.length === 1 ? kendiDepoKodlari[0] : "",
    hedef_depo: "",
    miktar: "",
    not: "",
  };
  const [form, setForm] = useState<FormAlanlari>(bosForm);
  const [hata, setHata] = useState<string | null>(null);
  const [basari, setBasari] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  // Kaynak depo bilindiğinde, kullanıcı ürünü seçerken o depodaki mevcut
  // stok miktarını da görsün — ne kadar transfer edebileceğini önceden bilsin.
  const stokHaritasi = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of stoklar) m.set(`${s.urun_kodu}|${s.depo_kodu}`, s.miktar);
    return m;
  }, [stoklar]);
  const urunSecenekleri = useMemo(
    () =>
      urunler.map((u) => {
        const miktar = form.kaynak_depo
          ? stokHaritasi.get(`${u.code}|${form.kaynak_depo}`) ?? 0
          : null;
        const stokMetni = miktar !== null ? ` (stokta: ${miktar} ${u.unit})` : "";
        return { value: u.code, label: `${u.code} — ${u.name}${stokMetni}` };
      }),
    [urunler, stokHaritasi, form.kaynak_depo],
  );
  const depoSecenekleri = useMemo(
    () => depolar.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` })),
    [depolar],
  );
  const kaynakDepoSecenekleri = useMemo(
    () => (kaynakSinirli ? depoSecenekleri.filter((d) => kendiDepoKodlari.includes(d.value)) : depoSecenekleri),
    [depoSecenekleri, kaynakSinirli, kendiDepoKodlari],
  );

  // Ürünün kategorisine göre kaynak/hedef depodaki "uygun" reyonlar
  // sistemce belirlenir — her ürün kategorisinin her depoda tam olarak
  // bir reyonu olduğu için elle raf seçimine gerek kalmaz.
  const urunKategori = useMemo(
    () => urunler.find((u) => u.code === form.urun_kodu)?.category ?? null,
    [urunler, form.urun_kodu],
  );
  const seciliUrunBirimi = useMemo(
    () => urunler.find((u) => u.code === form.urun_kodu)?.unit ?? "",
    [urunler, form.urun_kodu],
  );
  const seciliUrunStok = useMemo(() => {
    if (!form.urun_kodu || !form.kaynak_depo) return null;
    return stokHaritasi.get(`${form.urun_kodu}|${form.kaynak_depo}`) ?? 0;
  }, [stokHaritasi, form.urun_kodu, form.kaynak_depo]);

  const uygunKaynakRaf = useMemo(() => {
    if (!urunKategori || !form.kaynak_depo) return null;
    return (
      konumlar.find(
        (k) => k.depo_kodu === form.kaynak_depo && k.category === urunKategori,
      ) ?? null
    );
  }, [konumlar, urunKategori, form.kaynak_depo]);
  const uygunHedefRaf = useMemo(() => {
    if (!urunKategori || !form.hedef_depo) return null;
    return (
      konumlar.find(
        (k) => k.depo_kodu === form.hedef_depo && k.category === urunKategori,
      ) ?? null
    );
  }, [konumlar, urunKategori, form.hedef_depo]);

  function alanDegisti(alan: keyof FormAlanlari, deger: string) {
    setForm((f) => ({ ...f, [alan]: deger }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHata(null);
    setBasari(null);

    if (!uygunKaynakRaf || !uygunHedefRaf) {
      setHata("Lütfen önce ürün, kaynak depo ve hedef depoyu seçin.");
      return;
    }

    setYukleniyor(true);

    const supabase = createClient();

    const { error } = await supabase.rpc("baslat_transfer", {
      p_product_code: form.urun_kodu.trim(),
      p_quantity: Number(form.miktar),
      p_src_warehouse_code: form.kaynak_depo.trim(),
      p_src_location_code: uygunKaynakRaf.code,
      p_dst_warehouse_code: form.hedef_depo.trim(),
      p_dst_location_code: uygunHedefRaf.code,
      p_note: form.not || null,
    });

    setYukleniyor(false);

    if (error) {
      setHata(error.message);
      return;
    }

    setBasari("Transfer başlatıldı, hedef depo teslim almayı bekliyor.");
    setForm(bosForm);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Ürün kodu
        <ComboBox
          value={form.urun_kodu}
          onChange={(v) => alanDegisti("urun_kodu", v)}
          secenekler={urunSecenekleri}
          placeholder="P-1001"
          required
        />
        {seciliUrunStok !== null ? (
          <span className="text-xs text-zinc-500">
            Kaynak depoda mevcut stok: <b>{seciliUrunStok} {seciliUrunBirimi}</b>
          </span>
        ) : null}
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Kaynak depo kodu
        {kaynakSinirli && kendiDepoKodlari.length === 1 ? (
          <input
            type="text"
            value={form.kaynak_depo}
            readOnly
            className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500"
          />
        ) : (
          <ComboBox
            value={form.kaynak_depo}
            onChange={(v) => alanDegisti("kaynak_depo", v)}
            secenekler={kaynakDepoSecenekleri}
            placeholder="DEPO-A"
            required
          />
        )}
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Kaynak raf kodu
        <input
          type="text"
          value={uygunKaynakRaf ? `${uygunKaynakRaf.code} — ${uygunKaynakRaf.name}` : ""}
          readOnly
          placeholder="Önce ürün ve kaynak depo seçin"
          className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Hedef depo kodu
        <ComboBox
          value={form.hedef_depo}
          onChange={(v) => alanDegisti("hedef_depo", v)}
          secenekler={depoSecenekleri}
          placeholder="DEPO-B"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Hedef raf kodu
        <input
          type="text"
          value={uygunHedefRaf ? `${uygunHedefRaf.code} — ${uygunHedefRaf.name}` : ""}
          readOnly
          placeholder="Önce ürün ve hedef depo seçin"
          className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Miktar{seciliUrunBirimi ? ` (${seciliUrunBirimi})` : ""}
        <input
          type="number"
          min={0.01}
          step="any"
          required
          value={form.miktar}
          onChange={(e) => alanDegisti("miktar", e.target.value)}
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Not (opsiyonel)
        <input
          type="text"
          value={form.not}
          onChange={(e) => alanDegisti("not", e.target.value)}
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
      </label>

      {hata ? <p className="text-sm text-red-600">{hata}</p> : null}
      {basari ? <p className="text-sm text-green-600">✅ {basari}</p> : null}

      <button
        type="submit"
        disabled={yukleniyor}
        className="mt-2 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {yukleniyor ? "Gönderiliyor..." : "Transferi Başlat"}
      </button>
    </form>
  );
}
