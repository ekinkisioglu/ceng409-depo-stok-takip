"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ComboBox } from "@/components/combo-box";
import { rafBosYer } from "@/lib/kapasite";
import type { Konum, StokSatiri } from "@/lib/referans-veri";
import { createClient } from "@/lib/supabase/client";

type Depo = { code: string; name: string };

type Props = {
  personel: { email: string; full_name: string; depolar: Depo[] }[];
  urunler: { code: string; name: string; category: string; unit: string }[];
  depolar: Depo[];
  konumlar: Konum[];
  stoklar: StokSatiri[];
};

const ISLEMLER = {
  giris: "Stok girişi",
  cikis: "Stok çıkışı",
  transfer: "Transfer",
  sayim: "Sayım",
  diger: "Diğer",
} as const;
type Islem = keyof typeof ISLEMLER;

const ALAN_SINIFI = "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm";

export function GorevAtaFormu({ personel, urunler, depolar, konumlar, stoklar }: Props) {
  const router = useRouter();
  const [islem, setIslem] = useState<Islem | "">("");
  const [digerBaslik, setDigerBaslik] = useState("");
  const [miktar, setMiktar] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [personelEmail, setPersonelEmail] = useState("");
  const [urunKodu, setUrunKodu] = useState("");
  const [depoKodu, setDepoKodu] = useState("");
  const [rafKodu, setRafKodu] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [basari, setBasari] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  const urunSecenekleri = useMemo(
    () => urunler.map((u) => ({ value: u.code, label: `${u.code} — ${u.name}` })),
    [urunler],
  );

  const miktarGerekli = islem === "giris" || islem === "cikis" || islem === "transfer";
  const urunGerekli = miktarGerekli || islem === "sayim";
  const urun = urunler.find((u) => u.code === urunKodu.trim());

  // Personel yalnızca kendi deposunda işlem yapabildiği için liste onun
  // depolarıyla sınırlanır; transferde seçilen depo hedef depodur.
  function uygunDepolar(yeniIslem: Islem | "", email: string): Depo[] {
    if (yeniIslem === "transfer") return depolar;
    const kendi = personel.find((p) => p.email === email)?.depolar ?? [];
    return kendi.length > 0 ? kendi : depolar;
  }
  const depoSecenekleri = uygunDepolar(islem, personelEmail);

  function depoyuAyarla(yeniIslem: Islem | "", email: string) {
    const uygun = uygunDepolar(yeniIslem, email);
    setDepoKodu(uygun.length === 1 ? uygun[0].code : "");
  }

  // Yalnızca ürünün reyonuna ait raflar (A/B Blok) seçilebilir.
  const uygunRaflar = urun
    ? konumlar.filter((k) => k.depo_kodu === depoKodu && k.category === urun.category)
    : [];
  const seciliRaf = uygunRaflar.find((k) => k.code === rafKodu);

  function rafEtiketi(raf: Konum) {
    if (islem === "giris" || islem === "transfer") {
      return `${raf.code} (boş yer: ${rafBosYer(raf, stoklar)})`;
    }
    const stok = stoklar.find(
      (s) =>
        s.urun_kodu === urun?.code && s.depo_kodu === raf.depo_kodu && s.raf_kodu === raf.code,
    );
    return `${raf.code} (stokta: ${stok?.miktar ?? 0} ${urun?.unit ?? ""})`;
  }

  const baslik =
    islem === "" || islem === "diger" || !urun
      ? digerBaslik.trim()
      : [
          `${ISLEMLER[islem]}:`,
          miktarGerekli ? `${miktar} ${urun.unit}` : "",
          `${urun.code} ${urun.name}`,
          `${islem === "transfer" ? "→" : "—"} ${depoKodu}/${seciliRaf?.code ?? ""}`,
        ]
          .filter(Boolean)
          .join(" ");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHata(null);
    setBasari(null);
    if ((urunGerekli || urunKodu) && !urun) {
      setHata("Lütfen listeden bir ürün seçin.");
      return;
    }
    // Devre dışı seçim kutusunu tarayıcı zorunlu saymaz; raf burada denetlenir.
    if (urunGerekli && !seciliRaf) {
      setHata("Lütfen bir raf seçin.");
      return;
    }
    setYukleniyor(true);

    const supabase = createClient();
    const { error } = await supabase.rpc("olustur_gorev", {
      p_title: baslik,
      p_description: aciklama || null,
      p_assigned_to_email: personelEmail.trim(),
      p_product_code: urun?.code ?? null,
      p_warehouse_code: depoKodu || null,
    });

    setYukleniyor(false);

    if (error) {
      setHata(error.message);
      return;
    }

    setBasari("Görev atandı.");
    setIslem("");
    setDigerBaslik("");
    setMiktar("");
    setAciklama("");
    setPersonelEmail("");
    setUrunKodu("");
    setDepoKodu("");
    setRafKodu("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Yapılacak işlem
        <select
          required
          value={islem}
          onChange={(e) => {
            const yeni = e.target.value as Islem | "";
            setIslem(yeni);
            depoyuAyarla(yeni, personelEmail);
          }}
          className={ALAN_SINIFI}
        >
          <option value="">İşlem seçin</option>
          {Object.entries(ISLEMLER).map(([kod, ad]) => (
            <option key={kod} value={kod}>
              {ad}
            </option>
          ))}
        </select>
      </label>
      {islem === "diger" ? (
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Görev başlığı
          <input
            type="text"
            required
            placeholder="Örn: RAF-1A'yı düzenle"
            value={digerBaslik}
            onChange={(e) => setDigerBaslik(e.target.value)}
            className={ALAN_SINIFI}
          />
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Atanacak personel
        <select
          required
          value={personelEmail}
          onChange={(e) => {
            setPersonelEmail(e.target.value);
            depoyuAyarla(islem, e.target.value);
          }}
          className={ALAN_SINIFI}
        >
          <option value="">Personel seçin</option>
          {personel.map((p) => (
            <option key={p.email} value={p.email}>
              {[p.full_name, ...p.depolar.map((d) => `${d.code}, ${d.name}`)].join(" — ")}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        {urunGerekli ? "Ürün" : "Ürün (opsiyonel)"}
        <ComboBox
          value={urunKodu}
          onChange={setUrunKodu}
          secenekler={urunSecenekleri}
          placeholder="HM-001"
          required={urunGerekli}
        />
      </label>
      {miktarGerekli ? (
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          {urun ? `Miktar (${urun.unit})` : "Miktar"}
          <input
            type="number"
            min={0.01}
            step="any"
            required
            value={miktar}
            onChange={(e) => setMiktar(e.target.value)}
            className={ALAN_SINIFI}
          />
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        {islem === "transfer" ? "Hedef depo" : urunGerekli ? "Depo" : "Depo (opsiyonel)"}
        <select
          required={urunGerekli}
          value={depoKodu}
          onChange={(e) => setDepoKodu(e.target.value)}
          className={ALAN_SINIFI}
        >
          <option value="">Depo seçin</option>
          {depoSecenekleri.map((d) => (
            <option key={d.code} value={d.code}>
              {`${d.code} — ${d.name}`}
            </option>
          ))}
        </select>
      </label>
      {urunGerekli ? (
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          {islem === "transfer" ? "Hedef raf" : "Raf"}
          <select
            required
            value={seciliRaf?.code ?? ""}
            onChange={(e) => setRafKodu(e.target.value)}
            disabled={uygunRaflar.length === 0}
            className={ALAN_SINIFI}
          >
            <option value="">
              {uygunRaflar.length === 0 ? "Önce ürün ve depo seçin" : "Raf seçin"}
            </option>
            {uygunRaflar.map((r) => (
              <option key={r.code} value={r.code}>
                {rafEtiketi(r)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Açıklama (opsiyonel)
        <input
          type="text"
          placeholder="Örn: Bugün bitsin"
          value={aciklama}
          onChange={(e) => setAciklama(e.target.value)}
          className={ALAN_SINIFI}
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
