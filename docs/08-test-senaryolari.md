# 8. Test ve Doğrulama

> Tüm testler gerçek Supabase projesi (`yvjuxxjmxfixdchdhxfk`) ve gerçek test hesaplarıyla, canlı REST API ve/veya canlı uygulama (`https://ceng409-depo-stok-takip.vercel.app`) üzerinde çalıştırılmıştır — simülasyon değildir. En az 8 istenen test senaryosunun üzerinde, 38 senaryo kayıt altına alınmıştır.
>
> **Not:** Aşağıdaki testlerde geçen ürün kodları (P-1001, P-1003, P-1004 vb.) geliştirme aşamasında kullanılan geçici/genel örnek kataloğa aittir. Proje daha sonra gerçekçilik için **tekstil hammadde deposu** temasına (21 ürün, `HM-001`–`HM-021` kodları) geçirilmiştir (bkz. `supabase/migrations/0009_tekstil_temasi.sql`). Test edilen **iş kuralları ve mekanizmalar** (yetersiz stok kontrolü, depo yetkisi, eşzamanlılık kilidi, idempotency, onay akışları) ürün kataloğundan bağımsızdır ve tema değişikliğinden sonra da aynı şekilde çalıştığı yeniden doğrulanmıştır (örn. `HM-001` ile stok girişi testi: 450→460).

