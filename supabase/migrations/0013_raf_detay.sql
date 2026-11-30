-- Daha gerçekçi raf yapısı: önceki 3 geniş kategori (elyaf_iplik,
-- kumas_kimyasal, aksesuar) 5 ince kategoriye bölünüyor (elyaf, iplik,
-- kumas, kimyasal, aksesuar). Gerçek bir tekstil hammadde deposunda elyaf
-- ile iplik, kumaş ile boya/kimyasal aynı reyonda tutulmaz. Her depoda
-- artık 5 reyon olacak (toplam 10, önceki 6'dan artış); otomatik raf
-- doldurma mantığı kategori eşleşmesine dayandığı için ön yüz kodunda
-- değişikliğe gerek yok.

alter table public.products drop constraint if exists products_category_check;
alter table public.locations drop constraint if exists locations_category_check;

update public.products set category = 'elyaf' where code between 'HM-001' and 'HM-005';
update public.products set category = 'iplik' where code between 'HM-006' and 'HM-010';
update public.products set category = 'kumas' where code between 'HM-011' and 'HM-013';
update public.products set category = 'kimyasal' where code between 'HM-014' and 'HM-017';
-- HM-018..021 (aksesuar) zaten doğru, değişmiyor.

alter table public.products
  add constraint products_category_check check (category in ('elyaf', 'iplik', 'kumas', 'kimyasal', 'aksesuar'));

-- Mevcut 3 reyonu 5'e böl: önce kod çakışmalarını önlemek için eski
-- RAF-3 (aksesuar) RAF-5'e, eski RAF-2 (kumas_kimyasal) RAF-4'e taşınır,
-- sonra RAF-1 (elyaf_iplik) "elyaf" olarak kalır, boşalan RAF-2 ve RAF-3
-- kodlarına yeni "iplik" ve "kumas" reyonları eklenir. Toplam kapasite
-- korunur (1000+1000+750+750+500 = 4000, önceki 2000+1500+500 = 4000).
update public.locations set code = 'RAF-5' where code = 'RAF-3' and category = 'aksesuar';
update public.locations set code = 'RAF-4', category = 'kimyasal', name = 'Boya ve Kimyasal Reyonu', capacity = 750
  where code = 'RAF-2' and category = 'kumas_kimyasal';
update public.locations set category = 'elyaf', name = 'Elyaf Reyonu', capacity = 1000
  where code = 'RAF-1' and category = 'elyaf_iplik';

insert into public.locations (warehouse_id, code, name, category, capacity)
  select id, 'RAF-2', 'İplik Reyonu', 'iplik', 1000 from public.warehouses
  on conflict (warehouse_id, code) do nothing;
insert into public.locations (warehouse_id, code, name, category, capacity)
  select id, 'RAF-3', 'Kumaş Reyonu', 'kumas', 750 from public.warehouses
  on conflict (warehouse_id, code) do nothing;

alter table public.locations
  add constraint locations_category_check check (category in ('elyaf', 'iplik', 'kumas', 'kimyasal', 'aksesuar'));

-- Mevcut stoktan "iplik" ve "kumas" ürünlerini kendi depolarındaki yeni
-- reyona taşı (ikisi de daha önce birleşik reyondaydı).
update public.stock_levels sl
set location_id = (
  select l2.id from public.locations l2
  join public.locations l1 on l1.warehouse_id = l2.warehouse_id
  where l1.id = sl.location_id and l2.category = 'iplik'
)
where sl.product_id in (select id from public.products where code in ('HM-006', 'HM-007', 'HM-008', 'HM-009', 'HM-010'))
  and exists (
    select 1 from public.locations l where l.id = sl.location_id and l.category <> 'iplik'
  );

update public.stock_levels sl
set location_id = (
  select l2.id from public.locations l2
  join public.locations l1 on l1.warehouse_id = l2.warehouse_id
  where l1.id = sl.location_id and l2.category = 'kumas'
)
where sl.product_id in (select id from public.products where code in ('HM-011', 'HM-012', 'HM-013'))
  and exists (
    select 1 from public.locations l where l.id = sl.location_id and l.category <> 'kumas'
  );

-- ekle_urun artık 5 ince kategoriyi kabul ediyor.
drop function if exists public.ekle_urun(text, text, text, numeric, text);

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

  if p_category not in ('elyaf', 'iplik', 'kumas', 'kimyasal', 'aksesuar') then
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
