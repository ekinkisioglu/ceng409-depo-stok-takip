-- Tema değişikliği: Tekstil Hammadde Deposu
-- İki depo, aynı ürün kataloğunu tutan iki farklı fiziksel lokasyon olarak
-- yeniden kurgulandı (bu yüzden aralarında transfer mantıklı).

-- Eski örnek/test verisini temizle (çocuk tablolar önce)
delete from public.correction_requests;
delete from public.stock_movements;
delete from public.stock_levels;
delete from public.products;

-- Depo adlarını güncelle (kodlar aynı kalıyor — personel atamaları bozulmaz)
update public.warehouses set name = 'Denizli Merkez Hammadde Deposu' where code = 'DEPO-A';
update public.warehouses set name = 'İstanbul Şube Hammadde Deposu' where code = 'DEPO-B';

-- Raf isimlerini gerçekçi hale getir
update public.locations set name = 'Elyaf ve İplik Reyonu' where code = 'RAF-3';
update public.locations set name = 'Kumaş ve Kimyasal Reyonu' where code = 'RAF-4';
update public.locations set name = 'Genel Hammadde Reyonu' where code = 'RAF-1';

-- DEPO-B'ye ikinci bir raf ekle (simetri için)
insert into public.locations (warehouse_id, code, name)
select id, 'RAF-2', 'Kimyasal ve Aksesuar Reyonu' from public.warehouses where code = 'DEPO-B'
on conflict (warehouse_id, code) do nothing;

-- Yeni ürün kataloğu (21 ürün, 5 kategori)
insert into public.products (code, name, unit, critical_level) values
  ('HM-001', 'Pamuk Elyafı', 'kg', 200),
  ('HM-002', 'Polyester Elyaf', 'kg', 200),
  ('HM-003', 'Viskon Elyaf', 'kg', 150),
  ('HM-004', 'Akrilik Elyaf', 'kg', 150),
  ('HM-005', 'Yün Elyafı', 'kg', 100),
  ('HM-006', 'Pamuklu İplik Ne20', 'kg', 150),
  ('HM-007', 'Pamuklu İplik Ne30', 'kg', 150),
  ('HM-008', 'Polyester İplik Ne40', 'kg', 150),
  ('HM-009', 'Open-End İplik', 'kg', 100),
  ('HM-010', 'Likralı (Elastan) İplik', 'kg', 80),
  ('HM-011', 'Ham Örme Kumaş (Penye)', 'kg', 300),
  ('HM-012', 'Ham Dokuma Kumaş (Bez)', 'kg', 300),
  ('HM-013', 'Denim Ham Kumaş', 'kg', 250),
  ('HM-014', 'Reaktif Boya', 'kg', 50),
  ('HM-015', 'Dispers Boya', 'kg', 50),
  ('HM-016', 'Yumuşatıcı (Apre) Kimyasalı', 'kg', 40),
  ('HM-017', 'Haşıl Sökücü Kimyasal', 'kg', 40),
  ('HM-018', 'Dikiş İpliği Makarası', 'koli', 20),
  ('HM-019', 'Düğme Seti', 'koli', 20),
  ('HM-020', 'Fermuar', 'koli', 20),
  ('HM-021', 'Marka/Kompozisyon Etiketi', 'koli', 20);

-- Örnek başlangıç stoğu (her iki depoda da, bazıları bilinçli olarak
-- kritik seviyenin altında — Yönetim Paneli uyarısını göstermek için)
insert into public.stock_levels (product_id, location_id, quantity)
select p.id, l.id, v.qty
from (values
  ('HM-001','RAF-3','DEPO-A', 450),
  ('HM-006','RAF-3','DEPO-A', 320),
  ('HM-011','RAF-4','DEPO-A', 600),
  ('HM-014','RAF-4','DEPO-A', 30),
  ('HM-018','RAF-4','DEPO-A', 15),
  ('HM-002','RAF-1','DEPO-B', 280),
  ('HM-007','RAF-1','DEPO-B', 90),
  ('HM-012','RAF-1','DEPO-B', 500),
  ('HM-019','RAF-2','DEPO-B', 25)
) as v(pcode, lcode, wcode, qty)
join public.products p on p.code = v.pcode
join public.locations l on l.code = v.lcode
join public.warehouses w on w.id = l.warehouse_id and w.code = v.wcode
on conflict (product_id, location_id) do update set quantity = excluded.quantity;
