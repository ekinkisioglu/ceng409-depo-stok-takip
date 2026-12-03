"use client";

import { useState } from "react";

export function SekmeDegistirici({
  sekmeler,
  children,
}: {
  sekmeler: { key: string; label: string }[];
  children: React.ReactNode[];
}) {
  const [aktif, setAktif] = useState(0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
        {sekmeler.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setAktif(i)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              aktif === i
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {children[aktif]}
    </div>
  );
}
