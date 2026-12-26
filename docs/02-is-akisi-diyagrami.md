# 2. İş Akış Diyagramı (Workflow Diagram)

> Notasyon: Hafta 5'te ("Senaryolarla Sistem Düşüncesi") işlenen yapı kullanılmıştır — önce **Normal Akış** (her şey yolunda giderse izlenen tek, sade sıra), ardından her adımın **Dallanma Noktaları** (adım numarası + harf: **A** = Alternatif, **E** = İstisna). Kötü durum kodları (`01-gereksinim-analizi.md`'deki S1–S12) her dallanma noktasında belirtilmiştir.

## 2.1 Kulvarlı İş Akışı

![Kulvarlı iş akış diyagramı](diyagramlar/is-akisi.png)

Normal akışın sade hâli:

```mermaid
flowchart LR
    A1["1 · Giriş yap"] --> A2["2 · Ürün ara,<br/>işlem türü seç"]
    A2 --> A3["3 · Miktar +<br/>konum gir"]
    A3 --> A4["4 · Yetki<br/>kontrolü geçer"]
    A4 --> A5["5 · Stok / iş kuralı<br/>kontrolü geçer"]
    A5 --> A6["6 · Hareket kalıcı<br/>veritabanına yazılır"]
    A6 --> A7["7 · Depo Sorumlusu<br/>paneli güncellenir"]
```

*(Adım 1–3: Depo Personeli · Adım 4–6: Sistem · Adım 7: Sistem → Depo Sorumlusu)*

## 2.2 Dallanma Noktaları

| Adım | Tür | Tetikleyen | Davranış | Kod |
|---|---|---|---|---|
| **4E** | İstisna | Kullanıcının bu depoda/işlemde yetkisi yok | İşlem tamamen engellenir, "yetkiniz yok" gösterilir; akış adım 1'e döner | S9 |
| **5E1** | İstisna | Çıkış miktarı mevcut stoktan büyük | İşlem engellenir, "yetersiz stok: mevcut X, girilen Y" gösterilir; akış adım 3'e döner | S2 |
| **5E2** | İstisna | İki kullanıcı aynı üründe eşzamanlı işlem yapıyor | Veritabanı satır kilidiyle ikinci istek güncel veriyle yeniden değerlendirilir, gerekirse reddedilir | S5 |
| **5A** | Alternatif | Sayımda fiziksel miktar sistemdekinden farklı | Stok **değişmez**; düzeltme talebi oluşturulur, Depo Sorumlusu onayına gider | S7 |
| **6A** | Alternatif | Yeni miktar kritik seviyenin altında | İşlem **engellenmez**, tamamlanır; ek olarak Depo Sorumlusu'na kritik stok uyarısı üretilir | S11 |

## Notlar

- **S9 (yetkisiz erişim):** Yetki kontrolü (4. adım), ürün/konuma herhangi bir yazma işlemi yapılmadan önce yapılır — engellenen kullanıcı hiçbir stok verisini değiştiremez.
- **S2 (yetersiz stok):** İş kuralı kontrolü (5. adım) veritabanı/sunucu tarafında yapılır, yalnızca arayüzde değil.
- **S5 (eşzamanlılık):** İkinci istek, ilkinin işlenmesinden sonra güncel stok değeriyle yeniden değerlendirilir; bu nedenle 5. adım atomik bir veritabanı işlemi (transaction + satır kilidi) içinde çalışmalıdır.
- **S7 (sayım farkı):** 5A bir "alternatif"tir, "istisna" değildir — çünkü sayım işleminin kendisi geçerli bir iş akışıdır, sadece sonucu farklı bir yola (onay) girer.
- **S11 (kritik seviye):** 6A akışı durdurmaz; yalnızca Depo Sorumlusu'na bildirim üretir, işlem 7. adımda normal şekilde tamamlanır.
- Her stok hareketi (6. adım), rolünden bağımsız olarak Depo Sorumlusu'nun izleyebileceği geçmişe otomatik olarak düşer.
