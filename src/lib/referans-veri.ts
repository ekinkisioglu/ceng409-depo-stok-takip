import { createClient } from "@/lib/supabase/server";

export type Konum = {
  code: string;
  name: string;
  depo_kodu: string;
  category: string;
};
export type Urun = { code: string; name: string; category: string; unit: string };
export type StokSatiri = {
  urun_kodu: string;
  depo_kodu: string;
  raf_kodu: string;
  miktar: number;
};

export async function referansVerileriGetir() {
  const supabase = await createClient();

  const [{ data: urunler }, { data: depolar }, { data: konumlarHam }, { data: stoklarHam }] =
    await Promise.all([
      supabase.from("products").select("code, name, category, unit").order("code"),
      supabase.from("warehouses").select("code, name").order("code"),
      supabase
        .from("locations")
        .select("code, name, category, warehouses(code)")
        .order("code"),
      supabase
        .from("stock_levels")
        .select("quantity, products(code), locations(code, warehouses(code))"),
    ]);

  const konumlar: Konum[] = (konumlarHam ?? []).map((k) => ({
    code: k.code,
    name: k.name,
    category: k.category,
    depo_kodu:
      (k.warehouses as unknown as { code: string } | null)?.code ?? "",
  }));

  // Her reyon artık 2 raf içerdiğinden (A/B Blok), stok raf bazında ayrı
  // ayrı döner — depo bazlı toplamlar tüketen tarafta hesaplanır.
  const stoklar: StokSatiri[] = (stoklarHam ?? [])
    .map((s) => {
      const urun_kodu = (s.products as unknown as { code: string } | null)?.code ?? "";
      const konum = s.locations as unknown as {
        code: string;
        warehouses: { code: string } | null;
      } | null;
      return {
        urun_kodu,
        depo_kodu: konum?.warehouses?.code ?? "",
        raf_kodu: konum?.code ?? "",
        miktar: Number(s.quantity),
      };
    })
    .filter((s) => s.urun_kodu && s.depo_kodu && s.raf_kodu);

  return {
    urunler: urunler ?? [],
    depolar: depolar ?? [],
    konumlar,
    stoklar,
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

  // Rol ve depo ataması birbirine bağımlı değil (ikisi de sadece
  // kullanıcı id'sine ihtiyaç duyuyor), bu yüzden paralel çekilir —
  // sorumlu için atama satırı boş döner, zararsız.
  const [{ data: profil }, { data: atamalar }] = await Promise.all([
    supabase.from("users").select("role").eq("id", auth.user.id).maybeSingle(),
    supabase
      .from("warehouse_assignments")
      .select("warehouses(code)")
      .eq("user_id", auth.user.id),
  ]);

  const rol = profil?.role ?? "";
  if (rol !== "depo_personeli") {
    return { rol, depoKodlari: [] as string[] };
  }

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
