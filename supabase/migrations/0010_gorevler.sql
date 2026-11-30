-- Görev Atama: Depo Sorumlusu'nun Depo Personeli'ne iş ataması, personelin
-- tamamladığını bildirmesi. Gerçek depo işleyişinde sorumlunun "git şunu
-- yap" demesini uygulama içinde izlenebilir hale getirir.

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  product_id uuid references public.products(id),
  warehouse_id uuid references public.warehouses(id),
  assigned_to uuid not null references public.users(id),
  created_by uuid not null references public.users(id),
  status text not null default 'bekliyor' check (status in ('bekliyor','tamamlandi','iptal')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.tasks enable row level security;

create policy "ilgili kullanicilar gorevleri gorebilir" on public.tasks
  for select using (
    assigned_to = auth.uid()
    or created_by = auth.uid()
    or public.is_depo_sorumlusu()
  );

grant select on public.tasks to authenticated;

create or replace function public.olustur_gorev(
  p_title text,
  p_description text,
  p_assigned_to_email text,
  p_product_code text default null,
  p_warehouse_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_assigned_to uuid;
  v_product_id uuid;
  v_warehouse_id uuid;
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Bu işlem için giriş yapmış olmanız gerekir';
  end if;

  select role into v_role from public.users where id = v_user_id;
  if v_role <> 'depo_sorumlusu' then
    raise exception 'Bu işlem yalnızca Depo Sorumlusu tarafından yapılabilir';
  end if;

  if p_title is null or trim(p_title) = '' then
    raise exception 'Görev başlığı boş olamaz';
  end if;

  select id into v_assigned_to from public.users where email = p_assigned_to_email;
  if v_assigned_to is null then
    raise exception 'Kullanıcı bulunamadı: %', p_assigned_to_email;
  end if;

  if p_product_code is not null then
    select id into v_product_id from public.products where code = p_product_code;
  end if;

  if p_warehouse_code is not null then
    select id into v_warehouse_id from public.warehouses where code = p_warehouse_code;
  end if;

  insert into public.tasks (title, description, product_id, warehouse_id, assigned_to, created_by)
  values (trim(p_title), p_description, v_product_id, v_warehouse_id, v_assigned_to, v_user_id)
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.gorev_durumu_guncelle(
  p_task_id uuid,
  p_durum text -- 'tamamlandi' | 'iptal'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_task record;
begin
  if v_user_id is null then
    raise exception 'Bu işlem için giriş yapmış olmanız gerekir';
  end if;

  if p_durum not in ('tamamlandi', 'iptal') then
    raise exception 'Geçersiz durum: %', p_durum;
  end if;

  select * into v_task from public.tasks where id = p_task_id and status = 'bekliyor' for update;
  if v_task is null then
    raise exception 'Görev bulunamadı veya zaten sonuçlandırılmış';
  end if;

  if v_task.assigned_to <> v_user_id and not public.is_depo_sorumlusu() then
    raise exception 'Bu görev üzerinde yetkiniz yok';
  end if;

  update public.tasks
  set status = p_durum, completed_at = now()
  where id = p_task_id;
end;
$$;

grant execute on function public.olustur_gorev(text, text, text, text, text) to authenticated;
grant execute on function public.gorev_durumu_guncelle(uuid, text) to authenticated;
