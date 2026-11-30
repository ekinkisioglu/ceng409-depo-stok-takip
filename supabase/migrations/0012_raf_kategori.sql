-- Raf (konum) kategorisi: her ürünün ve her rafın bir kategorisi olur,
-- böylece bir ürün hangi depoya gitse "uygun raf" sistemce otomatik
-- belirlenebilir (depo alanı için zaten yapılan otomatik doldurma
-- mantığının raf alanına da genişletilmesi).
--
-- Mevcut durumda iki depodaki reyonlar birbirine simetrik değildi
-- (DEPO-A'da "aksesuar" reyonu yok, DEPO-B'de ayrı bir "kumaş/kimyasal"
-- reyonu yok). Bu migration her iki depoda da aynı 3 kategoriyi
-- (elyaf_iplik, kumas_kimyasal, aksesuar) karşılayan birer reyon olacak
-- şekilde raf yapısını simetrik hale getirir.

alter table public.products add column if not exists category text;

update public.products set category = 'elyaf_iplik' where code between 'HM-001' and 'HM-010';
update public.products set category = 'kumas_kimyasal' where code between 'HM-011' and 'HM-017';
update public.products set category = 'aksesuar' where code between 'HM-018' and 'HM-021';

alter table public.products
  add constraint products_category_check check (category in ('elyaf_iplik', 'kumas_kimyasal', 'aksesuar')),
  alter column category set not null;

alter table public.locations add column if not exists category text;

-- DEPO-A: RAF-3 -> RAF-1 (elyaf_iplik), RAF-4 -> RAF-2 (kumas_kimyasal),
-- eksik olan aksesuar reyonu RAF-3 olarak eklenir.
update public.locations set code = 'RAF-1', category = 'elyaf_iplik'
  where code = 'RAF-3' and warehouse_id = (select id from public.warehouses where code = 'DEPO-A');
update public.locations set code = 'RAF-2', category = 'kumas_kimyasal'
  where code = 'RAF-4' and warehouse_id = (select id from public.warehouses where code = 'DEPO-A');
insert into public.locations (warehouse_id, code, name, category, capacity)
  select id, 'RAF-3', 'Aksesuar ve Sarf Malzeme Reyonu', 'aksesuar', 500
  from public.warehouses where code = 'DEPO-A'
  on conflict (warehouse_id, code) do nothing;

-- DEPO-B: RAF-1 zaten elyaf/iplik için uygun, ismi/kategorisi düzeltilir;
-- RAF-2 (eski "Kimyasal ve Aksesuar") aksesuara ayrılıp RAF-3'e taşınır,
-- eksik olan kumaş/kimyasal reyonu RAF-2 olarak eklenir.
update public.locations set name = 'Elyaf ve İplik Reyonu', category = 'elyaf_iplik'
  where code = 'RAF-1' and warehouse_id = (select id from public.warehouses where code = 'DEPO-B');
update public.locations set code = 'RAF-3', name = 'Aksesuar ve Sarf Malzeme Reyonu', category = 'aksesuar'
  where code = 'RAF-2' and warehouse_id = (select id from public.warehouses where code = 'DEPO-B');
insert into public.locations (warehouse_id, code, name, category, capacity)
  select id, 'RAF-2', 'Kumaş ve Kimyasal Reyonu', 'kumas_kimyasal', 1500
  from public.warehouses where code = 'DEPO-B'
  on conflict (warehouse_id, code) do nothing;

alter table public.locations
  add constraint locations_category_check check (category in ('elyaf_iplik', 'kumas_kimyasal', 'aksesuar')),
  alter column category set not null;

-- Mevcut stok seviyelerinden kategori uyuşmayanları doğru reyona taşı.
-- HM-018 (aksesuar) DEPO-A'da yanlışlıkla kumaş/kimyasal reyonundaydı.
update public.stock_levels sl
set location_id = (
  select l.id from public.locations l
  join public.warehouses w on w.id = l.warehouse_id
  where w.code = 'DEPO-A' and l.category = 'aksesuar'
)
where sl.product_id = (select id from public.products where code = 'HM-018')
  and sl.location_id = (
    select l.id from public.locations l
    join public.warehouses w on w.id = l.warehouse_id
    where w.code = 'DEPO-A' and l.category = 'kumas_kimyasal'
  );

-- HM-012 (kumas_kimyasal) DEPO-B'de yanlışlıkla elyaf/iplik reyonundaydı.
update public.stock_levels sl
set location_id = (
  select l.id from public.locations l
  join public.warehouses w on w.id = l.warehouse_id
  where w.code = 'DEPO-B' and l.category = 'kumas_kimyasal'
)
where sl.product_id = (select id from public.products where code = 'HM-012')
  and sl.location_id = (
    select l.id from public.locations l
    join public.warehouses w on w.id = l.warehouse_id
    where w.code = 'DEPO-B' and l.category = 'elyaf_iplik'
  );

-- ekle_urun artık kategori de alıyor (yeni eklenen ürünün hangi reyona
-- gideceği belirlenebilsin — products.category NOT NULL olduğu için
-- gerekli).
drop function if exists public.ekle_urun(text, text, text, numeric);

create or replace function public.ekle_urun(
  p_code text,
  p_name text,
  p_unit text,
  p_critical_level numeric default 0,
  p_category text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Bu işlem için giriş yapmış olmanız gerekir';
  end if;

  select role into v_role from public.users where id = v_user_id;
  if v_role <> 'depo_sorumlusu' then
    raise exception 'Bu işlem yalnızca Depo Sorumlusu tarafından yapılabilir';
  end if;

  if p_code is null or trim(p_code) = '' then
    raise exception 'Ürün kodu boş olamaz';
  end if;

  if p_unit not in ('adet', 'koli', 'kg') then
    raise exception 'Geçersiz ölçü birimi: %', p_unit;
  end if;

  if p_critical_level is null or p_critical_level < 0 then
    raise exception 'Kritik seviye negatif olamaz';
  end if;

  if p_category not in ('elyaf_iplik', 'kumas_kimyasal', 'aksesuar') then
    raise exception 'Geçersiz kategori: %', p_category;
  end if;

  if exists (select 1 from public.products where code = p_code) then
    raise exception 'Bu ürün kodu zaten kullanılıyor: %', p_code;
  end if;

  insert into public.products (code, name, unit, critical_level, category)
  values (trim(p_code), trim(p_name), p_unit, p_critical_level, p_category)
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.ekle_urun(text, text, text, numeric, text) to authenticated;
