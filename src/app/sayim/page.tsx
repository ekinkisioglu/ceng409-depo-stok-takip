import { AppShell } from "@/components/app-shell";
import { SayimFormu } from "@/components/sayim-formu";
import { kendiDepolarimGetir, referansVerileriGetir } from "@/lib/referans-veri";

export default async function SayimPage() {
  // İkisi de bağımsız olduğundan paralel çekilir.
  const [{ urunler, depolar, konumlar, stoklar }, { rol, adSoyad, depoKodlari: kendiDepoKodlari }] =
    await Promise.all([referansVerileriGetir(), kendiDepolarimGetir()]);

  return (
    <AppShell title="Sayım" backHref="/ana-sayfa" rol={rol} adSoyad={adSoyad}>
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
