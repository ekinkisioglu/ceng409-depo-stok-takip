# 4. Veri Akış Diyagramı (DFD)

> Not: Seviye-0/Seviye-1, çok sayıda süreç+depo+varlık arasındaki ilişkiyi tek bir çizimde göstermeye çalıştığında ok çakışmaları nedeniyle okunması zorlaşıyordu; bunun yerine her sürecin girdi/okuma-yazma/çıktısını açıkça listeleyen bir tablo kullanılmıştır — bilgi kaybı yoktur, yalnızca gösterim netleştirilmiştir.

## 4.1 Bağlam Diyagramı (Context Diagram)

Sistem sınırı ve dış varlıklar:

```mermaid
flowchart LR
    DP([Depo Personeli])
    DS([Depo Sorumlusu])
    OE([Öğretim Elemanı / Değerlendirici])

    SYS[["MOBİL DEPO VE STOK TAKİP SİSTEMİ"]]

    DP -- "Giriş bilgisi, ürün arama, stok giriş/çıkış/transfer/sayım isteği" --> SYS
    SYS -- "Ürün/stok bilgisi, işlem onayı/hata mesajı, uyarılar" --> DP

    DS -- "Giriş bilgisi, onay/red kararları, sorgu/filtre istekleri" --> SYS
    SYS -- "Stok raporu, hareket geçmişi, kritik stok uyarısı, düzeltme talepleri" --> DS

    OE -- "Test hesabıyla giriş, demo işlemleri" --> SYS
    SYS -- "Canlı sistem erişimi" --> OE
```

## 4.2 Seviye-0 DFD (Ana Süreçler)

**Veri depoları:** D1 Kullanıcılar · D2 Ürünler · D3 Depolar/Konumlar · D4 StokHareketleri · D5 DüzeltmeTalepleri (sayım farkları)

| Süreç | Girdi | Veri (oku/yaz) | Çıktı |
|---|---|---|---|
| **P1** Kimlik Doğrulama ve Yetkilendirme | kullanıcı adı/şifre (Personel, Sorumlu) | D1 oku | oturum + rol, doğrulama sonucu |
| **P2** Ürün Arama | ürün kodu/adı (Personel) | D2 oku | ürün bilgisi |
| **P3** Stok Girişi | giriş miktarı + konum (Personel) | D2 oku/yaz · D3 oku · D4 yaz (GİRİŞ) | sonuç |
| **P4** Stok Çıkışı | çıkış miktarı + konum (Personel) | D2 oku/yaz · D3 oku · D4 yaz (ÇIKIŞ) | sonuç/uyarı; güncel miktar → P8 |
| **P5** Depo/Raf Transferi | transfer isteği (kaynak/hedef + miktar) | D2 oku/yaz · D3 oku · D4 yaz (TRANSFER) | sonuç |
| **P6** Sayım / Düzeltme | fiziksel sayım (Personel), onay/red (Sorumlu) | D2 oku/yaz (onaylanınca) · D5 yaz/oku | sonuç |
| **P7** Stok ve Geçmiş Sorgulama | sorgu/filtre (Sorumlu) | D2 oku · D4 oku | stok raporu / geçmiş |
| **P8** Kritik Stok Uyarısı | güncel miktar (P4'ten) | D2 oku (kritik eşik) | uyarı (Sorumlu) |

## 4.3 Seviye-1 DFD — P4 Stok Çıkışı (ayrıntılandırma)

Aynı "adım numarası + harf" notasyonu (bkz. `02-is-akisi-diyagrami.md`) burada alt-süreç seviyesinde kullanılmıştır:

**Normal akış:** 4.1 Ürün + konum doğrula → 4.2 Yetki kontrolü → 4.3 Stok yeterlilik kontrolü → 4.4 Hareketi kaydet, stoğu güncelle → 4.5 Kritik seviye kontrolü

**Veri:** 4.1→D2,D3 oku · 4.2→D1 oku · 4.3→D2 oku · 4.4→D2 yaz, D4 yaz · 4.5→D2 oku, uyarı→Sorumlu

| Adım | Tür | Tetikleyen | Davranış | Kod |
|---|---|---|---|---|
| **4.1E** | İstisna | Ürün/konum geçersiz | Hata döner, Personel'e bildirilir | S1 |
| **4.2E** | İstisna | Yetkisiz | Hata döner, işlem durur | S9 |
| **4.3E** | İstisna | Yetersiz stok | Uyarıyla döner, işlem durur | S2 |

## 4.4 Notlar / İzlenebilirlik

- P1–P8 süreçleri, `01-gereksinim-analizi.md` içindeki İG1–İG12 ile birebir eşleşir (örn. P4 ↔ İG5, P8 ↔ İG10, P6 ↔ İG11).
- D4 (StokHareketleri) veri deposu **append-only**'dir; bu kural İK2 ile tutarlıdır.
- Seviye-1 ayrıntısındaki 4.1–4.3 sırası, `03-surec-akis-diyagrami.md`'deki Stok Çıkışı sürecinin 4E/5E/6E dallanma noktalarıyla aynıdır — böylece gereksinim → senaryo → süreç → veri akışı arasında izlenebilirlik korunur.
