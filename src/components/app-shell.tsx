import Link from "next/link";
import { CikisButonu } from "@/components/cikis-butonu";
import { YanMenu } from "@/components/yan-menu";
import { MenuSaglayici } from "@/components/menu-baglami";
import { MobilMenuButonu } from "@/components/mobil-menu-butonu";

type AppShellProps = {
  title: string;
  backHref?: string;
  cikisGoster?: boolean;
  menuGoster?: boolean;
  rol?: string;
  adSoyad?: string;
  children: React.ReactNode;
};

export function AppShell({
  title,
  backHref,
  cikisGoster = true,
  menuGoster = true,
  rol = "",
  adSoyad = "",
  children,
}: AppShellProps) {
  // Sol menü gösterildiğinde çıkış butonu artık menünün altında yer
  // alıyor — başlıkta tekrar göstermeye gerek yok.
  const basliktaCikisGoster = cikisGoster && !menuGoster;

  const icerik = (
    <div className="flex flex-1 justify-center md:py-4">
      <div className="flex w-full max-w-xl overflow-hidden bg-white md:max-w-4xl md:rounded-xl md:border md:border-slate-200 md:shadow-sm">
        {menuGoster ? <YanMenu rol={rol} adSoyad={adSoyad} /> : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center gap-2 border-b border-slate-200 bg-gradient-to-r from-white to-indigo-50/60 px-4 py-3">
            {menuGoster ? <MobilMenuButonu /> : null}
            {backHref ? (
              <Link
                href={backHref}
                className={`text-lg text-slate-500 ${menuGoster ? "hidden md:inline" : ""}`}
                aria-label="Geri"
              >
                ←
              </Link>
            ) : null}
            <h1 className="flex-1 truncate text-base font-semibold text-slate-900">
              {title}
            </h1>
            {basliktaCikisGoster ? <CikisButonu /> : null}
          </header>
          <main className="flex flex-1 flex-col gap-4 bg-slate-50/60 p-4">{children}</main>
        </div>
      </div>
    </div>
  );

  return menuGoster ? <MenuSaglayici>{icerik}</MenuSaglayici> : icerik;
}
