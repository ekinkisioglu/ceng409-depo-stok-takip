"use client";

import { createContext, useContext, useState } from "react";

type MenuBaglamiTipi = {
  acik: boolean;
  ac: () => void;
  kapat: () => void;
};

const MenuBaglami = createContext<MenuBaglamiTipi | null>(null);

export function MenuSaglayici({ children }: { children: React.ReactNode }) {
  const [acik, setAcik] = useState(false);
  return (
    <MenuBaglami.Provider
      value={{ acik, ac: () => setAcik(true), kapat: () => setAcik(false) }}
    >
      {children}
    </MenuBaglami.Provider>
  );
}

export function useMenuBaglami() {
  const ctx = useContext(MenuBaglami);
  if (!ctx) {
    throw new Error("useMenuBaglami, MenuSaglayici içinde kullanılmalı");
  }
  return ctx;
}
