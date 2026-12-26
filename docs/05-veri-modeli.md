# 5. Veri Modeli

> ⚠️ Bu veri modeli, gereksinimlerden (`01-gereksinim-analizi.md`) ve DFD'deki veri depolarından (`04-veri-akis-diyagrami.md`: D1–D6) türetilmiştir. Supabase şeması kurulurken **AI'ya "bana bir stok takip şeması öner" denmeyecek** — doğrudan bu modeldeki tablo/alan/ilişki yapısı uygulanacaktır (bkz. checklist C.3).

## 5.1 Varlık-İlişki Diyagramı

![Veri modeli](diyagramlar/veri-modeli.png)

Aynı modelin düzenlenebilir hâli (tüm alanlarla):

```mermaid
erDiagram
    USERS ||--o{ WAREHOUSE_ASSIGNMENTS : "atanır"
    WAREHOUSES ||--o{ WAREHOUSE_ASSIGNMENTS : "atanır"
    WAREHOUSES ||--o{ LOCATIONS : "içerir"
    PRODUCTS ||--o{ STOCK_LEVELS : "stoğu vardır"
    LOCATIONS ||--o{ STOCK_LEVELS : "stoğu vardır"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : "hareketi vardır"
    LOCATIONS |o--o{ STOCK_MOVEMENTS : "kaynak/hedef"
    USERS ||--o{ STOCK_MOVEMENTS : "yapar"
    PRODUCTS ||--o{ CORRECTION_REQUESTS : "için açılır"
    LOCATIONS ||--o{ CORRECTION_REQUESTS : "için açılır"
    USERS ||--o{ CORRECTION_REQUESTS : "talep eder / onaylar"
    USERS ||--o{ TASKS : "atar / atanır"
    PRODUCTS |o--o{ TASKS : "ilgili ürün"
    WAREHOUSES |o--o{ TASKS : "ilgili depo"

    USERS {
        uuid id PK
        text email
        text full_name
        text role "depo_personeli | depo_sorumlusu"
        timestamptz created_at
    }

    WAREHOUSES {
        uuid id PK
        text code
        text name
    }

    LOCATIONS {
        uuid id PK
        uuid warehouse_id FK
        text code
        text name
        text category
        numeric capacity
    }

    WAREHOUSE_ASSIGNMENTS {
        uuid user_id FK
        uuid warehouse_id FK
    }

    PRODUCTS {
        uuid id PK
        text code
        text name
        text unit "adet | koli | kg | ..."
        text category
        numeric critical_level
        timestamptz created_at
    }

    STOCK_LEVELS {
        uuid product_id FK
        uuid location_id FK
        numeric quantity
    }

    STOCK_MOVEMENTS {
        uuid id PK
        uuid product_id FK
        text movement_type "GIRIS | CIKIS | TRANSFER | SAYIM"
        numeric quantity
        uuid source_location_id FK
        uuid target_location_id FK
        uuid user_id FK
        text status "tamamlandi | beklemede | iptal"
        text note
        uuid idempotency_key
        timestamptz created_at
    }

    CORRECTION_REQUESTS {
        uuid id PK
        uuid product_id FK
        uuid location_id FK
        numeric system_quantity
        numeric counted_quantity
        numeric difference
        text status "beklemede | onaylandi | reddedildi"
        uuid requested_by FK
        uuid approved_by FK
        timestamptz created_at
        timestamptz resolved_at
    }

    TASKS {
        uuid id PK
        text title
        text description
        uuid product_id FK
        uuid warehouse_id FK
        uuid assigned_to FK
        uuid created_by FK
        text status "bekliyor | tamamlandi | iptal"
        timestamptz created_at
        timestamptz completed_at
    }
```

## 5.2 Tablo Açıklamaları

### USERS
Giriş yapan kullanıcılar ve rolleri. `role` yalnızca iki değer alır: `depo_personeli`, `depo_sorumlusu` (İG2). Supabase kullanılıyorsa bu tablo `auth.users` ile `id` üzerinden eşlenir (bire bir).

### WAREHOUSES
Depo/ambar tanımları. (V1)

### LOCATIONS
Bir depoya ait raf/konum. `warehouse_id` → WAREHOUSES. (V1)

### WAREHOUSE_ASSIGNMENTS
Depo Personeli'nin hangi depo(lar)da işlem yapma yetkisi olduğunu tutan çok-çoğa ilişki tablosu. Birincil anahtar: (`user_id`, `warehouse_id`) bileşik anahtarı. Depo Sorumlusu rolündeki kullanıcılar için bu tablo kontrol edilmez (tüm depolara erişimi vardır — V3).

