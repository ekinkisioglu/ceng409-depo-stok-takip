import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { DurumRozeti } from "@/components/durum-rozeti";
import { createClient } from "@/lib/supabase/server";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";

const ROL_ETIKETI: Record<string, string> = {
  depo_personeli: "Depo Personeli",
  depo_sorumlusu: "Depo Sorumlusu",
};

const TUR_ETIKETI: Record<string, string> = {
  GIRIS: "Giriş",
  CIKIS: "Çıkış",
  TRANSFER: "Transfer",
  SAYIM: "Sayım",
};

type SonHareket = {
  id: string;
  movement_type: string;
  quantity: number;
  status: string;
  created_at: string;
  products: { code: string; name: string } | null;
};

type Modul = { href: string; ikon: string; baslik: string; aciklama: string };

const ORTAK_MODULLER: Modul[] = [
  { href: "/urun-ara", ikon: "🔍", baslik: "Ürün Ara", aciklama: "Ürün/barkod arama" },
  { href: "/stok-giris", ikon: "📥", baslik: "Stok Girişi", aciklama: "Depoya ürün girişi" },
  { href: "/stok-cikis", ikon: "📤", baslik: "Stok Çıkışı", aciklama: "Depodan ürün çıkışı" },
  { href: "/transfer", ikon: "🔄", baslik: "Transfer", aciklama: "Depolar arası / depo içi" },
  { href: "/sayim", ikon: "🧮", baslik: "Sayım", aciklama: "Fiziksel sayım ve düzeltme" },
  { href: "/gecmis", ikon: "📜", baslik: "Stok Sorgula", aciklama: "Hareket geçmişi ve filtre" },
  { href: "/gorevler", ikon: "✅", baslik: "Görevlerim", aciklama: "Atanan görevler" },
  { href: "/depo-doluluk", ikon: "📦", baslik: "Depo Doluluk", aciklama: "Raf doluluk oranları" },
];

const SORUMLU_MODULLERI: Modul[] = [
  { href: "/yonetim", ikon: "🛠️", baslik: "Yönetim Paneli", aciklama: "Kritik stok, onaylar" },
  { href: "/gorev-ata", ikon: "📝", baslik: "Görev Atama", aciklama: "Personele görev ver" },
  { href: "/urun-ekle", ikon: "➕", baslik: "Ürün Ekle", aciklama: "Kataloğa yeni ürün" },
];

function StatKart({
  etiket,
  deger,
  href,
  ikon,
  renk,
}: {
  etiket: string;
  deger: number;
  href: string;
  ikon: string;
  renk: string;
}) {
  return (
    <Link
      href={href}
      className={`flex flex-col gap-1 rounded-lg border-t-4 border-x border-b border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${renk}`}
    >
      <span className="text-lg">{ikon}</span>
      <span className="text-xl font-bold text-slate-900">{deger}</span>
      <span className="text-[11px] text-slate-500">{etiket}</span>
    </Link>
  );
}

function ModulKart({ href, ikon, baslik, aciklama }: Modul) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
    >
      <span className="text-lg">{ikon}</span>
      <span className="text-sm font-semibold text-slate-900">{baslik}</span>
      <span className="text-[11px] text-slate-500">{aciklama}</span>
    </Link>
  );
}

