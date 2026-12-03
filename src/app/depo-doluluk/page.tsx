import { AppShell } from "@/components/app-shell";
import { SekmeDegistirici } from "@/components/sekme-degistirici";
import { createClient } from "@/lib/supabase/server";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";

type Konum = {
  id: string;
  code: string;
  name: string;
  category: string;
  capacity: number;
  warehouses: { code: string; name: string } | null;
};

type Urun = {
  id: string;
  code: string;
  name: string;
  unit: string;
  critical_level: number;
  category: string;
};

const KATEGORI_IKON: Record<string, string> = {
  elyaf: "🧵",
  iplik: "🧶",
  kumas: "🧣",
  kimyasal: "🧪",
  aksesuar: "🧷",
};

const KATEGORI_ETIKETI: Record<string, string> = {
  elyaf: "Elyaf",
  iplik: "İplik",
  kumas: "Kumaş",
  kimyasal: "Boya ve Kimyasal",
  aksesuar: "Aksesuar ve Sarf Malzeme",
};

const KATEGORI_SIRASI = ["elyaf", "iplik", "kumas", "kimyasal", "aksesuar"];

function doluluk(yuzde: number) {
  if (yuzde >= 90) {
    return { bar: "bg-red-500", rozet: "bg-red-100 text-red-700", metin: "text-red-600" };
  }
  if (yuzde >= 70) {
    return { bar: "bg-amber-500", rozet: "bg-amber-100 text-amber-700", metin: "text-amber-600" };
  }
  return { bar: "bg-green-500", rozet: "bg-green-100 text-green-700", metin: "text-green-600" };
}

function stokDurumu(toplam: number, kritik: number) {
  if (toplam < kritik) {
    return { bar: "bg-red-500", rozet: "bg-red-100 text-red-700", metin: "text-red-600" };
  }
  if (toplam < kritik * 1.3) {
    return { bar: "bg-amber-500", rozet: "bg-amber-100 text-amber-700", metin: "text-amber-600" };
  }
  return { bar: "bg-green-500", rozet: "bg-green-100 text-green-700", metin: "text-green-600" };
}

