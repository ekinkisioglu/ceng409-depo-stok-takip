"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ComboBox } from "@/components/combo-box";
import { createClient } from "@/lib/supabase/client";
import type { Konum } from "@/lib/referans-veri";

type Props = {
  personel: { email: string; full_name: string; depolar: string[] }[];
  urunler: { code: string; name: string }[];
  depolar: { code: string; name: string }[];
  konumlar: Konum[];
};

export function GorevAtaFormu({ personel, urunler, depolar }: Props) {
  const router = useRouter();
  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [personelEmail, setPersonelEmail] = useState("");
  const [urunKodu, setUrunKodu] = useState("");
  const [depoKodu, setDepoKodu] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [basari, setBasari] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  const urunSecenekleri = useMemo(
    () => urunler.map((u) => ({ value: u.code, label: `${u.code} — ${u.name}` })),
    [urunler],
  );
  const depoSecenekleri = useMemo(
    () => depolar.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` })),
    [depolar],
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHata(null);
    setBasari(null);
    setYukleniyor(true);

    const supabase = createClient();
    const { error } = await supabase.rpc("olustur_gorev", {
      p_title: baslik.trim(),
      p_description: aciklama || null,
      p_assigned_to_email: personelEmail.trim(),
      p_product_code: urunKodu || null,
      p_warehouse_code: depoKodu || null,
    });

    setYukleniyor(false);

    if (error) {
      setHata(error.message);
      return;
    }

    setBasari("Görev atandı.");
    setBaslik("");
    setAciklama("");
    setPersonelEmail("");
    setUrunKodu("");
    setDepoKodu("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Görev başlığı
        <input
          type="text"
          required
          placeholder="Örn: HM-007'den 50 kg DEPO-B'ye transfer et"
          value={baslik}
          onChange={(e) => setBaslik(e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Açıklama (opsiyonel)
        <input
          type="text"
          value={aciklama}
          onChange={(e) => setAciklama(e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Atanacak personel
        <select
          required
          value={personelEmail}
          onChange={(e) => setPersonelEmail(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Personel seçin</option>
          {personel.map((p) => (
            <option key={p.email} value={p.email}>
              {[p.full_name, ...p.depolar].join(" — ")}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        İlgili ürün (opsiyonel)
        <ComboBox
          value={urunKodu}
          onChange={setUrunKodu}
          secenekler={urunSecenekleri}
          placeholder="P-1001"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        İlgili depo (opsiyonel)
        <ComboBox
          value={depoKodu}
          onChange={setDepoKodu}
          secenekler={depoSecenekleri}
          placeholder="DEPO-A"
        />
      </label>

      {hata ? <p className="text-sm text-red-600">{hata}</p> : null}
      {basari ? <p className="text-sm text-green-600">✅ {basari}</p> : null}

      <button
        type="submit"
        disabled={yukleniyor}
        className="mt-2 rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {yukleniyor ? "Atanıyor..." : "Görevi Ata"}
      </button>
    </form>
  );
}
