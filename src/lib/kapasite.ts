import type { Konum, StokSatiri } from "@/lib/referans-veri";

export function rafBosYer(raf: Konum, stoklar: StokSatiri[]): number {
  const dolu = stoklar
    .filter((s) => s.depo_kodu === raf.depo_kodu && s.raf_kodu === raf.code)
    .reduce((toplam, s) => toplam + s.miktar, 0);
  return Math.max(raf.kapasite - dolu, 0);
}

// Rafa bu miktar sığmıyorsa hata metni, sığıyorsa null döner. Asıl kural
// veritabanındadır (0018_raf_kapasite_siniri.sql); bu yalnızca erken uyarıdır.
export function kapasiteHatasi(raf: Konum, stoklar: StokSatiri[], miktar: number): string | null {
  const bosYer = rafBosYer(raf, stoklar);
  if (miktar <= bosYer) return null;
  return `Raf kapasitesi yetersiz: ${raf.code} kapasitesi ${raf.kapasite}, boş yer ${bosYer}, girilen ${miktar}`;
}
