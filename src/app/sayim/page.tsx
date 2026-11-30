import { AppShell } from "@/components/app-shell";
import { SayimFormu } from "@/components/sayim-formu";
import { kendiDepolarimGetir, referansVerileriGetir } from "@/lib/referans-veri";

export default async function SayimPage() {
  const { urunler, depolar, konumlar, stoklar } = await referansVerileriGetir();
  const { depoKodlari: kendiDepoKodlari } = await kendiDepolarimGetir();

  return (
    <AppShell title="Sayım" backHref="/ana-sayfa">
      <SayimFormu
        urunler={urunler}
        depolar={depolar}
        konumlar={konumlar}
        stoklar={stoklar}
        kendiDepoKodlari={kendiDepoKodlari}
      />
    </AppShell>
  );
}
