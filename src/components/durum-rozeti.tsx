const RENKLER: Record<string, string> = {
  // Olumlu / tamamlanmış
  tamamlandi: "bg-green-100 text-green-800",
  onaylandi: "bg-green-100 text-green-800",
  // Bekleyen
  beklemede: "bg-amber-100 text-amber-800",
  bekliyor: "bg-amber-100 text-amber-800",
  // Olumsuz / iptal / red
  iptal: "bg-red-100 text-red-800",
  reddedildi: "bg-red-100 text-red-800",
};

const ETIKETLER: Record<string, string> = {
  tamamlandi: "Tamamlandı",
  onaylandi: "Onaylandı",
  beklemede: "Beklemede",
  bekliyor: "Bekliyor",
  iptal: "İptal",
  reddedildi: "Reddedildi",
};

export function DurumRozeti({ durum }: { durum: string }) {
  const renk = RENKLER[durum] ?? "bg-slate-100 text-slate-700";
  const etiket = ETIKETLER[durum] ?? durum;

  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${renk}`}>
      {etiket}
    </span>
  );
}
