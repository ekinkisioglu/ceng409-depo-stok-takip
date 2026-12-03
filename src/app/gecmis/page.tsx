import { AppShell } from "@/components/app-shell";
import { DurumRozeti } from "@/components/durum-rozeti";
import { ExcelAktarButonu } from "@/components/excel-aktar-butonu";
import { createClient } from "@/lib/supabase/server";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";

type Hareket = {
  id: string;
  movement_type: string;
  quantity: number;
  status: string;
  created_at: string;
  products: { code: string; name: string } | null;
  source_location_id: { code: string; warehouses: { code: string } | null } | null;
  target_location_id: { code: string; warehouses: { code: string } | null } | null;
  users: { full_name: string } | null;
};

const TUR_ETIKETI: Record<string, string> = {
  GIRIS: "Giriş",
  CIKIS: "Çıkış",
  TRANSFER: "Transfer",
  SAYIM: "Sayım",
};

export default async function GecmisPage(props: PageProps<"/gecmis">) {
  const { urun, depo, tur } = await props.searchParams;
  const { rol, adSoyad } = await mevcutKullaniciGetir();
  const supabase = await createClient();

  let sorgu = supabase
    .from("stock_movements")
    .select(
      "id, movement_type, quantity, status, created_at, products(code, name), source_location_id(code, warehouses(code)), target_location_id(code, warehouses(code)), users(full_name)",
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (typeof urun === "string" && urun.trim()) {
    const { data: urunler } = await supabase
      .from("products")
      .select("id")
      .ilike("code", `%${urun.trim()}%`);
    sorgu = sorgu.in("product_id", (urunler ?? []).map((u) => u.id));
  }

  if (typeof tur === "string" && tur.trim()) {
    sorgu = sorgu.eq("movement_type", tur.trim());
  }

  const { data, error } = await sorgu;
  const hareketler = (data ?? []) as unknown as Hareket[];

  const depoFiltresi = typeof depo === "string" ? depo.trim().toUpperCase() : "";
  const filtrelenmis = depoFiltresi
    ? hareketler.filter(
        (h) =>
          h.source_location_id?.warehouses?.code === depoFiltresi ||
          h.target_location_id?.warehouses?.code === depoFiltresi,
      )
    : hareketler;

  return (
    <AppShell title="Stok Sorgula / Geçmiş" backHref="/ana-sayfa" rol={rol} adSoyad={adSoyad}>
      <form className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input
            type="text"
            name="urun"
            placeholder="Ürün kodu filtrele"
            defaultValue={typeof urun === "string" ? urun : ""}
            className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            name="depo"
            placeholder="Depo kodu filtrele"
            defaultValue={typeof depo === "string" ? depo : ""}
            className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <select
            name="tur"
            defaultValue={typeof tur === "string" ? tur : ""}
            className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm"
          >
            <option value="">Tüm türler</option>
            <option value="GIRIS">Giriş</option>
            <option value="CIKIS">Çıkış</option>
            <option value="TRANSFER">Transfer</option>
            <option value="SAYIM">Sayım</option>
          </select>
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Filtrele
          </button>
        </div>
      </form>

      {error ? <p className="text-sm text-red-600">Hata: {error.message}</p> : null}

      <ExcelAktarButonu
        satirlar={filtrelenmis.map((h) => ({
          tarih: new Date(h.created_at).toLocaleString("tr-TR"),
          tur: TUR_ETIKETI[h.movement_type] ?? h.movement_type,
          urun: `${h.products?.code ?? ""} ${h.products?.name ?? ""}`.trim(),
          miktar: h.quantity,
          kaynak: h.source_location_id
            ? `${h.source_location_id.warehouses?.code ?? ""}/${h.source_location_id.code}`
            : "",
          hedef: h.target_location_id
            ? `${h.target_location_id.warehouses?.code ?? ""}/${h.target_location_id.code}`
            : "",
          kullanici: h.users?.full_name ?? "?",
          durum: h.status,
        }))}
      />

      {filtrelenmis.length === 0 ? (
        <p className="text-sm text-zinc-500">Kayıt bulunamadı.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {filtrelenmis.map((h) => (
            <li
              key={h.id}
              className="rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm"
            >
              <div className="flex justify-between">
                <span className="font-medium">
                  {TUR_ETIKETI[h.movement_type] ?? h.movement_type} —{" "}
                  {h.quantity}
                </span>
                <span className="text-zinc-400">
                  {new Date(h.created_at).toLocaleString("tr-TR")}
                </span>
              </div>
              <div className="text-zinc-600">
                {h.products?.code} {h.products?.name}
                {h.source_location_id
                  ? ` · ${h.source_location_id.warehouses?.code}/${h.source_location_id.code}`
                  : ""}
                {h.target_location_id
                  ? ` → ${h.target_location_id.warehouses?.code}/${h.target_location_id.code}`
                  : ""}
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>{h.users?.full_name ?? "?"}</span>
                <DurumRozeti durum={h.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
