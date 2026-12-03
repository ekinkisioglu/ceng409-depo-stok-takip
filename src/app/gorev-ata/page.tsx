import { AppShell } from "@/components/app-shell";
import { GorevAtaFormu } from "@/components/gorev-ata-formu";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";
import { personelListesiGetir, referansVerileriGetir } from "@/lib/referans-veri";

export default async function GorevAtaPage() {
  const [{ rol }, { urunler, depolar, konumlar }, personel] = await Promise.all([
    mevcutKullaniciGetir(),
    referansVerileriGetir(),
    personelListesiGetir(),
  ]);

  return (
    <AppShell title="Görev Ata" backHref="/gorevler" rol={rol}>
      <GorevAtaFormu
        personel={personel}
        urunler={urunler}
        depolar={depolar}
        konumlar={konumlar}
      />
    </AppShell>
  );
}