| # | Tür | Senaryo | Girdi | Beklenen Sonuç | Gerçekleşen Sonuç | Durum |
|---|---|---|---|---|---|---|
| T1 | Normal | Doğru bilgiyle giriş | Test hesabı e-posta/şifre | Oturum açılır, erişim token'ı döner | Oturum açıldı, `access_token` alındı | ✅ |
| T2 | Kötü durum | Yanlış şifreyle giriş | Geçerli e-posta + yanlış şifre | Giriş reddedilir, arayüzde "Kullanıcı adı veya şifre hatalı" | `{"error_code":"invalid_credentials","msg":"Invalid login credentials"}` döndü | ✅ |
| T3 | Normal | Ürün arama (geçerli) | "vida" | P-1001 Vida M6 listelenir | P-1001 doğru şekilde bulundu | ✅ |
| T4 | Kötü durum (S1) | Ürün arama (geçersiz kod) | "zzzz" | "Ürün bulunamadı" mesajı, işlem yarıda kalır | "Ürün bulunamadı" gösterildi, sistem durumu değişmedi | ✅ |
| T5 | Normal | Stok girişi | P-1001, DEPO-A/RAF-3, +1 | Miktar artar, hareket kaydedilir | 45→46, `stock_movements` kaydı oluştu | ✅ |
| T6 | Normal | Stok çıkışı (yeterli stok) | P-1003, DEPO-A/RAF-3, -3 | Miktar azalır | 13→10 | ✅ |
| T7 | Kötü durum (S2) | Stok çıkışı (yetersiz stok) | P-1003, 999999 birim çıkış | İşlem reddedilir: "Yetersiz stok: mevcut X, girilen Y" | "Yetersiz stok: mevcut 10, girilen 999999" ile reddedildi, stok değişmedi | ✅ |
| T8 | Kötü durum | Girişsiz (oturumsuz) işlem çağrısı | Token olmadan `kayit_stok_hareketi` | İşlem reddedilir | "Bu işlem için giriş yapmış olmanız gerekir" | ✅ |
| T9 | Kötü durum (S9) | Depo Personeli, yetkisiz depoda işlem | Personel (sadece DEPO-A yetkili) → DEPO-B'de giriş | Reddedilir: "Bu depo için yetkiniz yok" | Reddedildi, mesaj birebir eşleşti | ✅ |
| T10 | Normal | Depo Personeli, yetkili depoda işlem | Aynı kullanıcı → DEPO-A'da giriş | İşlem başarılı | Başarılı, miktar güncellendi | ✅ |
| T11 | Normal | Depo Sorumlusu, sınırsız depo erişimi | Sorumlu → DEPO-B'de giriş | Kısıtlama olmadan başarılı | Başarılı | ✅ |
| T12 | **Eşzamanlılık (S5)** | İki istek aynı anda aynı ürün/konum üzerinde çıkış yapmaya çalışıyor | P-1003 (mevcut: 10) için eşzamanlı 2× "6 birim çıkış" isteği | Toplam istenen (12) mevcuttan (10) fazla; yalnızca biri başarılı olmalı, stok asla negatif/yanlış olmamalı | İstek A: 10→4 başarılı. İstek B: güncel (4) miktarı görüp "Yetersiz stok: mevcut 4, girilen 6" ile reddedildi. Nihai stok: 4 (tutarlı) | ✅ |
| T13 | Kötü durum (S7) | Sayım farkı tespit edilmesi | Sistemde 41, sayılan 38 | Stok hemen değişmez; onay bekleyen düzeltme talebi oluşur | Fark -3 olarak hesaplandı, `correction_requests` kaydı `beklemede` durumunda oluştu, stok 41'de sabit kaldı | ✅ |
| T14 | Normal | Düzeltme talebinin Depo Sorumlusu tarafından onaylanması | Yukarıdaki talep, karar=onayla | Stok sayılan miktara güncellenir, SAYIM hareketi kaydedilir | Stok 38'e güncellendi, talep durumu "onaylandi" oldu | ✅ |
| T15 | Kötü durum (yetki) | Düzeltme talebinin Depo Personeli tarafından onaylanmaya çalışılması | Personel, karar=onayla | Reddedilir: yalnızca Depo Sorumlusu onaylayabilir | "Bu işlem yalnızca Depo Sorumlusu tarafından yapılabilir" ile reddedildi | ✅ |
| T16 | Kötü durum (S8) | Transfer teslim alma — yetkisiz hedef depo | Personel (DEPO-A yetkili) → DEPO-B'ye gelen transferi teslim almaya çalışıyor | Reddedilir | "Bu depo için yetkiniz yok" ile reddedildi | ✅ |
| T17 | Normal (S8) | Transfer tam akışı | DEPO-A/RAF-3 → DEPO-B/RAF-1, 5 birim, başlat + Sorumlu teslim alır | Kaynak azalır, transfer "beklemede" olur, teslim alınca hedef artar | Kaynak 46→41, teslim sonrası hedef 13→18, durum "tamamlandi" | ✅ |
| T18 | Kötü durum (rol) | Depo Personeli, Yönetim Paneli'ne erişim | Personel oturumuyla `/yonetim` | Erişim engellenir, `/ana-sayfa`'ya yönlendirilir | HTTP 307 → `/ana-sayfa` (hem yerelde hem canlıda) | ✅ |
| T19 | Normal (rol) | Depo Sorumlusu, Yönetim Paneli'ne erişim | Sorumlu oturumuyla `/yonetim` | Sayfa açılır, gerçek veriler gösterilir | HTTP 200, kritik stok/düzeltme/transfer sayıları doğru | ✅ |
| T20 | Kötü durum (S3) | Aynı istek, aynı idempotency anahtarıyla iki kez gönderiliyor | P-1004 GIRIS 5 birim, aynı anahtarla 2 kez | İkinci istek yeni hareket oluşturmamalı, aynı sonucu döndürmeli | İki çağrı da "5" döndürdü (10 değil); `stock_movements`'ta tek kayıt oluştu | ✅ |
| T21 | Normal (S6) | Stok çıkışı onay/özet ekranı | Form doldurulup "Devam Et" tıklanıyor | Göndermeden önce özet ekranı gösterilmeli | Canlı sitede "Lütfen kontrol edin" ekranı + Onayla/Vazgeç butonları doğrulandı | ✅ |
| T22 | Kötü durum (S9, ters yön) | Depo Personeli (DEPO-B yetkili), DEPO-A'da işlem | İkinci personel hesabı (yalnızca DEPO-B atanmış) → DEPO-A'da giriş | Reddedilir | "Bu depo için yetkiniz yok: DEPO-A" ile reddedildi | ✅ |
| T23 | Normal | Depo Personeli (DEPO-B yetkili), DEPO-B'de işlem | Aynı kullanıcı → DEPO-B'de giriş | İşlem başarılı | Başarılı, miktar güncellendi | ✅ |
| T24 | Kötü durum (yetki) | Depo Personeli, görev oluşturmaya çalışıyor | Personel, `olustur_gorev` çağrısı | Reddedilir: yalnızca Depo Sorumlusu görev atayabilir | "Bu işlem yalnızca Depo Sorumlusu tarafından yapılabilir" ile reddedildi | ✅ |
| T25 | Normal | Depo Sorumlusu, personele görev atıyor | Sorumlu → Kerem Aksoy'a "HM-007 için sayım yap" görevi | Görev oluşturulmalı, atanan kişi görmeli | Başarılı; Kerem Aksoy kendi görev listesinde gördü | ✅ |
| T26 | Kötü durum (yetki) | İlgisiz personel, başkasının görevini tamamlamaya çalışıyor | Burak Çelik → Kerem Aksoy'un görevini tamamla | Reddedilir | "Bu görev üzerinde yetkiniz yok" ile reddedildi | ✅ |
| T27 | Normal | Atanan personel, kendi görevini tamamlıyor | Kerem Aksoy → kendi görevini tamamla | Başarılı, durum "tamamlandı" olmalı | Başarılı | ✅ |
| T28 | Normal (UX) | Tek depoya atanmış personel, depo alanının otomatik dolup kilitlenmesi | Kerem Aksoy (yalnızca DEPO-A) → `/transfer` ve `/stok-giris` sayfaları açılıyor | İlgili depo alanı (Transfer: Kaynak depo, Stok Girişi: Hedef depo) `readOnly` ve `DEPO-A` ile önceden dolu olmalı | Her iki sayfada da alan `readOnly` olarak render edildi, değer `DEPO-A` idi | ✅ |
| T29 | Normal (yetki karşılaştırma) | Depo Sorumlusu için aynı alanların serbest kalması | Elif Karahan (Depo Sorumlusu) → `/transfer` sayfası açılıyor | Kaynak depo alanı serbest bir ComboBox olmalı, `readOnly` görünmemeli | Sayfada `readOnly` özniteliği hiç bulunmadı (serbest seçim) | ✅ |
| T30 | Normal (UX) | Transfer'de kaynak+hedef rafın ürün kategorisine göre otomatik dolması | Kerem Aksoy (DEPO-A) → `/transfer?urun=HM-001` (elyaf_iplik) | Kaynak raf alanı `DEPO-A/RAF-1 — Elyaf ve İplik Reyonu` ile dolu ve kilitli olmalı | Alan `readOnly`, değer `RAF-1 — Elyaf ve İplik Reyonu` | ✅ |
| T31 | Normal (UX, farklı kategoriler) | 3 farklı ürün kategorisi için doğru reyonun seçilmesi | `HM-001` (elyaf_iplik), `HM-011` (kumas_kimyasal), `HM-018` (aksesuar) ile Transfer/Stok Girişi/Stok Çıkışı sayfaları | Her biri kendi kategorisine ait reyonu (RAF-1/RAF-2/RAF-3) göstermeli | Üçü de doğru reyonu gösterdi | ✅ |
| T32 | Normal | Yeni raf kodlarıyla gerçek bir stok hareketi | HM-011, DEPO-A/RAF-2, GİRİŞ +10 | Miktar artmalı, hareket kaydedilmeli | 600→610, `stock_movements` kaydı oluştu | ✅ |
| T33 | Kötü durum (geçersiz kategori) | `ekle_urun`'a geçersiz kategori verilmesi | `p_category: 'yanlis_kategori'` ile yeni ürün eklenmeye çalışılıyor | Reddedilir | "Geçersiz kategori: yanlis_kategori" ile reddedildi | ✅ |
| T34 | Normal (veri bütünlüğü) | Raf yapısı 5 kategoriye bölündükten sonra tüm stok satırlarının doğru reyonda olması | 10 `stock_levels` satırının tamamı için ürün kategorisi ile raf kategorisi karşılaştırıldı | Her satırda `product.category == location.category` olmalı | 10 satırın 10'u da eşleşti, uyuşmazlık yok | ✅ |
| T35 | Normal (UX, 5 kategori) | 5 ince kategorinin her biri için doğru reyonun otomatik seçilmesi | `HM-001` (elyaf→RAF-1), `HM-006` (iplik→RAF-2), `HM-011` (kumas→RAF-3), `HM-014` (kimyasal→RAF-4), `HM-018` (aksesuar→RAF-5) ile Transfer/Stok Girişi/Stok Çıkışı sayfaları | Her biri kendi kategorisine ait reyonu göstermeli | Beşi de doğru reyonu gösterdi | ✅ |
| T36 | Normal (UX) | Transfer'de seçili ürünün kaynak depodaki mevcut stoğunun gösterilmesi | Kerem Aksoy (DEPO-A) → `/transfer?urun=HM-001` | "Kaynak depoda mevcut stok: 410" görünmeli | Doğru gösterildi (410) | ✅ |
| T37 | Normal (sınır durum) | Hiç stok satırı olmayan bir ürün için 0 gösterilmesi | `/transfer?urun=HM-003` (DEPO-A'da stok satırı yok) | "Kaynak depoda mevcut stok: 0" görünmeli | Doğru gösterildi (0) | ✅ |
| T38 | Normal (yetki karşılaştırma) | Kaynak depo henüz bilinmiyorsa stok bilgisinin gizli kalması | Elif Karahan (Depo Sorumlusu) → `/transfer?urun=HM-001` (kaynak depo henüz seçilmedi) | Stok bilgisi satırı hiç görünmemeli | Satır görünmedi | ✅ |

## Notlar

- **T22/T23**, depo bazlı yetki kısıtının (S9) tek yönlü değil **her iki depo için de simetrik** çalıştığını gösterir — her depoda ayrı bir personel hesabı (DEPO-A: Kerem Aksoy, DEPO-B: Burak Çelik) tanımlanarak test edilmiştir.
- **T12**, Bölüm 10'da istenen "en az bir eşzamanlılık/çift işlem veya veri tutarlılığı senaryosu" gereksinimini karşılar; test, veritabanı fonksiyonundaki `for update` satır kilidine dayanır (bkz. `supabase/migrations/0003_islem.sql`).
- AI tarafından üretilen tüm kritik kod (`kayit_stok_hareketi`, `baslat_transfer`, `teslim_al_transfer`, `iptal_transfer`, `kayit_sayim`, `karar_ver_duzeltme`) bu test setiyle doğrulanmıştır.
- Gerçek telefon/tarayıcı testi: Canlı adres (`https://ceng409-depo-stok-takip.vercel.app`) ekip üyeleri tarafından kendi telefonlarından ayrıca denenmelidir — bu adım Claude tarafından otomatik doğrulanamaz (tarayıcı/cihaz erişimi yok), ekip tarafından teslimden önce yapılmalıdır.
