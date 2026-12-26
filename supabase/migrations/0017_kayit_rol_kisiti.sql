-- Kayıt olan kullanıcı kendi rolünü seçemesin.
-- 0003_islem.sql'deki politika yalnızca "auth.uid() = id" koşuluna bakıyordu;
-- istemci isteği değiştirilerek role = 'depo_sorumlusu' gönderilebilirdi.
-- Artık kullanıcı kendi profilini yalnızca 'depo_personeli' rolüyle oluşturabilir.
-- Mevcut hesaplar etkilenmez. Depo Sorumlusu rolü yalnızca veritabanı
-- yöneticisi tarafından (Supabase SQL Editor) atanır.
--
-- Çalıştırma: Supabase Dashboard > SQL Editor > New query > yapıştır > Run.

begin;

drop policy if exists "kullanici kendi profilini olusturabilir" on public.users;

create policy "kullanici kendi profilini olusturabilir" on public.users
  for insert to authenticated
  with check (auth.uid() = id and role = 'depo_personeli');

commit;
