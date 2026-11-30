"use client";

import { useMemo, useState } from "react";
import { ComboBox } from "@/components/combo-box";
import { createClient } from "@/lib/supabase/client";
import type { Konum } from "@/lib/referans-veri";

type FormAlanlari = {
  urun_kodu: string;
  depo_kodu: string;
  miktar: string;
  not: string;
};

type Props = {
  urunKoduBaslangic?: string;
  urunler: { code: string; name: string; category: string }[];
  depolar: { code: string; name: string }[];
  konumlar: Konum[];
  kendiDepoKodlari: string[];
};

export function StokGirisFormu({
  urunKoduBaslangic = "",
  urunler,
  depolar,
  konumlar,
  kendiDepoKodlari,
}: Props) {
  // Depo Personeli yalnızca kendi atandığı depoda işlem yapabilir; tek
  // depoya atanmışsa seçim yapmasına gerek yok, otomatik doldurulur.
  const depoSinirli = kendiDepoKodlari.length > 0;
  const bosForm: FormAlanlari = {
    urun_kodu: urunKoduBaslangic,
    depo_kodu: kendiDepoKodlari.length === 1 ? kendiDepoKodlari[0] : "",
    miktar: "",
    not: "",
  };

  const [form, setForm] = useState<FormAlanlari>(bosForm);
  const [onayEkraninda, setOnayEkraninda] = useState(false);
  const [idemKey, setIdemKey] = useState<string>(() => crypto.randomUUID());
  const [hata, setHata] = useState<string | null>(null);
  const [basari, setBasari] = useState<string | null>(null);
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
  // Ürünün kategorisine göre hedef depodaki "uygun" reyon sistemce
  // belirlenir — her ürün kategorisinin her depoda tam olarak bir
  // reyonu olduğu için elle raf seçimine gerek kalmaz.
  const uygunRaf = useMemo(() => {
    if (!form.urun_kodu || !form.depo_kodu) return null;
    const urunKategori = urunler.find((u) => u.code === form.urun_kodu)?.category;
    if (!urunKategori) return null;
    return (
      konumlar.find(
        (k) => k.depo_kodu === form.depo_kodu && k.category === urunKategori,
      ) ?? null
    );
  }, [konumlar, urunler, form.urun_kodu, form.depo_kodu]);

  function alanDegisti(alan: keyof FormAlanlari, deger: string) {
    setForm((f) => ({ ...f, [alan]: deger }));
  }

  function handleDevamEt(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHata(null);
    setBasari(null);
    if (!uygunRaf) {
      setHata("Lütfen önce ürün ve depo seçin.");
      return;
    }
    setOnayEkraninda(true);
  }

  async function handleOnayla() {
    if (!uygunRaf) return;
    setYukleniyor(true);
    const supabase = createClient();

    // Aynı istek yanlışlıkla iki kez gönderilirse (S3 senaryosu) sunucu
    // aynı idempotency anahtarıyla ikinci bir hareket oluşturmaz.
    const { data, error } = await supabase.rpc("kayit_stok_hareketi", {
      p_product_code: form.urun_kodu.trim(),
      p_movement_type: "GIRIS",
      p_quantity: Number(form.miktar),
      p_warehouse_code: form.depo_kodu.trim(),
      p_location_code: uygunRaf.code,
      p_note: form.not || null,
      p_idempotency_key: idemKey,
    });

    setYukleniyor(false);

    if (error) {
      setHata(error.message);
      setOnayEkraninda(false);
      return;
    }

    setBasari(`Stok girişi kaydedildi. Yeni miktar: ${data}`);
    setForm(bosForm);
    setOnayEkraninda(false);
    setIdemKey(crypto.randomUUID());
  }

  function handleVazgec() {
    setOnayEkraninda(false);
  }

  return !onayEkraninda ? (
    <form onSubmit={handleDevamEt} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Ürün kodu
        <ComboBox
          value={form.urun_kodu}
          onChange={(v) => alanDegisti("urun_kodu", v)}
          secenekler={urunSecenekleri}
          placeholder="P-1001"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Hedef depo kodu
        {depoSinirli && kendiDepoKodlari.length === 1 ? (
          <input
            type="text"
            value={form.depo_kodu}
            readOnly
            className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500"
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
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Hedef raf kodu
        <input
          type="text"
          value={uygunRaf ? `${uygunRaf.code} — ${uygunRaf.name}` : ""}
          readOnly
          placeholder="Önce ürün ve depo seçin"
          className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        Miktar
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
        className="mt-2 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white"
      >
        Devam Et
      </button>
    </form>
  ) : (
    <div className="flex flex-col gap-3">
      <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <p className="font-semibold">Lütfen kontrol edin:</p>
        <p className="mt-1">
          <b>{form.urun_kodu}</b> ürününe{" "}
          <b>
            {form.depo_kodu}/{uygunRaf?.code}
          </b>{" "}
          konumuna <b>{form.miktar}</b> birim giriş yapılacak.
        </p>
        <p className="mt-1 text-xs text-amber-700">
          Ürün kodu ve depo/raf kodu doğru mu? Yanlışsa &quot;Vazgeç&quot;e
          basıp düzeltin (S6 senaryosu).
        </p>
      </div>

      {hata ? <p className="text-sm text-red-600">{hata}</p> : null}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleVazgec}
          disabled={yukleniyor}
          className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 disabled:opacity-50"
        >
          Vazgeç
        </button>
        <button
          type="button"
          onClick={handleOnayla}
          disabled={yukleniyor}
          className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {yukleniyor ? "Kaydediliyor..." : "Onayla"}
        </button>
      </div>
    </div>
  );
}
