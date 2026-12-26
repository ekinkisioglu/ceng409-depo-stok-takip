# 3. Süreç Akış Diyagramı — Stok Çıkışı (uçtan uca kritik süreç)

> Notasyon: Hafta 5'teki ("Senaryolarla Sistem Düşüncesi") **Normal Akış + Dallanma Noktası** yapısı, tek bir uçtan uca kritik süreç (Stok Çıkışı) üzerinde ayrıntılandırılmıştır. Adım numarası + harf (**A** = Alternatif, **E** = İstisna) ile işaretlenmiştir; her dallanma noktası hangi kayda (tablo) yazdığını da belirtir.

## 3.1 Sorumlu – İşlem – Belge/Kayıt Diyagramı

![Stok çıkışı süreç akış diyagramı](diyagramlar/surec-akisi-stok-cikisi.png)

Normal akışın sade hâli:

```mermaid
flowchart LR
    T0["Tetikleyici: sevkiyat/<br/>üretim için çıkış gerekiyor"] --> P1["1 · Ürünü kod/ad<br/>ile ara"]
    P1 --> P2["2 · Çıkış miktarı +<br/>kaynak konum gir"]
    P2 --> P3["3 · İşlemi onayla<br/>/ gönder"]
    P3 --> S1["4 · Ürün/konum<br/>geçerliliği kontrolü"]
    S1 --> S2["5 · Yetki kontrolü"]
    S2 --> S3["6 · Miktar ≤ mevcut<br/>stok kontrolü"]
    S3 --> S4["7 · Stok Hareketleri<br/>tablosuna yaz + stok güncelle"]
    S4 --> S5["8 · Kritik seviye<br/>kontrolü"]
    S5 --> E1["Sonuç: Çıkış tamamlandı,<br/>güncel stok gösterildi"]
```

*(Adım 1–3: Depo Personeli · Adım 4–8: Sistem · Sonuç: Sistem → Depo Sorumlusu'nun izleyebileceği kayıt)*

## 3.2 Dallanma Noktaları

| Adım | Tür | Tetikleyen | Davranış | Yazılan kayıt | Kod |
|---|---|---|---|---|---|
| **4E** | İstisna | Ürün veya konum geçersiz | Hata gösterilir, akış adım 1'e döner | — | S1 |
| **5E** | İstisna | Kullanıcının bu depoda çıkış yetkisi yok | İşlem reddedilir: yetki hatası | — | S9 |
| **6E** | İstisna | Miktar mevcut stoktan büyük | İşlem reddedilir: yetersiz stok | — | S2 |
| **8A** | Alternatif | Yeni miktar kritik seviyenin altında | İşlem **tamamlanır**; ürün ayrıca Depo Sorumlusu'nun kritik stok listesinde görünür | — (liste, güncel stok ile `critical_level` karşılaştırılarak hesaplanır) | S11 |

## Notlar

- 4. adımdan 7. adıma kadar olan tüm kontroller **tek bir atomik veritabanı işlemi (transaction)** içinde yapılır; aksi halde S5 (eşzamanlılık) senaryosunda iki kullanıcı aynı anda geçerli kontrolü geçip negatif stok oluşturabilir.
- 7. adımda yazılan Stok Hareketleri tablosunda kayıt silinmez; ürün, miktar ve konum bilgisi sonradan değiştirilmez. Tek istisna, bekleyen bir transferin `status` alanıdır: teslim alınınca `tamamlandi`, iptal edilince `iptal` olur. Yanlış kayıtlar ters hareketle düzeltilir (bkz. İK2, `01-gereksinim-analizi.md`).
- 8A, akışı durdurmayan bir "alternatif"tir — kritik seviye uyarısı üretimi, çıkışın kendisini engellemez.
- Bu süreç, Stok Girişi ve Transfer süreçleri için de aynı iskelet (ara → doğrula → yetki/iş kuralı kontrolü → kalıcı kayıt → kritik seviye kontrolü) ile uyarlanır; aralarındaki fark yalnızca kontrol yönü (giriş: stok artar / çıkış: stok kontrollü azalır / transfer: iki konum birlikte güncellenir) ve ek durum alanlarıdır (örn. transferde "beklemede/teslim alındı" durumu — S8).
