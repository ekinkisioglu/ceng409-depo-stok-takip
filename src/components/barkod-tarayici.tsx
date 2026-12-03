"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import type { IScannerControls } from "@zxing/browser";

type Props = {
  onTara: (kod: string) => void;
  onKapat: () => void;
};

export function BarkodTarayici({ onTara, onKapat }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    let kontrol: IScannerControls | null = null;
    let kapandi = false;
    const reader = new BrowserMultiFormatReader();

    reader
      .decodeFromVideoDevice(undefined, videoRef.current!, (sonuc) => {
        if (kapandi || !sonuc) return;
        kapandi = true;
        kontrol?.stop();
        onTara(sonuc.getText().trim());
      })
      .then((c) => {
        kontrol = c;
        if (kapandi) c.stop();
      })
      .catch((e: unknown) => {
        setHata(
          "Kameraya erişilemedi. Tarayıcının kamera iznine sahip olduğundan ve bağlantının https (veya localhost) olduğundan emin olun." +
            (e instanceof Error ? ` (${e.message})` : ""),
        );
      });

    return () => {
      kapandi = true;
      kontrol?.stop();
    };
  }, [onTara]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 p-4">
      <div className="flex w-full max-w-sm flex-col gap-3 rounded-md bg-white p-4">
        <p className="text-sm font-medium text-slate-700">
          Ürünün barkod/QR kodunu kameraya gösterin
        </p>
        <video ref={videoRef} className="w-full rounded-md bg-black" muted />
        {hata ? <p className="text-sm text-red-600">{hata}</p> : null}
        <button
          type="button"
          onClick={onKapat}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
        >
          Vazgeç
        </button>
      </div>
    </div>
  );
}
