-- Görev atarken personelin yanında deposu da görünsün diye Depo Sorumlusu
-- tüm depo atamalarını okuyabilir. Personel yalnızca kendi atamasını görmeye
-- devam eder (0004_rol.sql); yazma yetkisi verilmez.
drop policy if exists "sorumlu tum atamalari okuyabilir" on public.warehouse_assignments;
create policy "sorumlu tum atamalari okuyabilir" on public.warehouse_assignments
  for select using (public.is_depo_sorumlusu());
