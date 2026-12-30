import type { Konum, StokSatiri } from "@/lib/referans-veri";

// Rafa bu miktar sığmıyorsa hata metni, sığıyorsa null döner. Asıl kural
// veritabanındadır (0018_raf_kapasite_siniri.sql); bu yalnızca erken uyarıdır.
export function kapasiteHatasi(raf: Konum, stoklar: StokSatiri[], miktar: number): string | null {
  const dolu = stoklar
    .filter((s) => s.depo_kodu === raf.depo_kodu && s.raf_kodu === raf.code)
    .reduce((toplam, s) => toplam + s.miktar, 0);
  if (dolu + miktar <= raf.kapasite) return null;
  const bosYer = Math.max(raf.kapasite - dolu, 0);
  return `Raf kapasitesi yetersiz: ${raf.code} kapasitesi ${raf.kapasite}, dolu ${dolu}, boş yer ${bosYer}, girilen ${miktar}`;
}