export default async function DepoDolulukPage() {
  const { rol, adSoyad } = await mevcutKullaniciGetir();
  const supabase = await createClient();

  const [
    { data: konumlar, error: konumHata },
    { data: stoklar, error: stokHata },
    { data: urunler, error: urunHata },
  ] = await Promise.all([
    supabase
      .from("locations")
      .select("id, code, name, category, capacity, warehouses(code, name)")
      .order("code"),
    supabase.from("stock_levels").select("product_id, location_id, quantity"),
    supabase
      .from("products")
      .select("id, code, name, unit, critical_level, category")
      .order("code"),
  ]);

  const hata = konumHata ?? stokHata ?? urunHata;

  const konumByld = new Map<string, Konum>();
  for (const k of (konumlar ?? []) as unknown as Konum[]) konumByld.set(k.id, k);

  // --- Raf Doluluk görünümü için veri ---
  const toplamByLocation = new Map<string, number>();
  for (const s of stoklar ?? []) {
    toplamByLocation.set(
      s.location_id,
      (toplamByLocation.get(s.location_id) ?? 0) + Number(s.quantity),
    );
  }

  const raflar = ((konumlar ?? []) as unknown as Konum[]).map((k) => {
    const toplam = toplamByLocation.get(k.id) ?? 0;
    const yuzde = k.capacity > 0 ? Math.min(100, Math.round((toplam / k.capacity) * 100)) : 0;
    return { ...k, toplam, yuzde };
  });

  const depolar = new Map<string, { ad: string; raflar: typeof raflar }>();
  for (const r of raflar) {
    const kod = r.warehouses?.code ?? "?";
    const ad = r.warehouses?.name ?? "?";
    if (!depolar.has(kod)) depolar.set(kod, { ad, raflar: [] });
    depolar.get(kod)!.raflar.push(r);
  }

  // --- Ürün Stokları görünümü için veri ---
  const toplamByUrun = new Map<string, number>();
  const depoByUrun = new Map<string, Map<string, number>>();
  for (const s of stoklar ?? []) {
    toplamByUrun.set(s.product_id, (toplamByUrun.get(s.product_id) ?? 0) + Number(s.quantity));
    const depoKodu = konumByld.get(s.location_id)?.warehouses?.code ?? "?";
    if (!depoByUrun.has(s.product_id)) depoByUrun.set(s.product_id, new Map());
    const m = depoByUrun.get(s.product_id)!;
    m.set(depoKodu, (m.get(depoKodu) ?? 0) + Number(s.quantity));
  }

  const urunSatirlari = ((urunler ?? []) as unknown as Urun[]).map((u) => {
    const toplam = toplamByUrun.get(u.id) ?? 0;
    const depoDagilimi = depoByUrun.get(u.id) ?? new Map<string, number>();
    const referans = u.critical_level * 2;
    const depolar = Array.from(depoDagilimi.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([depo, miktar]) => ({
        depo,
        miktar,
        yuzde: referans > 0 ? Math.min(100, Math.round((miktar / referans) * 100)) : 0,
        ...stokDurumu(miktar, u.critical_level),
      }));
    return { ...u, toplam, depolar };
  });

  const kategoriGruplari = KATEGORI_SIRASI.map((kat) => ({
    kategori: kat,
    urunler: urunSatirlari.filter((u) => u.category === kat),
  })).filter((g) => g.urunler.length > 0);

  const rafGorunumu = (
    <div className="flex flex-col gap-5">
      {Array.from(depolar.entries()).map(([kod, { ad, raflar: depoRaflari }]) => {
        const toplamKapasite = depoRaflari.reduce((t, r) => t + r.capacity, 0);
        const toplamStok = depoRaflari.reduce((t, r) => t + r.toplam, 0);
        const genelYuzde =
          toplamKapasite > 0 ? Math.min(100, Math.round((toplamStok / toplamKapasite) * 100)) : 0;
        const genelRenk = doluluk(genelYuzde);
        const kritikSayisi = depoRaflari.filter((r) => r.yuzde >= 90).length;

        return (
          <section key={kod} className="flex flex-col gap-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{ad}</h2>
                  <p className="text-xs text-slate-500">
                    {kod} · {depoRaflari.length} raf
                    {kritikSayisi > 0 ? (
                      <span className="text-red-600"> · {kritikSayisi} kritik</span>
                    ) : null}
                  </p>
                </div>
                <span className={`text-xl font-bold ${genelRenk.metin}`}>%{genelYuzde}</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${genelRenk.bar}`}
                  style={{ width: `${genelYuzde}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {depoRaflari.map((r) => {
                const renk = doluluk(r.yuzde);
                return (
                  <div
                    key={r.id}
                    className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-2.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-medium text-slate-500">
                        {KATEGORI_IKON[r.category] ?? "📦"} {r.code}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${renk.rozet}`}
                      >
                        %{r.yuzde}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-700" title={r.name}>
                      {r.name}
                    </p>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${renk.bar}`}
                        style={{ width: `${r.yuzde}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400">
                      {r.toplam} / {r.capacity}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="text-xs text-slate-400">
        Not: Farklı ölçü birimleri (kg/koli) aynı rafta karışık olsa da ham
        miktar üzerinden basitleştirilmiş bir doluluk göstergesidir; kesin
        hacim/ağırlık hesaplaması değildir.
      </p>
    </div>
  );

  const urunGorunumu = (
    <div className="flex flex-col gap-5">
      {kategoriGruplari.map((g) => (
        <section key={g.kategori} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {KATEGORI_IKON[g.kategori] ?? "📦"} {KATEGORI_ETIKETI[g.kategori] ?? g.kategori}
          </h2>
          <div className="flex flex-col gap-2">
            {g.urunler.map((u) => (
              <div
                key={u.id}
                className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-sm font-medium text-slate-900">
                    {u.code} — {u.name}
                  </p>
                  <span className="shrink-0 text-xs text-slate-400">
                    toplam {u.toplam} {u.unit} · kritik {u.critical_level} {u.unit}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {u.depolar.map((d) => (
                    <div key={d.depo} className="flex items-center gap-2">
                      <span className="w-14 shrink-0 text-xs font-medium text-slate-500">
                        {d.depo}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${d.bar}`}
                          style={{ width: `${d.yuzde}%` }}
                        />
                      </div>
                      <span className={`w-20 shrink-0 text-right text-xs font-semibold ${d.metin}`}>
                        {d.miktar} {u.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="text-xs text-slate-400">
        Not: Her depo için ayrı bir çubuk gösterilir (kritik seviye depo
        bazlı değerlendirilir — bir üründe bir depo kritik altındayken diğeri
        sağlıklı olabilir). Çubuklar kritik seviyenin iki katını referans
        alır (kritik seviyenin tamamı çubuğun yarısına denk gelir); kırmızı
        kritik seviyenin altını, turuncu kritik seviyeye yakını, yeşil
        sağlıklı stoğu gösterir.
      </p>
    </div>
  );

  return (
    <AppShell title="Depo Doluluk" backHref="/ana-sayfa" rol={rol} adSoyad={adSoyad}>
      {hata ? (
        <p className="text-sm text-red-600">Hata: {hata.message}</p>
      ) : (
        <SekmeDegistirici
          sekmeler={[
            { key: "raf", label: "Raf Doluluk" },
            { key: "urun", label: "Ürün Stokları" },
          ]}
        >
          {[rafGorunumu, urunGorunumu]}
        </SekmeDegistirici>
      )}
    </AppShell>
  );
}
