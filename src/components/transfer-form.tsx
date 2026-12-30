"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ComboBox } from "@/components/combo-box";
import { BarkodButonu } from "@/components/barkod-butonu";
import { kapasiteHatasi } from "@/lib/kapasite";
import { createClient } from "@/lib/supabase/client";
import type { Konum, StokSatiri } from "@/lib/referans-veri";

type FormAlanlari = {
  urun_kodu: string;
  kaynak_depo: string;
  kaynak_raf: string;
  hedef_depo: string;
  hedef_raf: string;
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
    kaynak_raf: "",
    hedef_depo: "",
    hedef_raf: "",
    miktar: "",
    not: "",
  };
  const [form, setForm] = useState<FormAlanlari>(bosForm);
  const [hata, setHata] = useState<string | null>(null);
  const [basari, setBasari] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  // Kaynak depo bilindiğinde, kullanıcı ürünü seçerken o depodaki mevcut
  // stok miktarını da görsün — ne kadar transfer edebileceğini önceden bilsin
  // (depodaki tüm raflardaki toplam, çünkü her reyonun 2 rafı var).
  const stokHaritasiDepo = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of stoklar) {
      const anahtar = `${s.urun_kodu}|${s.depo_kodu}`;
      m.set(anahtar, (m.get(anahtar) ?? 0) + s.miktar);
    }
    return m;
  }, [stoklar]);
  // Raf bazlı stok — hangi raf (A/B Blok) seçilirse seçilsin, backend tam
  // olarak o rafın stoğuna bakar, bu yüzden raf seçerken net miktar lazım.
  const stokHaritasiRaf = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of stoklar) m.set(`${s.urun_kodu}|${s.depo_kodu}|${s.raf_kodu}`, s.miktar);
    return m;
  }, [stoklar]);
  const urunSecenekleri = useMemo(
    () =>
      urunler.map((u) => {
        const miktar = form.kaynak_depo
          ? stokHaritasiDepo.get(`${u.code}|${form.kaynak_depo}`) ?? 0
          : null;
        const stokMetni = miktar !== null ? ` (stokta: ${miktar} ${u.unit})` : "";
        return { value: u.code, label: `${u.code} — ${u.name}${stokMetni}` };
      }),
    [urunler, stokHaritasiDepo, form.kaynak_depo],
  );
  const depoSecenekleri = useMemo(
    () => depolar.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` })),
    [depolar],
  );
  const kaynakDepoSecenekleri = useMemo(
    () => (kaynakSinirli ? depoSecenekleri.filter((d) => kendiDepoKodlari.includes(d.value)) : depoSecenekleri),
    [depoSecenekleri, kaynakSinirli, kendiDepoKodlari],
  );

  // Ürünün kategorisine göre kaynak/hedef depodaki "uygun" raflar (aynı
  // reyonun A/B Blok ikilisi) sistemce bulunur. Tek seçenek varsa otomatik
  // kilitlenir; iki seçenek varsa kullanıcı hangi rafı kullanacağını seçer
  // — bu sayede aynı depo içinde bir raftan diğerine transfer de mümkün.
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
    return stokHaritasiDepo.get(`${form.urun_kodu}|${form.kaynak_depo}`) ?? 0;
  }, [stokHaritasiDepo, form.urun_kodu, form.kaynak_depo]);

  const uygunKaynakRaflar = useMemo(() => {
    if (!urunKategori || !form.kaynak_depo) return [];
    return konumlar.filter(
      (k) => k.depo_kodu === form.kaynak_depo && k.category === urunKategori,
    );
  }, [konumlar, urunKategori, form.kaynak_depo]);
  const uygunHedefRaflar = useMemo(() => {
    if (!urunKategori || !form.hedef_depo) return [];
    return konumlar.filter(
      (k) => k.depo_kodu === form.hedef_depo && k.category === urunKategori,
    );
  }, [konumlar, urunKategori, form.hedef_depo]);

  const seciliKaynakRaf = useMemo(
    () =>
      uygunKaynakRaflar.length === 1
        ? uygunKaynakRaflar[0]
        : uygunKaynakRaflar.find((k) => k.code === form.kaynak_raf) ?? null,
    [uygunKaynakRaflar, form.kaynak_raf],
  );
  const seciliHedefRaf = useMemo(
    () =>
      uygunHedefRaflar.length === 1
        ? uygunHedefRaflar[0]
        : uygunHedefRaflar.find((k) => k.code === form.hedef_raf) ?? null,
    [uygunHedefRaflar, form.hedef_raf],
  );

  const kaynakRafSecenekleri = useMemo(
    () =>
      uygunKaynakRaflar.map((k) => {
        const miktar = stokHaritasiRaf.get(`${form.urun_kodu}|${form.kaynak_depo}|${k.code}`) ?? 0;
        return { value: k.code, label: `${k.code} — ${k.name} (${miktar} ${seciliUrunBirimi})` };
      }),
    [uygunKaynakRaflar, stokHaritasiRaf, form.urun_kodu, form.kaynak_depo, seciliUrunBirimi],
  );
  const hedefRafSecenekleri = useMemo(
    () =>
      uygunHedefRaflar.map((k) => {
        const miktar = stokHaritasiRaf.get(`${form.urun_kodu}|${form.hedef_depo}|${k.code}`) ?? 0;
        return { value: k.code, label: `${k.code} — ${k.name} (${miktar} ${seciliUrunBirimi})` };
      }),
    [uygunHedefRaflar, stokHaritasiRaf, form.urun_kodu, form.hedef_depo, seciliUrunBirimi],
  );

  function alanDegisti(alan: keyof FormAlanlari, deger: string) {
    setForm((f) => ({ ...f, [alan]: deger }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHata(null);
    setBasari(null);

    if (!seciliKaynakRaf || !seciliHedefRaf) {
      setHata("Lütfen önce ürün, kaynak depo/raf ve hedef depo/rafı seçin.");
      return;
    }

    if (form.kaynak_depo === form.hedef_depo && seciliKaynakRaf.code === seciliHedefRaf.code) {
      setHata("Kaynak ve hedef raf aynı olamaz — lütfen farklı bir raf seçin.");
      return;
    }

    const kapasiteUyarisi = kapasiteHatasi(seciliHedefRaf, stoklar, Number(form.miktar));
    if (kapasiteUyarisi) {
      setHata(kapasiteUyarisi);
      router.refresh(); // Stok bu arada değişmiş olabilir; sonraki deneme güncel veriyle yapılsın.
      return;
    }

    setYukleniyor(true);

    const supabase = createClient();

    const { error } = await supabase.rpc("baslat_transfer", {
      p_product_code: form.urun_kodu.trim(),
      p_quantity: Number(form.miktar),
      p_src_warehouse_code: form.kaynak_depo.trim(),
      p_src_location_code: seciliKaynakRaf.code,
      p_dst_warehouse_code: form.hedef_depo.trim(),
      p_dst_location_code: seciliHedefRaf.code,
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
        {seciliUrunStok !== null ? (
          <span className="text-xs text-slate-500">
            Kaynak depoda mevcut stok: <b>{seciliUrunStok} {seciliUrunBirimi}</b>
          </span>
        ) : null}
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Kaynak depo kodu
        {kaynakSinirli && kendiDepoKodlari.length === 1 ? (
          <input
            type="text"
            value={form.kaynak_depo}
            readOnly
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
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
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Kaynak raf kodu
        {uygunKaynakRaflar.length <= 1 ? (
          <input
            type="text"
            value={seciliKaynakRaf ? `${seciliKaynakRaf.code} — ${seciliKaynakRaf.name}` : ""}
            readOnly
            placeholder="Önce ürün ve kaynak depo seçin"
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
          />
        ) : (
          <ComboBox
            value={form.kaynak_raf}
            onChange={(v) => alanDegisti("kaynak_raf", v)}
            secenekler={kaynakRafSecenekleri}
            placeholder="RAF-1A"
            required
          />
        )}
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Hedef depo kodu
        <ComboBox
          value={form.hedef_depo}
          onChange={(v) => alanDegisti("hedef_depo", v)}
          secenekler={depoSecenekleri}
          placeholder="DEPO-B"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Hedef raf kodu
        {uygunHedefRaflar.length <= 1 ? (
          <input
            type="text"
            value={seciliHedefRaf ? `${seciliHedefRaf.code} — ${seciliHedefRaf.name}` : ""}
            readOnly
            placeholder="Önce ürün ve hedef depo seçin"
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
          />
        ) : (
          <ComboBox
            value={form.hedef_raf}
            onChange={(v) => alanDegisti("hedef_raf", v)}
            secenekler={hedefRafSecenekleri}
            placeholder="RAF-1A"
            required
          />
        )}
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Miktar{seciliUrunBirimi ? ` (${seciliUrunBirimi})` : ""}
        <input
          type="number"
          min={0.01}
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
      {basari ? <p className="text-sm text-green-600">✅ {basari}</p> : null}

      <button
        type="submit"
        disabled={yukleniyor}
        className="mt-2 rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {yukleniyor ? "Gönderiliyor..." : "Transferi Başlat"}
      </button>
    </form>
  );
}
