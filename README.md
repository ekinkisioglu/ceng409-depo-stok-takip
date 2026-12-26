# CENG 409 — Mobil Depo ve Stok Takip Sistemi

Pamukkale Üniversitesi Endüstri Mühendisliği, CENG 409 Sistem Analizi ve Tasarımı dönem projesi.

- **Canlı uygulama:** https://ceng409-depo-stok-takip.vercel.app
- **Test hesapları (tamamen sentetik):**
  - Depo Personeli — Kerem Aksoy (sadece DEPO-A yetkili): `depo.test.ceng409@mailinator.com` / `w63mehh1EIScU2!1`
  - Depo Personeli — Burak Çelik (sadece DEPO-B yetkili): `depo.b.personel.ceng409@mailinator.com` / `D9OUOudAp3HMJd!3`
  - Depo Sorumlusu — Elif Karahan (tüm depolar + Yönetim Paneli): `depo.sorumlu.ceng409@mailinator.com` / `DexuuMLNZHS87n!2`
- **Kullanılan teknolojiler:** Next.js (App Router, TypeScript, Tailwind CSS) · Supabase (veritabanı + auth) · Vercel (canlı yayın) · `qrcode` + `@zxing/browser` (barkod/QR üretme ve kamerayla okutma)
- **Senaryo:** Tekstil üretim işletmesinin hammadde deposu — iki lokasyon (Denizli Merkez / İstanbul Şube), 21 ürün (elyaf, iplik, ham kumaş, boya/kimyasal, yardımcı malzeme)

## Durum

Adım 1-6 tamamlandı: giriş/kayıt, ürün arama/detay, stok girişi/çıkışı/transfer, sayım/düzeltme onayı, rol+depo bazlı yetkilendirme, hareket geçmişi ve Yönetim Paneli gerçek Supabase verisiyle uçtan uca çalışıyor. 7 kötü/alternatif durum (S1,S2,S5,S7,S8,S9,S11) güvenli biçimde ele alınmış, test senaryoları (eşzamanlılık dahil) çalıştırılmış durumda — bkz. `docs/08-test-senaryolari.md`. Ürün/depo verisi daha gerçekçi olması için tekstil hammadde temasına güncellendi (bkz. `supabase/migrations/0009_tekstil_temasi.sql`).

