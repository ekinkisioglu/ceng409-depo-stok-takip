import { createClient } from "@/lib/supabase/server";

export type Konum = {
  code: string;
  name: string;
  depo_kodu: string;
  category: string;
};
export type Urun = { code: string; name: string; category: string; unit: string };
export type StokSatiri = { urun_kodu: string; depo_kodu: string; miktar: number };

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
        .select("quantity, products(code), locations(warehouses(code))"),
    ]);

  const konumlar: Konum[] = (konumlarHam ?? []).map((k) => ({
    code: k.code,
    name: k.name,
    category: k.category,
    depo_kodu:
      (k.warehouses as unknown as { code: string } | null)?.code ?? "",
  }));

  // Aynı ürün+depo için (teorik olarak) birden çok raf satırı olabileceğinden
  // (kategori eşleşmesiyle normalde tek raf olsa da) miktarlar toplanır.
  const stokToplami = new Map<string, number>();
  for (const s of stoklarHam ?? []) {
    const urunKodu = (s.products as unknown as { code: string } | null)?.code;
    const depoKodu = (
      s.locations as unknown as { warehouses: { code: string } | null } | null
    )?.warehouses?.code;
    if (!urunKodu || !depoKodu) continue;
    const anahtar = `${urunKodu}|${depoKodu}`;
    stokToplami.set(anahtar, (stokToplami.get(anahtar) ?? 0) + Number(s.quantity));
  }
  const stoklar: StokSatiri[] = Array.from(stokToplami.entries()).map(
    ([anahtar, miktar]) => {
      const [urun_kodu, depo_kodu] = anahtar.split("|");
      return { urun_kodu, depo_kodu, miktar };
    },
  );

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
