import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";

const islemler = [
  { href: "/urun-ara", label: "Ürün Ara" },
  { href: "/stok-giris", label: "Stok Girişi" },
  { href: "/stok-cikis", label: "Stok Çıkışı" },
  { href: "/transfer", label: "Transfer" },
  { href: "/sayim", label: "Sayım" },
  { href: "/gecmis", label: "Stok Sorgula / Geçmiş" },
  { href: "/gorevler", label: "Görevlerim" },
  { href: "/depo-doluluk", label: "Depo Doluluk" },
];

const ROL_ETIKETI: Record<string, string> = {
  depo_personeli: "Depo Personeli",
  depo_sorumlusu: "Depo Sorumlusu",
};

function StatKart({ etiket, deger, href }: { etiket: string; deger: number; href: string }) {
  return (
    <Link
      href={href}
      className="flex flex-1 flex-col items-center gap-1 rounded-md border border-zinc-200 bg-white px-3 py-3 text-center"
    >
      <span className="text-2xl font-semibold text-zinc-900">{deger}</span>
      <span className="text-xs text-zinc-500">{etiket}</span>
    </Link>
  );
}

export default async function AnaSayfaPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  let adSoyad = auth.user?.email ?? "";
  let rol = "";

  // Profil ve bekleyen görev sayısı birbirinden bağımsız olduğundan
  // (ikisi de sadece kullanıcı id'sine ihtiyaç duyar) paralel çekilir.
  const [{ data: profil }, { count: bekleyenGorevSayisi }] = auth.user
    ? await Promise.all([
        supabase
          .from("users")
          .select("full_name, role")
          .eq("id", auth.user.id)
          .maybeSingle(),
        supabase
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("assigned_to", auth.user.id)
          .eq("status", "bekliyor"),
      ])
    : [{ data: null }, { count: 0 }];

  if (profil) {
    adSoyad = profil.full_name;
    rol = profil.role;
  }

  let depoEtiketi = "";
  if (rol === "depo_sorumlusu") {
    depoEtiketi = "Tüm Depolar";
  } else if (rol === "depo_personeli" && auth.user) {
    const { data: atamalar } = await supabase
      .from("warehouse_assignments")
      .select("warehouses(code)")
      .eq("user_id", auth.user.id);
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

  return (
    <AppShell title="Ana Ekran">
      <p className="text-sm text-zinc-500">
        Merhaba, {adSoyad} — rol:{" "}
        <span className="font-medium">
          {ROL_ETIKETI[rol] ?? "bilinmiyor"}
        </span>
        {depoEtiketi ? (
          <>
            {" "}
            — depo: <span className="font-medium">{depoEtiketi}</span>
          </>
        ) : null}
      </p>

      <div className="flex gap-2">
        <StatKart etiket="Bekleyen Görevim" deger={bekleyenGorevSayisi ?? 0} href="/gorevler" />
        {rol === "depo_sorumlusu" ? (
          <>
            <StatKart etiket="Kritik Stok" deger={kritikStokSayisi} href="/yonetim" />
            <StatKart etiket="Bekleyen Düzeltme" deger={bekleyenDuzeltmeSayisi} href="/yonetim" />
            <StatKart etiket="Bekleyen Transfer" deger={bekleyenTransferSayisi} href="/transfer" />
          </>
        ) : null}
      </div>

      <nav className="flex flex-col gap-2">
        {islemler.map((islem) => (
          <Link
            key={islem.href}
            href={islem.href}
            className="rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm font-medium text-zinc-900"
          >
            {islem.label}
          </Link>
        ))}
        {rol === "depo_sorumlusu" ? (
          <>
            <Link
              href="/yonetim"
              className="rounded-md border border-zinc-300 bg-zinc-100 px-4 py-3 text-sm font-medium text-zinc-900"
            >
              Yönetim Paneli
            </Link>
            <Link
              href="/gorev-ata"
              className="rounded-md border border-zinc-300 bg-zinc-100 px-4 py-3 text-sm font-medium text-zinc-900"
            >
              + Yeni Görev Ata
            </Link>
          </>
        ) : null}
      </nav>
    </AppShell>
  );
}
