import { AppShell } from "@/components/app-shell";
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

const KATEGORI_IKON: Record<string, string> = {
  elyaf: "🧵",
  iplik: "🧶",
  kumas: "🧣",
  kimyasal: "🧪",
  aksesuar: "🧷",
};

function doluluk(yuzde: number) {
  if (yuzde >= 90) {
    return { bar: "bg-red-500", rozet: "bg-red-100 text-red-700", metin: "text-red-600" };
  }
  if (yuzde >= 70) {
    return { bar: "bg-amber-500", rozet: "bg-amber-100 text-amber-700", metin: "text-amber-600" };
  }
  return { bar: "bg-green-500", rozet: "bg-green-100 text-green-700", metin: "text-green-600" };
}

export default async function DepoDolulukPage() {
  const { rol, adSoyad } = await mevcutKullaniciGetir();
  const supabase = await createClient();

  const [{ data: konumlar, error: konumHata }, { data: stoklar, error: stokHata }] =
    await Promise.all([
      supabase
        .from("locations")
        .select("id, code, name, category, capacity, warehouses(code, name)")
        .order("code"),
      supabase.from("stock_levels").select("location_id, quantity"),
    ]);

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

  return (
    <AppShell title="Depo Doluluk" backHref="/ana-sayfa" rol={rol} adSoyad={adSoyad}>
      {konumHata || stokHata ? (
        <p className="text-sm text-red-600">Hata: {(konumHata ?? stokHata)?.message}</p>
      ) : (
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
        </div>
      )}
      <p className="text-xs text-slate-400">
        Not: Farklı ölçü birimleri (kg/koli) aynı rafta karışık olsa da ham
        miktar üzerinden basitleştirilmiş bir doluluk göstergesidir; kesin
        hacim/ağırlık hesaplaması değildir.
      </p>
    </AppShell>
  );
}
