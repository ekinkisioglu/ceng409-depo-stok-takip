# 4. Veri Akış Diyagramı (DFD)

> Not: Seviye-0, okunabilirlik için iki parçada çizilmiştir; okların çakışmaması için aynı veri deposu birden fazla yerde tekrarlanmıştır. Depo Sorumlusu P2–P4 süreçlerini de kullanabilir; sadelik için bu akışlar çizilmemiştir.

## 4.1 Bağlam Diyagramı (Context Diagram)

Sistem sınırı ve dış varlıklar:

![Bağlam diyagramı](diyagramlar/dfd-baglam.png)

## 4.2 Seviye-0 DFD (Ana Süreçler)

![Seviye-0 DFD, P1–P4 ve P8](diyagramlar/dfd-seviye0-a.png)

![Seviye-0 DFD, P5–P7, P9 ve P10](diyagramlar/dfd-seviye0-b.png)

**Veri depoları:** D1 Kullanıcı/Yetki · D2 Ürün ve Stok · D3 Depo/Konum · D4 Stok Hareketleri · D5 Düzeltme Talepleri (sayım farkları) · D6 Görevler

| Süreç | Girdi | Veri (oku/yaz) | Çıktı |
|---|---|---|---|
| **P1** Kimlik Doğrulama ve Yetkilendirme | kullanıcı adı/şifre (Personel, Sorumlu) | D1 oku | oturum + rol, doğrulama sonucu |
| **P2** Ürün Arama | ürün kodu/adı/QR (Personel) | D2 oku · D3 oku | ürün bilgisi |
| **P3** Stok Girişi | giriş miktarı + konum (Personel) | D1 oku · D2 oku/yaz · D3 oku · D4 yaz (GİRİŞ) | sonuç |
| **P4** Stok Çıkışı | çıkış miktarı + konum (Personel) | D1 oku · D2 oku/yaz · D3 oku · D4 yaz (ÇIKIŞ) | sonuç/uyarı; güncel miktar → P8 |
| **P5** Depo/Raf Transferi | transfer isteği (kaynak/hedef + miktar), teslim al / iptal (Personel, Sorumlu) | D1 oku · D2 oku/yaz · D3 oku · D4 oku/yaz (TRANSFER) | transfer durumu, bekleyen transferler |
| **P6** Sayım / Düzeltme | fiziksel sayım (Personel), onay/red (Sorumlu) | D1 oku · D2 oku/yaz (onaylanınca) · D4 yaz (SAYIM) · D5 oku/yaz | fark, talep durumu |
| **P7** Stok ve Geçmiş Sorgulama | sorgu/filtre (Personel, Sorumlu) | D2 oku · D4 oku | stok raporu / geçmiş |
| **P8** Kritik Stok Uyarısı | güncel miktar (P4'ten) | D2 oku (kritik eşik) | uyarı (Sorumlu) |
| **P9** Görev Yönetimi | görev tanımı (Sorumlu), tamamlandı/iptal (Personel) | D1 oku · D6 oku/yaz | atanan görevler, görev durumu |
| **P10** Ürün Tanımlama | yeni ürün kartı (Sorumlu) | D2 oku/yaz | kayıt sonucu |

## 4.3 Seviye-1 DFD — P4 Stok Çıkışı (ayrıntılandırma)

![Seviye-1 DFD, Stok Çıkışı](diyagramlar/dfd-seviye1-stok-cikisi.png)

Aynı "adım numarası + harf" notasyonu (bkz. `02-is-akisi-diyagrami.md`) burada alt-süreç seviyesinde kullanılmıştır:

**Normal akış:** 4.1 Ürün + konum doğrula → 4.2 Yetki kontrolü → 4.3 Stok yeterlilik kontrolü → 4.4 Hareketi kaydet, stoğu güncelle → 4.5 Kritik seviye kontrolü

**Veri:** 4.1→D2,D3 oku · 4.2→D1 oku · 4.3→D2 oku · 4.4→D2 yaz, D4 yaz · 4.5→D2 oku, uyarı→Sorumlu

| Adım | Tür | Tetikleyen | Davranış | Kod |
|---|---|---|---|---|
| **4.1E** | İstisna | Ürün/konum geçersiz | Hata döner, Personel'e bildirilir | S1 |
| **4.2E** | İstisna | Yetkisiz | Hata döner, işlem durur | S9 |
| **4.3E** | İstisna | Yetersiz stok | Uyarıyla döner, işlem durur | S2 |

## 4.4 Notlar / İzlenebilirlik

- P1–P10 süreçleri `01-gereksinim-analizi.md` içindeki gereksinimlerle izlenebilir (örn. P4 ↔ İG5, P8 ↔ İG10, P6 ↔ İG11, P9 ↔ İG14, P10 ↔ İG13).
- D4 (Stok Hareketleri) veri deposunda kayıt silinmez; ürün, miktar ve konum bilgisi sonradan değiştirilmez. Tek istisna, bekleyen bir transferin `status` alanıdır: teslim alınınca `tamamlandi`, iptal edilince `iptal` olur (İK2).
- Seviye-1 ayrıntısındaki 4.1–4.3 sırası, `03-surec-akis-diyagrami.md`'deki Stok Çıkışı sürecinin 4E/5E/6E dallanma noktalarıyla aynıdır — böylece gereksinim → senaryo → süreç → veri akışı arasında izlenebilirlik korunur.