**Ek özellikler (asgari kapsamın ötesinde, kalite/gerçekçilik için):** Depo Sorumlusu'nun personele görev ataması (`/gorev-ata`, `/gorevler`), tüm durumlarda tutarlı renkli rozetler (yeşil/turuncu/kırmızı), hareket geçmişini Excel'e (CSV) aktarma, Ana Ekran'ın gerçek bir dashboard'a (bekleyen görev/kritik stok/bekleyen düzeltme/bekleyen transfer kartları) dönüştürülmesi — bkz. `supabase/migrations/0010_gorevler.sql`. Ayrıca **Depo Doluluk** ekranı (`/depo-doluluk`) — iki sekmeli: "Raf Doluluk" depo bazlı gruplanmış, her depo için genel doluluk özetiyle başlayan, kategori ikonlu ve renkli yüzde rozetli 2 sütunlu bir kart ızgarasında her rafın doluluk oranını gösterir (bkz. `supabase/migrations/0011_depo_doluluk.sql`, `0015_kapasite_duzelt.sql`); "Ürün Stokları" ise 21 ürünü kategoriye göre gruplayıp her ürün için depo bazlı (DEPO-A/DEPO-B) ayrı çubuklarla kritik seviyeye göre renklendirilmiş (yeşil/turuncu/kırmızı) stok miktarlarını gösterir — kritik eşik depo bazlı değerlendirildiği için Yönetim Paneli'nin kritik stok mantığıyla birebir tutarlıdır. Depo Personeli tek bir depoya atanmışsa Transfer/Stok Girişi/Stok Çıkışı/Sayım formlarında kendi depo kodu artık otomatik dolduruluyor ve kilitli (salt okunur) gösteriliyor — depo seçimi gereksiz bir adım olmaktan çıkarıldı; birden fazla depoya atanmışsa seçenekler yalnızca kendi depolarıyla sınırlanıyor. Her ürünün bir kategorisi (elyaf, iplik, kumaş, boya/kimyasal, aksesuar — 5 kategori) var; her depoda bu 5 kategorinin her biri için 2 fiziksel raf (A/B Blok, toplam depo başına 10, genel toplam 20) bulunuyor — bkz. `supabase/migrations/0012_raf_kategori.sql`, `0013_raf_detay.sql`, `0014_raf_ikili.sql`. Raf seçimi tek seçenek varsa otomatik kilitleniyor, birden fazla seçenek varsa (her zaman) stok miktarıyla birlikte gösterilen bir listeden seçiliyor — bu sayede aynı depo içinde bir raftan diğerine transfer de (depo içi transfer) mümkün. Transfer ekranında ürün seçerken kaynak depodaki mevcut stok miktarı ölçü birimiyle birlikte (örn. "410 kg") gösteriliyor ve gerçek transferlerle senkron kalıyor. **Barkod/QR okutma** (brief'te isteğe bağlı/kapsam dışı bırakılmıştı, sonradan gerçek kamera desteğiyle eklendi): her ürün detay sayfasında gerçek, okutulabilir bir QR etiketi gösteriliyor; Transfer/Stok Girişi/Stok Çıkışı/Sayım formlarındaki "Ürün kodu" alanında ve Ürün Ara sayfasında bir "📷 Barkod Tara" butonuyla kamera üzerinden okutma yapılabiliyor. **Responsive sol menü** — masaüstü genişlikte her zaman görünen sabit bir sidebar, mobil genişlikte ise üstteki ☰ butonuyla açılan bir çekmece; tüm sayfalara tek tıkla erişim sağlıyor. Depo Sorumlusu'na özel linkler (Yönetim Paneli, Görev Ata, Ürün Ekle) yalnızca gerçekten sorumlu olan kullanıcıya gösteriliyor; menünün altında (her iki genişlikte de ekranın altına sabitlenmiş) kullanıcı adı/rol rozeti ve bir "Çıkış Yap" butonu bulunuyor. **Ana Ekran** artık renkli istatistik kartları, ikonlu "Modüller / Hızlı Erişim" kart ızgarası ve gerçek bir "Son Hareketler" özeti gösteren bir dashboard. Arama/seçim kutularının (ürün/depo/raf ComboBox'ları, Ürün Ara, Stok Sorgula/Geçmiş filtreleri) hepsinde, bir değer girildiğinde kutunun sağında elle silmeye gerek bırakmayan küçük bir × (temizle) butonu beliriyor. Ürün stokları artık her iki depoda da (21 ürünün tamamında) kategori/kritik seviyeye göre ölçeklendirilmiş, raf kapasitesini aşmayan gerçekçi miktarlarla dolu — bkz. `supabase/migrations/0016_stok_gercekci.sql`. Genel görsel tasarım, kullanıcının seçtiği "modern SaaS" yönünde yenilendi: nötr gri palet slate tonlarına, birincil butonlar/aktif menü durumu indigo vurgu rengine çevrildi; kartlara gölge, sol menüye bir marka alanı ve kullanıcı avatarı, Ana Ekran'a gradyanlı bir karşılama banner'ı eklendi (durum rozetleri ve Depo Doluluk'un semantik renkleri değişmedi).

Kalan: gerçek telefon testi ve öğretim elemanı erişimi (ekip tarafından yapılacak). Geliştirme sırası için bkz. `docs/00-kritik-kurallar-checklist.md`.

## Kurulum / Çalıştırma

```bash
npm install
cp .env.local.example .env.local   # Supabase Project URL + anon key'i doldurun
npm run dev
```

Veritabanı şeması için `supabase/migrations/` klasöründeki SQL dosyalarını sırasıyla (0001 → 0017) Supabase SQL Editor'de çalıştırın; `supabase/seed.sql` ile örnek veri eklenir, `0009_tekstil_temasi.sql` ile nihai (tekstil hammadde) katalog ve depo/raf isimleri, `0010_gorevler.sql` ile görev atama, `0011_depo_doluluk.sql` ile raf kapasite/doluluk özelliği, `0012_raf_kategori.sql` ile ürün/raf kategorisi ve otomatik raf seçimi, `0013_raf_detay.sql` ile 5 kategoriye bölünmüş reyon yapısı, `0014_raf_ikili.sql` ile her reyonun 2 fiziksel rafa (A/B Blok) bölünmesi ve depo içi transfer imkanı, `0015_kapasite_duzelt.sql` ile Kumaş reyonu kapasitesinin gerçek demo stoğuna göre düzeltilmesi, `0016_stok_gercekci.sql` ile tüm ürünlerin her iki depoda da gerçekçi miktarlarla doldurulması, `0017_kayit_rol_kisiti.sql` ile yeni kayıtların yalnızca Depo Personeli rolüyle açılabilmesi uygulanır.

> `.env.local` dosyasına **asla** Supabase service role key veya başka bir tam yetkili gizli anahtar konulmaz.

## Dokümantasyon

Sistem analizi ve tasarım çıktıları `docs/` klasöründedir (gereksinim analizi, iş akışı, süreç akışı, DFD, veri modeli, UX/UI, AI Development Log). Proje sunumu: `docs/sunum/CENG409_Sunum_StockX.pptx`.

## Ekip

**StockX**

- Büşra Tok
- Ekin Bıra Kişioğlu
- Salih Altıntaş
- Ahmet Furkan Tegiz
