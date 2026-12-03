import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// React'in cache() mekanizmasıyla istek başına tek seferlik hesaplanır —
// hem layout/AppShell hem de sayfanın kendisi çağırsa da (hatta
// kendiDepolarimGetir() üzerinden tekrar çağrılsa da) Supabase'e yalnızca
// bir kez gidilir. Bu, her sayfada ayrı bir rol sorgusu yapmadan sabit
// menüde role göre filtreleme yapabilmemizi sağlar.
export const mevcutKullaniciGetir = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { id: null as string | null, rol: "", adSoyad: "" };

  const { data: profil } = await supabase
    .from("users")
    .select("role, full_name")
    .eq("id", auth.user.id)
    .maybeSingle();

  return {
    id: auth.user.id,
    rol: profil?.role ?? "",
    adSoyad: profil?.full_name ?? "",
  };
});
