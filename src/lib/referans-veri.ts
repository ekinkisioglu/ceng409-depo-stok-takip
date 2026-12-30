import { createClient } from "@/lib/supabase/server";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";

export type Konum = {
  code: string;
  name: string;
  depo_kodu: string;
  category: string;
  kapasite: number;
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
        .select("code, name, category, capacity, warehouses(code)")
        .order("code"),
      supabase
        .from("stock_levels")
        .select("quantity, products(code), locations(code, warehouses(code))"),
    ]);

  const konumlar: Konum[] = (konumlarHam ?? []).map((k) => ({
    code: k.code,
    name: k.name,
    category: k.category,
    kapasite: Number(k.capacity),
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
  // mevcutKullaniciGetir() cache() ile sarılı olduğundan, bu istek
  // içinde başka bir yerde zaten çağrıldıysa (örn. sabit menü için)
  // tekrar Supabase'e gidilmez.
  const { id, rol, adSoyad } = await mevcutKullaniciGetir();
  if (!id) return { rol: "", adSoyad: "", depoKodlari: [] as string[] };
  if (rol !== "depo_personeli") {
    return { rol, adSoyad, depoKodlari: [] as string[] };
  }

  const supabase = await createClient();
  const { data: atamalar } = await supabase
    .from("warehouse_assignments")
    .select("warehouses(code)")
    .eq("user_id", id);

  const depoKodlari = (atamalar ?? [])
    .map((a) => (a.warehouses as unknown as { code: string } | null)?.code ?? null)
    .filter((c): c is string => c !== null);

  return { rol, adSoyad, depoKodlari };
}

// Yalnızca Depo Sorumlusu çağırdığında anlamlı veri döner (RLS: herkes
// sadece kendi satırını görebilir, sorumlu tümünü görebilir).
export async function personelListesiGetir() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select("email, full_name, warehouse_assignments(warehouses(code, name))")
    .eq("role", "depo_personeli")
    .order("full_name");

  return (data ?? []).map((k) => {
    const atamalar = (k.warehouse_assignments ?? []) as unknown as {
      warehouses: { code: string; name: string } | null;
    }[];
    return {
      email: k.email as string,
      full_name: k.full_name as string,
      depolar: atamalar.flatMap((a) =>
        a.warehouses ? [`${a.warehouses.code}, ${a.warehouses.name}`] : [],
      ),
    };
  });
}
