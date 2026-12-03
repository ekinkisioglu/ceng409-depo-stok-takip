"use client";

import { useState } from "react";
import { BarkodTarayici } from "@/components/barkod-tarayici";

export function BarkodButonu({ onTara }: { onTara: (kod: string) => void }) {
  const [acik, setAcik] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        title="Barkod/QR tara"
        aria-label="Barkod/QR tara"
        className="shrink-0 rounded-md border border-slate-300 px-3 py-2 text-sm"
      >
        📷
      </button>
      {acik ? (
        <BarkodTarayici
          onTara={(kod) => {
            setAcik(false);
            onTara(kod);
          }}
          onKapat={() => setAcik(false)}
        />
      ) : null}
    </>
  );
}
