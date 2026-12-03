"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DurumRozeti } from "@/components/durum-rozeti";
import { createClient } from "@/lib/supabase/client";

type Props = {
  taskId: string;
  baslik: string;
  aciklama: string | null;
  urunEtiketi: string | null;
  depoEtiketi: string | null;
  atananAd: string;
  durum: string;
  duzenlenebilir: boolean;
};

export function GorevSatiri({
  taskId,
  baslik,
  aciklama,
  urunEtiketi,
  depoEtiketi,
  atananAd,
  durum,
  duzenlenebilir,
}: Props) {
  const router = useRouter();
  const [hata, setHata] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  async function durumGuncelle(yeniDurum: "tamamlandi" | "iptal") {
    setYukleniyor(true);
    setHata(null);
    const supabase = createClient();
    const { error } = await supabase.rpc("gorev_durumu_guncelle", {
      p_task_id: taskId,
      p_durum: yeniDurum,
    });
    setYukleniyor(false);
    if (error) {
      setHata(error.message);
      return;
    }
    router.refresh();
  }

  return (
    <li className="flex flex-col gap-2 rounded-md border border-slate-200 bg-white px-4 py-3 shadow-sm text-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">{baslik}</p>
          {aciklama ? <p className="text-slate-500">{aciklama}</p> : null}
          {urunEtiketi || depoEtiketi ? (
            <p className="text-xs text-slate-400">
              {urunEtiketi ?? ""}
              {urunEtiketi && depoEtiketi ? " · " : ""}
              {depoEtiketi ?? ""}
            </p>
          ) : null}
          <p className="text-xs text-slate-400">Atanan: {atananAd}</p>
        </div>
        <DurumRozeti durum={durum} />
      </div>

      {hata ? <p className="text-red-600">{hata}</p> : null}

      {duzenlenebilir && durum === "bekliyor" ? (
        <div className="flex gap-2">
          <button
            type="button"
            disabled={yukleniyor}
            onClick={() => durumGuncelle("tamamlandi")}
            className="flex-1 rounded-md bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            Tamamlandı
          </button>
          <button
            type="button"
            disabled={yukleniyor}
            onClick={() => durumGuncelle("iptal")}
            className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            İptal
          </button>
        </div>
      ) : null}
    </li>
  );
}