### PRODUCTS
Ürün kartı. `unit` alanı üründe **sabittir** ve değiştirilemez (S10 kuralı / İK4). `critical_level`: kritik stok uyarı eşiği (İG10).

### STOCK_LEVELS
Bir ürünün bir konumdaki **güncel** miktarı. Birincil anahtar: (`product_id`, `location_id`) bileşik anahtarı. `quantity >= 0` bütünlük kısıtı (İK1) — bu tablo doğrudan güncellenmez, yalnızca STOCK_MOVEMENTS kaydı yazılırken birlikte (aynı transaction içinde) güncellenir.

### STOCK_MOVEMENTS
Hareket geçmişi (İK2): kayıt silinmez; ürün, miktar ve konum bilgisi sonradan değiştirilmez. Tek istisna, bekleyen bir transferin `status` alanıdır: teslim alınınca `tamamlandi`, iptal edilince `iptal` olur. Yanlış kayıtlar ters hareketle düzeltilir. `idempotency_key`, aynı isteğin iki kez işlenmesini engeller (S3). `movement_type`:
- `GIRIS`: `target_location_id` dolu, `source_location_id` NULL
- `CIKIS`: `source_location_id` dolu, `target_location_id` NULL
- `TRANSFER`: her ikisi de dolu; `status` = `beklemede` (gönderildi) → `tamamlandi` (teslim alındı) veya `iptal` (S8 senaryosu)
- `SAYIM`: sayım sırasında oluşan ham kayıt; asıl düzeltme CORRECTION_REQUESTS üzerinden yürür

Bütünlük kısıtı: `quantity > 0`.

### CORRECTION_REQUESTS
Sayım farkı tespit edildiğinde oluşan onay bekleyen talep (S7 senaryosu / İG11). `difference = counted_quantity - system_quantity`. `status = beklemede` iken STOCK_LEVELS **değişmez**; `onaylandi` olduğunda STOCK_LEVELS güncellenir ve karşılık gelen bir STOCK_MOVEMENTS kaydı (`movement_type = SAYIM`) yazılır. `approved_by` yalnızca `role = depo_sorumlusu` olan bir kullanıcı olabilir (İK3, İK5).

### TASKS
Depo Sorumlusu'nun personele atadığı görevler (İG14; sonradan `0010_gorevler.sql` ile eklendi). `assigned_to` ve `created_by` → USERS; `product_id` ve `warehouse_id` isteğe bağlıdır. Görevi yalnızca atanan kişi veya Depo Sorumlusu sonuçlandırabilir.

## 5.3 Birincil Anahtarlar, Çokluklar ve Bütünlük Kuralları (özet)

| Kural | Açıklama |
|---|---|
| PK | Her tabloda `uuid id` (STOCK_LEVELS ve WAREHOUSE_ASSIGNMENTS hariç — onlar bileşik PK kullanır) |
| 1–N | WAREHOUSES → LOCATIONS, PRODUCTS → STOCK_MOVEMENTS, USERS → STOCK_MOVEMENTS |
| N–M | USERS ↔ WAREHOUSES (WAREHOUSE_ASSIGNMENTS üzerinden) |
| Bütünlük 1 | STOCK_LEVELS.quantity >= 0 (negatif stok asla oluşmaz — İK1) |
| Bütünlük 2 | STOCK_MOVEMENTS satırları silinemez; yalnızca bekleyen transferin `status` alanı güncellenir (İK2) |
| Bütünlük 3 | PRODUCTS.unit tüm hareketlerde sabittir, hareket bazında değiştirilemez (İK4) |
| Bütünlük 4 | CORRECTION_REQUESTS onaylanmadan STOCK_LEVELS değişmez (İK5) |
| Bütünlük 5 | WAREHOUSE_ASSIGNMENTS'ta olmayan bir depoda `depo_personeli` rolü hareket oluşturamaz (RLS ile zorunlu kılınacak — İOG3) |

## 5.4 Not

Bu model hazır bir şablondan kopyalanmamıştır; doğrudan Bölüm 1 (gereksinimler/senaryolar) ve Bölüm 4 (DFD veri depoları D1–D6) temel alınarak türetilmiştir — izlenebilirlik: İG/İK → D1–D6 → bu tablolar.
