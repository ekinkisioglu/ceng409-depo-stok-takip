import { AppShell } from "@/components/app-shell";
import { GorevAtaFormu } from "@/components/gorev-ata-formu";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";
import { personelListesiGetir, referansVerileriGetir } from "@/lib/referans-veri";

export default async function GorevAtaPage() {
  const [{ rol, adSoyad }, { urunler, depolar, konumlar, stoklar }, personel] = await Promise.all([
    mevcutKullaniciGetir(),
    referansVerileriGetir(),
    personelListesiGetir(),
  ]);

  return (
    <AppShell title="Görev Atama" backHref="/gorevler" rol={rol} adSoyad={adSoyad}>
      <GorevAtaFormu
        personel={personel}
        urunler={urunler}
        depolar={depolar}
        konumlar={konumlar}
        stoklar={stoklar}
      />
    </AppShell>
  );
}
