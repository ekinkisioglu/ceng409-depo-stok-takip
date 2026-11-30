-- Depo Doluluk: her rafın bir kapasitesi olur, o raftaki toplam stoğun
-- kapasiteye oranı (% doluluk) gösterilir. Basitleştirme: farklı ölçü
-- birimleri (kg/koli) aynı rafta karışık olsa da ham miktar toplanır —
-- bu, kesin bir hacim/ağırlık hesaplaması değil, gösterge amaçlı bir
-- yaklaşıklamadır.

alter table public.locations add column if not exists capacity numeric not null default 1000;

update public.locations set capacity = 2000 where code = 'RAF-3';
update public.locations set capacity = 1500 where code = 'RAF-4';
update public.locations set capacity = 2000 where code = 'RAF-1';
update public.locations set capacity = 500 where code = 'RAF-2';
