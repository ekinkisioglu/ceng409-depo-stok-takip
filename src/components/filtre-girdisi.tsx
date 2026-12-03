"use client";

import { useState } from "react";

export function FiltreGirdisi({
  name,
  defaultValue,
  placeholder,
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  const [deger, setDeger] = useState(defaultValue ?? "");

  return (
    <div className="relative flex-1">
      <input
        type="text"
        name={name}
        value={deger}
        onChange={(e) => setDeger(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-md border border-slate-300 py-2 text-sm ${deger ? "pr-8 pl-3" : "px-3"}`}
      />
      {deger ? (
        <button
          type="button"
          onClick={() => setDeger("")}
          aria-label="Temizle"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-base leading-none text-slate-400 hover:text-slate-600"
        >
          ×
        </button>
      ) : null}
    </div>
  );
}
