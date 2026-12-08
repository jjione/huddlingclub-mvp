// 작업 중인 내용을 이 휴대폰의 브라우저에만 임시로 저장해요 (D3).
// 서버나 DB로 보내지 않고, "모두 비우기"나 로그아웃 때 지워요.

import type { Order } from "@/lib/parse-orders";

export type Draft = {
  text: string;
  orders: { id: string; order: Order }[];
  unparsed: { id: string; text: string }[];
};

const KEY = "order-draft-v1";
const EMPTY: Draft = { text: "", orders: [], unparsed: [] };

let current: Draft | null = null;
let saveFailed = false;
const listeners = new Set<() => void>();

function read(): Draft {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (
      typeof saved?.text === "string" &&
      Array.isArray(saved.orders) &&
      Array.isArray(saved.unparsed)
    ) {
      return saved;
    }
  } catch {
    // 저장된 것을 읽을 수 없으면 빈 화면에서 시작해요.
  }
  return EMPTY;
}

export function getDraft(): Draft {
  current ??= read();
  return current;
}

export function getSaveFailed() {
  return saveFailed;
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function updateDraft(change: (draft: Draft) => Draft) {
  current = change(getDraft());
  const isEmpty =
    !current.text && !current.orders.length && !current.unparsed.length;
  try {
    if (isEmpty) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(current));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
  notify();
}

export function clearDraft() {
  updateDraft(() => EMPTY);
}

export function subscribe(listener: () => void) {
  // 다른 탭에서 바꾼 것도 따라가요.
  function onStorage(event: StorageEvent) {
    if (event.key === KEY || event.key === null) {
      current = read();
      listener();
    }
  }
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
