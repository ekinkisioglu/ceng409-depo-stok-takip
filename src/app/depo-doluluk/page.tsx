import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";

type Konum = {
  id: string;
  code: string;
  name: string;
  capacity: number;
  warehouses: { code: string; name: string } | null;
};

function barRengi(yuzde: number) {
  if (yuzde >= 90) return "bg-red-500";
  if (yuzde >= 70) return "bg-amber-500";
  return "bg-green-500";
}

export default async function DepoDolulukPage() {
  const supabase = await createClient();

  const [{ data: konumlar, error: konumHata }, { data: stoklar, error: stokHata }] =
    await Promise.all([
      supabase
        .from("locations")
        .select("id, code, name, capacity, warehouses(code, name)")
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

  const satirlar = ((konumlar ?? []) as unknown as Konum[]).map((k) => {
    const toplam = toplamByLocation.get(k.id) ?? 0;
    const yuzde = k.capacity > 0 ? Math.min(100, Math.round((toplam / k.capacity) * 100)) : 0;
    return { ...k, toplam, yuzde };
  });

  return (
    <AppShell title="Depo Doluluk" backHref="/ana-sayfa">
      {konumHata || stokHata ? (
        <p className="text-sm text-red-600">Hata: {(konumHata ?? stokHata)?.message}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {satirlar.map((k) => (
            <li key={k.id} className="rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {k.warehouses?.code}/{k.code} — {k.name}
                </span>
                <span className="text-zinc-500">
                  {k.toplam} / {k.capacity} (%{k.yuzde})
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className={`h-full ${barRengi(k.yuzde)}`}
                  style={{ width: `${k.yuzde}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-zinc-400">
        Not: Farklı ölçü birimleri (kg/koli) aynı rafta karışık olsa da ham
        miktar üzerinden basitleştirilmiş bir doluluk göstergesidir; kesin
        hacim/ağırlık hesaplaması değildir.
      </p>
    </AppShell>
  );
}
