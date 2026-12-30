-- Raf kapasitesi sınırı: bir rafa kapasitesinden fazla ürün konulamaz.
-- Kural, hareket kaydına bağlı bir tetikleyicidir; hata verdiğinde aynı
-- işlemdeki stok güncellemesi de geri alınır (ya hep ya hiç).
--   * Stok girişi               -> engellenir
--   * Transfer başlatma/teslim  -> engellenir (hedef raf)
--   * Transfer iptali, sayım    -> engellenmez (ürün zaten depodadır)

create or replace function public.raf_kapasite_kontrol()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kod text;
  v_kapasite numeric;
  v_toplam numeric;
  v_dolu numeric;
begin
  -- Aynı rafa eşzamanlı girişler sıraya girsin diye raf satırı kilitlenir.
  select code, capacity into v_kod, v_kapasite
  from public.locations
  where id = new.target_location_id
  for no key update;

  select coalesce(sum(quantity), 0) into v_toplam
  from public.stock_levels
  where location_id = new.target_location_id;

  -- Bekleyen transferde miktar hedef rafa henüz eklenmemiştir; giriş ve
  -- teslim almada ise stok bu noktada güncellenmiş durumdadır.
  if new.status = 'beklemede' then
    v_dolu := v_toplam;
  else
    v_dolu := v_toplam - new.quantity;
  end if;

  if v_dolu + new.quantity > v_kapasite then
    raise exception 'Raf kapasitesi yetersiz: % kapasitesi %, dolu %, boş yer %, girilen %',
      v_kod, trim_scale(v_kapasite), trim_scale(v_dolu),
      trim_scale(greatest(v_kapasite - v_dolu, 0)), trim_scale(new.quantity);
  end if;

  return new;
end;
$$;

revoke execute on function public.raf_kapasite_kontrol() from public, anon, authenticated;

drop trigger if exists raf_kapasite_ekleme on public.stock_movements;
create trigger raf_kapasite_ekleme
  before insert on public.stock_movements
  for each row
  when (new.movement_type in ('GIRIS', 'TRANSFER') and new.target_location_id is not null)
  execute function public.raf_kapasite_kontrol();

drop trigger if exists raf_kapasite_teslim on public.stock_movements;
create trigger raf_kapasite_teslim
  before update on public.stock_movements
  for each row
  when (new.movement_type = 'TRANSFER' and old.status = 'beklemede' and new.status = 'tamamlandi')
  execute function public.raf_kapasite_kontrol();
