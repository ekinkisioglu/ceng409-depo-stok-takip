import { AppShell } from "@/components/app-shell";
import { UrunAramaKutusu } from "@/components/urun-arama-kutusu";
import { createClient } from "@/lib/supabase/server";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";

export default async function UrunAraPage() {
  const supabase = await createClient();
  const [{ rol, adSoyad }, { data, error }] = await Promise.all([
    mevcutKullaniciGetir(),
    supabase.from("products").select("id, code, name, unit").order("code"),
  ]);

  return (
    <AppShell title="Ürün Ara" backHref="/ana-sayfa" rol={rol} adSoyad={adSoyad}>
      {error ? (
        <p className="text-sm text-red-600">Hata: {error.message}</p>
      ) : (
        <UrunAramaKutusu urunler={data ?? []} />
      )}
    </AppShell>
  );
}
