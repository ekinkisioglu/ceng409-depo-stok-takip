-- Ürün stoklarını gerçekçi hale getirme: önceki demo verisinde 21 üründen
-- yalnızca 9'unun herhangi bir depoda stoğu vardı (12 ürün her iki depoda
-- da sıfırdı) ve miktarlar tutarsızdı. Artık 21 ürünün tamamı her iki
-- depoda da stok taşıyor; miktarlar kategoriye/kritik seviyeye göre
-- ölçeklendirildi ve her reyonun A/B Blok kapasitesini aşmıyor. Yönetim
-- Paneli'nin "kritik stok" uyarısını anlamlı göstermek için bilinçli
-- olarak birkaç satır kritik seviyenin altında bırakıldı (HM-005/DEPO-B,
-- HM-009/DEPO-A, HM-014/DEPO-B, HM-017/DEPO-A, HM-020/DEPO-B — ayrıca
-- kritik seviyeye çok yakın birkaç satır daha).

delete from public.stock_levels;

insert into public.stock_levels (product_id, location_id, quantity)
select p.id, l.id, v.qty
from (values
  ('HM-001','RAF-1A','DEPO-A', 300),
  ('HM-001','RAF-1A','DEPO-B', 180),
  ('HM-002','RAF-1B','DEPO-A', 210),
  ('HM-002','RAF-1B','DEPO-B', 190),
  ('HM-003','RAF-1A','DEPO-A', 170),
  ('HM-003','RAF-1B','DEPO-B', 140),
  ('HM-004','RAF-1B','DEPO-A', 155),
  ('HM-004','RAF-1A','DEPO-B', 150),
  ('HM-005','RAF-1B','DEPO-A', 120),
  ('HM-005','RAF-1B','DEPO-B', 55),
  ('HM-006','RAF-2A','DEPO-A', 260),
  ('HM-006','RAF-2A','DEPO-B', 170),
  ('HM-007','RAF-2B','DEPO-A', 190),
  ('HM-007','RAF-2B','DEPO-B', 160),
  ('HM-008','RAF-2A','DEPO-A', 175),
  ('HM-008','RAF-2A','DEPO-B', 145),
  ('HM-009','RAF-2B','DEPO-A', 65),
  ('HM-009','RAF-2B','DEPO-B', 115),
  ('HM-010','RAF-2B','DEPO-A', 100),
  ('HM-010','RAF-2A','DEPO-B', 85),
  ('HM-011','RAF-3A','DEPO-A', 460),
  ('HM-011','RAF-3A','DEPO-B', 360),
  ('HM-012','RAF-3B','DEPO-A', 380),
  ('HM-012','RAF-3B','DEPO-B', 430),
  ('HM-013','RAF-3B','DEPO-A', 260),
  ('HM-013','RAF-3A','DEPO-B', 260),
  ('HM-014','RAF-4A','DEPO-A', 80),
  ('HM-014','RAF-4A','DEPO-B', 35),
  ('HM-015','RAF-4A','DEPO-A', 70),
  ('HM-015','RAF-4A','DEPO-B', 55),
  ('HM-016','RAF-4B','DEPO-A', 60),
  ('HM-016','RAF-4B','DEPO-B', 45),
  ('HM-017','RAF-4B','DEPO-A', 25),
  ('HM-017','RAF-4B','DEPO-B', 50),
  ('HM-018','RAF-5A','DEPO-A', 45),
  ('HM-018','RAF-5A','DEPO-B', 30),
  ('HM-019','RAF-5A','DEPO-A', 35),
  ('HM-019','RAF-5A','DEPO-B', 40),
  ('HM-020','RAF-5B','DEPO-A', 50),
  ('HM-020','RAF-5B','DEPO-B', 12),
  ('HM-021','RAF-5B','DEPO-A', 60),
  ('HM-021','RAF-5B','DEPO-B', 38)
) as v(pcode, lcode, wcode, qty)
join public.products p on p.code = v.pcode
join public.warehouses w on w.code = v.wcode
join public.locations l on l.code = v.lcode and l.warehouse_id = w.id
on conflict (product_id, location_id) do update set quantity = excluded.quantity;
