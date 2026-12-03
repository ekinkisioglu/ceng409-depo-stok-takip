import { AppShell } from "@/components/app-shell";
import { UrunEkleFormu } from "@/components/urun-ekle-formu";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";

export default async function UrunEklePage() {
  const { rol, adSoyad } = await mevcutKullaniciGetir();

  return (
    <AppShell title="Ürün Ekle" backHref="/yonetim" rol={rol} adSoyad={adSoyad}>
      <UrunEkleFormu />
    </AppShell>
  );
}
