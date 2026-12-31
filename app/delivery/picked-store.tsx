"use client";

// 알약으로 고른 매장. 매장 카드·회수·할인 카드와 그 아래 월 합계가 같이 써요.
import { createContext, useContext, useState } from "react";

const Picked = createContext<{
  picked: string | null;
  setPicked: (name: string | null) => void;
}>({ picked: null, setPicked: () => {} });

export function PickedStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Picked.Provider value={{ picked, setPicked }}>{children}</Picked.Provider>
  );
}

export const usePickedStore = () => useContext(Picked);

// 매장이 한 곳이거나 고른 매장이 없어졌으면 전체(null)로 봐요.
export const activeStore = (picked: string | null, names: string[]) =>
  names.length > 1 && picked !== null && names.includes(picked) ? picked : null;

// 고른 것이 store일 때만 보여요.
export function ForStore({
  store,
  names,
  children,
}: {
  store: string | null;
  names: string[];
  children: React.ReactNode;
}) {
  const { picked } = usePickedStore();
  return activeStore(picked, names) === store ? children : null;
}
