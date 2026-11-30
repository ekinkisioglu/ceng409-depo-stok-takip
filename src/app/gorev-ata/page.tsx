import { AppShell } from "@/components/app-shell";
import { GorevAtaFormu } from "@/components/gorev-ata-formu";
import { personelListesiGetir, referansVerileriGetir } from "@/lib/referans-veri";

export default async function GorevAtaPage() {
  const [{ urunler, depolar, konumlar }, personel] = await Promise.all([
    referansVerileriGetir(),
    personelListesiGetir(),
  ]);

  return (
    <AppShell title="Görev Ata" backHref="/gorevler">
      <GorevAtaFormu
        personel={personel}
        urunler={urunler}
        depolar={depolar}
        konumlar={konumlar}
      />
    </AppShell>
  );
}
