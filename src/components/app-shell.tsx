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
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-xl md:max-w-4xl">
        {menuGoster ? <YanMenu rol={rol} adSoyad={adSoyad} /> : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center gap-2 border-b border-zinc-200 bg-white px-4 py-3">
            {menuGoster ? <MobilMenuButonu /> : null}
            {backHref ? (
              <Link
                href={backHref}
                className={`text-lg text-zinc-500 ${menuGoster ? "hidden md:inline" : ""}`}
                aria-label="Geri"
              >
                ←
              </Link>
            ) : null}
            <h1 className="flex-1 truncate text-base font-semibold text-zinc-900">
              {title}
            </h1>
            {basliktaCikisGoster ? <CikisButonu /> : null}
          </header>
          <main className="flex flex-1 flex-col gap-4 p-4">{children}</main>
        </div>
      </div>
    </div>
  );

  return menuGoster ? <MenuSaglayici>{icerik}</MenuSaglayici> : icerik;
}
