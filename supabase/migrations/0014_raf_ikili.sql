-- Her reyonu (kategori bölgesini) 2 fiziksel rafa (A/B Blok) bölerek daha
-- gerçekçi hale getir. Bu aynı zamanda aynı depo içinde aynı kategorideki
-- ürünü bir raftan diğerine transfer etmeyi (depo içi transfer) mümkün
-- kılar — önceki modelde her kategori için tek raf olduğundan kaynak ve
-- hedef konum her zaman aynıya çözülüyor, backend bunu reddediyordu.
--
-- Mevcut stok, her kategorinin "A Blok" rafında kalır (aynı satır, sadece
-- kod/isim/kapasite güncellenir); "B Blok" boş olarak eklenir. Toplam
-- kapasite korunur, ikiye bölünür.

update public.locations set code = 'RAF-1A', name = 'Elyaf Reyonu — A Blok', capacity = 500 where code = 'RAF-1';
insert into public.locations (warehouse_id, code, name, category, capacity)
  select warehouse_id, 'RAF-1B', 'Elyaf Reyonu — B Blok', 'elyaf', 500 from public.locations where code = 'RAF-1A'
  on conflict (warehouse_id, code) do nothing;

update public.locations set code = 'RAF-2A', name = 'İplik Reyonu — A Blok', capacity = 500 where code = 'RAF-2';
insert into public.locations (warehouse_id, code, name, category, capacity)
  select warehouse_id, 'RAF-2B', 'İplik Reyonu — B Blok', 'iplik', 500 from public.locations where code = 'RAF-2A'
  on conflict (warehouse_id, code) do nothing;

update public.locations set code = 'RAF-3A', name = 'Kumaş Reyonu — A Blok', capacity = 375 where code = 'RAF-3';
insert into public.locations (warehouse_id, code, name, category, capacity)
  select warehouse_id, 'RAF-3B', 'Kumaş Reyonu — B Blok', 'kumas', 375 from public.locations where code = 'RAF-3A'
  on conflict (warehouse_id, code) do nothing;

update public.locations set code = 'RAF-4A', name = 'Boya ve Kimyasal Reyonu — A Blok', capacity = 375 where code = 'RAF-4';
insert into public.locations (warehouse_id, code, name, category, capacity)
  select warehouse_id, 'RAF-4B', 'Boya ve Kimyasal Reyonu — B Blok', 'kimyasal', 375 from public.locations where code = 'RAF-4A'
  on conflict (warehouse_id, code) do nothing;

update public.locations set code = 'RAF-5A', name = 'Aksesuar ve Sarf Malzeme Reyonu — A Blok', capacity = 250 where code = 'RAF-5';
insert into public.locations (warehouse_id, code, name, category, capacity)
  select warehouse_id, 'RAF-5B', 'Aksesuar ve Sarf Malzeme Reyonu — B Blok', 'aksesuar', 250 from public.locations where code = 'RAF-5A'
  on conflict (warehouse_id, code) do nothing;
