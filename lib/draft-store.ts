// 작업 중인 내용을 이 휴대폰의 브라우저에만 임시로 저장해요 (D3).
// 서버나 DB로 보내지 않고, "모두 비우기"나 로그아웃 때 지워요.

import { orderLines, type Order } from "@/lib/parse-orders";
import { clearLookups } from "@/lib/postcode-store";
import type { SentOrder } from "@/lib/send";

export type Item = {
  id: string;
  // 붙여넣은 그대로의 글
  original: string;
  // 지금 화면에 있는 주문 글. 애매한지는 이 글을 읽어서 판정해요.
  current: string;
  // "이대로 넣기"를 눌렀으면 있음. 글을 고치면 사라져요.
  accepted?: { duplicate: boolean; past?: boolean; unit?: boolean };
  // 고치는 중이면 그 글, 아니면 없음
  editing?: string;
  // 방금 보낸 주문과 같았던 주문. 다시 고르지 않으면 넣지 않아요.
  sentKey?: string;
  // 상자를 합친 주문이면, 합치기 전 주문의 키. 글을 고치면 사라져요.
  sameAs?: string;
  // 지난 주문에서 가져왔으면 true. 붙여넣은 원문이 없어요 (D16).
  fromHistory?: boolean;
};

// 공유하거나 복사했지만 아직 기록에 저장하지 않은 묶음
export type Pending = {
  // 농장주가 "보냈어요"를 눌렀는지. 누르기 전에는 저장하지 않아요 (D10).
  confirmed?: boolean;
  batchId: string;
  sentAt: string;
  copied: boolean;
  orders: SentOrder[];
};

export type Draft = {
  text: string;
  items: Item[];
  pending?: Pending;
};

const KEY = "order-draft-v1";
const EMPTY: Draft = { text: "", items: [] };

let current: Draft | null = null;
let saveFailed = false;
const listeners = new Set<() => void>();

// S3에서 저장한 예전 모양도 버리지 않고 옮겨요.
type OldDraft = {
  orders: { id: string; order: Order }[];
  unparsed: { id: string; text: string }[];
};

function fromOld({ orders, unparsed }: OldDraft): Item[] {
  return [
    ...orders.map(({ id, order }) => ({
      id,
      original: "",
      current: orderLines(order).join("\n"),
    })),
    ...unparsed.map(({ id, text }) => ({ id, original: text, current: text })),
  ];
}

function read(): Draft {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (typeof saved?.text === "string") {
      if (Array.isArray(saved.items)) return saved;
      if (Array.isArray(saved.orders) && Array.isArray(saved.unparsed)) {
        return { text: saved.text, items: fromOld(saved) };
      }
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
  const isEmpty = !current.text && !current.items.length && !current.pending;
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
  // 기억해 둔 주소와 우편번호도 함께 지워요.
  clearLookups();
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