export default async function AnaSayfaPage() {
  const supabase = await createClient();
  const { id: kullaniciId, rol, adSoyad } = await mevcutKullaniciGetir();

  // Personel kendi bekleyen görevlerini, sorumlu personele verdiği tüm bekleyen görevleri görür.
  const bekleyenGorevler = supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("status", "bekliyor");

  // Dördü de birbirinden bağımsız olduğundan paralel çekilir.
  const [{ count: bekleyenGorevSayisi }, { count: urunSayisi }, { data: sonHareketlerHam }] =
    await Promise.all([
      kullaniciId
        ? rol === "depo_sorumlusu"
          ? bekleyenGorevler
          : bekleyenGorevler.eq("assigned_to", kullaniciId)
        : Promise.resolve({ count: 0 }),
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase
        .from("stock_movements")
        .select("id, movement_type, quantity, status, created_at, products(code, name)")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  const sonHareketler = (sonHareketlerHam ?? []) as unknown as SonHareket[];

  let depoEtiketi = "";
  if (rol === "depo_sorumlusu") {
    depoEtiketi = "Tüm Depolar";
  } else if (rol === "depo_personeli" && kullaniciId) {
    const { data: atamalar } = await supabase
      .from("warehouse_assignments")
      .select("warehouses(code)")
      .eq("user_id", kullaniciId);
    depoEtiketi = (atamalar ?? [])
      .map((a) => {
        const depo = a.warehouses as unknown as { code: string } | null;
        return depo?.code ?? null;
      })
      .filter(Boolean)
      .join(", ");
  }

  let kritikStokSayisi = 0;
  let bekleyenDuzeltmeSayisi = 0;
  let bekleyenTransferSayisi = 0;

  if (rol === "depo_sorumlusu") {
    const [{ data: stoklar }, duzeltmeSonuc, transferSonuc] = await Promise.all([
      supabase
        .from("stock_levels")
        .select("quantity, products(critical_level)"),
      supabase
        .from("correction_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "beklemede"),
      supabase
        .from("stock_movements")
        .select("id", { count: "exact", head: true })
        .eq("movement_type", "TRANSFER")
        .eq("status", "beklemede"),
    ]);

    kritikStokSayisi = (stoklar ?? []).filter((s) => {
      const urun = s.products as unknown as { critical_level: number } | null;
      return urun && s.quantity < urun.critical_level;
    }).length;
    bekleyenDuzeltmeSayisi = duzeltmeSonuc.count ?? 0;
    bekleyenTransferSayisi = transferSonuc.count ?? 0;
  }

  const moduller =
    rol === "depo_sorumlusu"
      ? [
          ...ORTAK_MODULLER.map((m) =>
            m.href === "/gorevler"
              ? { ...m, baslik: "Verilen Görevler", aciklama: "Personelin görev durumu" }
              : m,
          ),
          ...SORUMLU_MODULLERI,
        ]
      : ORTAK_MODULLER;

  return (
    <AppShell title="Ana Ekran" rol={rol} adSoyad={adSoyad}>
      <div className="rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-500 p-4 text-white shadow-sm">
        <h2 className="text-lg font-bold">Dashboard</h2>
        <p className="text-sm text-indigo-100">
          Hoş geldin, {adSoyad} — rol:{" "}
          <span className="font-medium text-white">{ROL_ETIKETI[rol] ?? "bilinmiyor"}</span>
          {depoEtiketi ? (
            <>
              {" "}
              — depo: <span className="font-medium text-white">{depoEtiketi}</span>
            </>
          ) : null}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <StatKart
          etiket="Kayıtlı Ürün"
          deger={urunSayisi ?? 0}
          href="/urun-ara"
          ikon="📦"
          renk="border-t-indigo-500"
        />
        <StatKart
          etiket={rol === "depo_sorumlusu" ? "Bekleyen Görev" : "Bekleyen Görevim"}
          deger={bekleyenGorevSayisi ?? 0}
          href="/gorevler"
          ikon="✅"
          renk="border-t-emerald-500"
        />
        {rol === "depo_sorumlusu" ? (
          <>
            <StatKart
              etiket="Kritik Stok"
              deger={kritikStokSayisi}
              href="/yonetim"
              ikon="⚠️"
              renk="border-t-amber-500"
            />
            <StatKart
              etiket="Bekleyen Düzeltme"
              deger={bekleyenDuzeltmeSayisi}
              href="/yonetim"
              ikon="🔧"
              renk="border-t-red-500"
            />
            <StatKart
              etiket="Bekleyen Transfer"
              deger={bekleyenTransferSayisi}
              href="/transfer"
              ikon="🔄"
              renk="border-t-blue-500"
            />
          </>
        ) : null}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-slate-700">⚡ Modüller / Hızlı Erişim</h2>
        <div className="grid grid-cols-2 gap-2">
          {moduller.map((m) => (
            <ModulKart key={m.href} {...m} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Son Hareketler</h2>
          <Link href="/gecmis" className="text-xs text-slate-500 underline">
            Tümünü gör
          </Link>
        </div>
        {sonHareketler.length === 0 ? (
          <p className="text-sm text-slate-500">Henüz hareket yok.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sonHareketler.map((h) => (
              <li
                key={h.id}
                className="rounded-md border border-slate-200 bg-white px-4 py-3 shadow-sm text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">
                    {TUR_ETIKETI[h.movement_type] ?? h.movement_type} — {h.quantity}
                  </span>
                  <DurumRozeti durum={h.status} />
                </div>
                <div className="text-slate-500">
                  {h.products?.code} {h.products?.name}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
