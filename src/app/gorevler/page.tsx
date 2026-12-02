import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { GorevSatiri } from "@/components/gorev-satiri";
import { createClient } from "@/lib/supabase/server";

type Gorev = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  assigned_to: string;
  products: { code: string; name: string } | null;
  warehouses: { code: string; name: string } | null;
  assigned_user: { full_name: string } | null;
};

export default async function GorevlerPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  // İkisi de bağımsız olduğundan (görev listesi RLS ile zaten doğru
  // satırlara daraltılıyor) paralel çekilir.
  const [{ data: profil }, { data }] = await Promise.all([
    auth.user
      ? supabase.from("users").select("role").eq("id", auth.user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("tasks")
      .select(
        "id, title, description, status, assigned_to, products(code, name), warehouses(code, name), assigned_user:assigned_to(full_name)",
      )
      .order("created_at", { ascending: false }),
  ]);

  const rol = profil?.role ?? "";

  const gorevler = (data ?? []) as unknown as Gorev[];

  return (
    <AppShell title="Görevlerim" backHref="/ana-sayfa">
      {rol === "depo_sorumlusu" ? (
        <Link
          href="/gorev-ata"
          className="rounded-md border border-zinc-300 bg-zinc-100 px-4 py-3 text-center text-sm font-medium text-zinc-900"
        >
          + Yeni Görev Ata
        </Link>
      ) : null}

      {gorevler.length === 0 ? (
        <p className="text-sm text-zinc-500">Görev bulunamadı.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {gorevler.map((g) => (
            <GorevSatiri
              key={g.id}
              taskId={g.id}
              baslik={g.title}
              aciklama={g.description}
              urunEtiketi={g.products ? `${g.products.code} ${g.products.name}` : null}
              depoEtiketi={g.warehouses ? `${g.warehouses.code}` : null}
              atananAd={g.assigned_user?.full_name ?? "?"}
              durum={g.status}
              duzenlenebilir={g.assigned_to === auth.user?.id || rol === "depo_sorumlusu"}
            />
          ))}
        </ul>
      )}
    </AppShell>
  );
}
