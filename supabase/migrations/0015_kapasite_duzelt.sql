-- Depo Doluluk ekranının görsel yenilenmesi sırasında fark edildi: "Kumaş"
-- reyonunun rafları (0014_raf_ikili.sql ile 750 -> 375/raf olarak
-- bölünmüştü) gerçek demo stoğundan (DEPO-A: 610 kg, DEPO-B: 500 kg,
-- ikisi de A Blok'ta) daha düşük kalmış, %100'ü aşan (fiziksel olarak
-- anlamsız) bir doluluk oranına yol açıyordu. Kapasite, mevcut en yüksek
-- kullanıma rahat bir payla sığacak şekilde yükseltiliyor.

update public.locations set capacity = 650 where category = 'kumas';
