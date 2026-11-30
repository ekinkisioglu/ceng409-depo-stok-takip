import { createClient } from "@/lib/supabase/server";

export type Konum = {
  code: string;
  name: string;
  depo_kodu: string;
  category: string;
};
export type Urun = { code: string; name: string; category: string };

export async function referansVerileriGetir() {
  const supabase = await createClient();

  const [{ data: urunler }, { data: depolar }, { data: konumlarHam }] =
    await Promise.all([
      supabase.from("products").select("code, name, category").order("code"),
      supabase.from("warehouses").select("code, name").order("code"),
      supabase
        .from("locations")
        .select("code, name, category, warehouses(code)")
        .order("code"),
    ]);

  const konumlar: Konum[] = (konumlarHam ?? []).map((k) => ({
    code: k.code,
    name: k.name,
    category: k.category,
    depo_kodu:
      (k.warehouses as unknown as { code: string } | null)?.code ?? "",
  }));

  return {
    urunler: urunler ?? [],
    depolar: depolar ?? [],
    konumlar,
  };
}

// Depo Personeli, yalnızca atandığı depo(lar)da işlem yapabildiği için
// formlarda depo seçimini bu listeyle kısıtlarız — zaten tek depoya
// atanmışsa seçim yapmasına gerek kalmaz. Depo Sorumlusu'nda boş döner
// (kısıtlama uygulanmaz, tüm depolar seçilebilir).
export async function kendiDepolarimGetir() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { rol: "", depoKodlari: [] as string[] };

  const { data: profil } = await supabase
    .from("users")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();

  const rol = profil?.role ?? "";
  if (rol !== "depo_personeli") {
    return { rol, depoKodlari: [] as string[] };
  }

  const { data: atamalar } = await supabase
    .from("warehouse_assignments")
    .select("warehouses(code)")
    .eq("user_id", auth.user.id);

  const depoKodlari = (atamalar ?? [])
    .map((a) => (a.warehouses as unknown as { code: string } | null)?.code ?? null)
    .filter((c): c is string => c !== null);

  return { rol, depoKodlari };
}

// Yalnızca Depo Sorumlusu çağırdığında anlamlı veri döner (RLS: herkes
// sadece kendi satırını görebilir, sorumlu tümünü görebilir).
export async function personelListesiGetir() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select("email, full_name")
    .eq("role", "depo_personeli")
    .order("full_name");

  return data ?? [];
}
