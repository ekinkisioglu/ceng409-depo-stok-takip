"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BarkodButonu } from "@/components/barkod-butonu";

type Urun = { id: string; code: string; name: string; unit: string };

export function UrunAramaKutusu({ urunler }: { urunler: Urun[] }) {
  const router = useRouter();
  const [sorgu, setSorgu] = useState("");
  const [acik, setAcik] = useState(false);
  const [taramaHatasi, setTaramaHatasi] = useState<string | null>(null);
  const kutuRef = useRef<HTMLDivElement>(null);

  const filtrelenmis = useMemo(() => {
    const s = sorgu.trim().toLowerCase();
    if (!s) return urunler;
    return urunler.filter(
      (u) => u.code.toLowerCase().includes(s) || u.name.toLowerCase().includes(s),
    );
  }, [sorgu, urunler]);

  function git(kod: string) {
    const bulunan = urunler.find((u) => u.code.toLowerCase() === kod.toLowerCase());
    if (bulunan) {
      setTaramaHatasi(null);
      const hedef = `/urun/${bulunan.code}`;
      router.push(hedef);
      // Next.js'in istemci yönlendirmesi ara sıra RSC isteğini atıp
      // sayfayı güncellemeden sessizce kalabiliyor; bir süre sonra hâlâ
      // aynı sayfadaysak sert yönlendirmeyle garantiye alıyoruz.
      window.setTimeout(() => {
        if (window.location.pathname !== hedef) {
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- router.push() bu rotada aralıklı olarak sessizce başarısız oluyor; sert yönlendirme bilinçli bir yedek.
          window.location.href = hedef;
        }
      }, 700);
    } else {
      setTaramaHatasi(`"${kod}" koduna sahip bir ürün bulunamadı.`);
      setSorgu(kod);
      setAcik(true);
    }
  }

  // "Ara" butonu (veya Enter) gerçek gitme işlemini yapar — listeden bir
  // ürüne tıklamak artık doğrudan sayfaya gitmiyor, sadece kutuyu
  // dolduruyor (diğer formlardaki arama kutularıyla tutarlı olsun diye).
  function araTiklandi() {
    const s = sorgu.trim();
    if (!s) {
      setAcik(true);
      return;
    }
    git(s);
  }

  useEffect(() => {
    function disaTikla(e: MouseEvent) {
      if (kutuRef.current && !kutuRef.current.contains(e.target as Node)) {
        setAcik(false);
      }
    }
    document.addEventListener("mousedown", disaTikla);
    return () => document.removeEventListener("mousedown", disaTikla);
  }, []);

  return (
    <div ref={kutuRef} className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={sorgu}
            onChange={(e) => {
              setSorgu(e.target.value);
              setTaramaHatasi(null);
              setAcik(true);
            }}
            onFocus={() => setAcik(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                araTiklandi();
              }
            }}
            placeholder="Kod veya ad ara..."
            className={`w-full rounded-md border border-slate-300 py-2 text-sm ${sorgu ? "pr-8 pl-3" : "px-3"}`}
          />
          {sorgu ? (
            <button
              type="button"
              onClick={() => {
                setSorgu("");
                setTaramaHatasi(null);
              }}
              aria-label="Temizle"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-base leading-none text-slate-400 hover:text-slate-600"
            >
              ×
            </button>
          ) : null}
        </div>
        <button
          type="button"
          onClick={araTiklandi}
          className="rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Ara
        </button>
        <BarkodButonu onTara={git} />
      </div>
      {taramaHatasi ? (
        <p className="mt-1 text-sm text-red-600">{taramaHatasi}</p>
      ) : null}

      {acik ? (
        <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg">
          {filtrelenmis.length === 0 ? (
            <li className="px-4 py-3 text-sm text-slate-500">
              Ürün bulunamadı. Kodu/adı kontrol edin.
            </li>
          ) : (
            filtrelenmis.map((urun) => (
              <li key={urun.id}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSorgu(urun.code);
                    setAcik(false);
                  }}
                  className="flex w-full items-center justify-between border-b border-slate-100 px-4 py-2.5 text-left text-sm last:border-b-0 hover:bg-slate-50"
                >
                  <span>
                    {urun.code} — {urun.name}
                  </span>
                  <span className="text-slate-400">{urun.unit}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
