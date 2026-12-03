import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { urunQrKoduUret } from "@/lib/qr";
import { mevcutKullaniciGetir } from "@/lib/auth-helpers";

export default async function UrunDetayPage(props: PageProps<"/urun/[kod]">) {
  const { kod } = await props.params;
  const supabase = await createClient();

  const [{ rol, adSoyad }, { data: urun, error: urunHata }] = await Promise.all([
    mevcutKullaniciGetir(),
    supabase
      .from("products")
      .select("id, code, name, unit, critical_level")
      .eq("code", kod)
      .maybeSingle(),
  ]);

  if (urunHata) {
    return (
      <AppShell title="Ürün" backHref="/urun-ara" rol={rol} adSoyad={adSoyad}>
        <p className="text-sm text-red-600">Hata: {urunHata.message}</p>
      </AppShell>
    );
  }

  if (!urun) {
    notFound();
  }

  const { data: stoklar, error: stokHata } = await supabase
    .from("stock_levels")
    .select("quantity, locations(code, name, warehouses(code, name))")
    .eq("product_id", urun.id);

  const qrKodu = await urunQrKoduUret(urun.code);

  return (
    <AppShell title={`${urun.code} ${urun.name}`} backHref="/urun-ara" rol={rol} adSoyad={adSoyad}>
      <div className="rounded-md border border-slate-200 bg-white px-4 py-3 shadow-sm text-sm">
        <p>
          Birim: <span className="font-medium">{urun.unit}</span>
        </p>
        <p>
          Kritik Seviye:{" "}
          <span className="font-medium">{urun.critical_level}</span>
        </p>
      </div>

      <div className="flex flex-col items-center gap-1 rounded-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrKodu}
          alt={`${urun.code} barkod/QR etiketi`}
          width={140}
          height={140}
        />
        <p className="text-xs text-slate-400">
          Raf etiketi — Barkod Tara ile okutulabilir
        </p>
      </div>

      {stokHata ? (
        <p className="text-sm text-red-600">Hata: {stokHata.message}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {(stoklar ?? []).map((stok, i) => {
            const konum = stok.locations as unknown as {
              code: string;
              name: string;
              warehouses: { code: string; name: string } | null;
            } | null;
            const kritikAlti = stok.quantity < urun.critical_level;
            return (
              <li
                key={i}
                className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-4 py-3 shadow-sm text-sm"
              >
                <span>
                  {konum?.warehouses?.name ?? "?"} / {konum?.name ?? "?"}
                </span>
                <span className={kritikAlti ? "text-red-600" : ""}>
                  {stok.quantity} {urun.unit}
                  {kritikAlti ? " ⚠" : ""}
                </span>
              </li>
            );
          })}
          {(stoklar ?? []).length === 0 ? (
            <li className="text-sm text-slate-500">
              Bu ürün için henüz stok kaydı yok.
            </li>
          ) : null}
        </ul>
      )}

      <div className="flex gap-2">
        <Link
          href={`/stok-giris?urun=${urun.code}`}
          className="flex-1 rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-center text-sm font-semibold text-white"
        >
          Giriş
        </Link>
        <Link
          href={`/stok-cikis?urun=${urun.code}`}
          className="flex-1 rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-center text-sm font-semibold text-white"
        >
          Çıkış
        </Link>
        <Link
          href={`/transfer?urun=${urun.code}`}
          className="flex-1 rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-center text-sm font-semibold text-white"
        >
          Transfer
        </Link>
      </div>
      <Link href="/urun-ara" className="text-sm text-slate-500 underline">
        Aramaya dön
      </Link>
    </AppShell>
  );
}
