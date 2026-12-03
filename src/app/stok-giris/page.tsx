import { AppShell } from "@/components/app-shell";
import { StokGirisFormu } from "@/components/stok-giris-formu";
import { kendiDepolarimGetir, referansVerileriGetir } from "@/lib/referans-veri";

export default async function StokGirisPage(props: PageProps<"/stok-giris">) {
  const { urun } = await props.searchParams;
  // İkisi de bağımsız olduğundan paralel çekilir.
  const [{ urunler, depolar, konumlar, stoklar }, { rol, adSoyad, depoKodlari: kendiDepoKodlari }] =
    await Promise.all([referansVerileriGetir(), kendiDepolarimGetir()]);

  return (
    <AppShell title="Stok Girişi" backHref="/ana-sayfa" rol={rol} adSoyad={adSoyad}>
      <StokGirisFormu
        urunKoduBaslangic={typeof urun === "string" ? urun : ""}
        urunler={urunler}
        depolar={depolar}
        konumlar={konumlar}
        stoklar={stoklar}
        kendiDepoKodlari={kendiDepoKodlari}
      />
    </AppShell>
  );
}
