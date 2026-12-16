// 이미 보낸 주문인지 판정해요 (D11).
// 지난 기록을 불러와 이 화면 안에서만 비교하고, 휴대폰에 저장하지 않아요.

import type { Order } from "@/lib/parse-orders";

// 최근 7일: 전화·주소·무게가 같으면 같은 주문
export const KEY_DAYS = 7;
// 원문을 보관하는 30일: 글이 똑같으면 같은 주문
export const ORIGINAL_DAYS = 30;

export type SentHistory = {
  keys: { key: string; sentAt: string }[];
  originals: { text: string; sentAt: string }[];
};

// 다시 담을 수 있는 지난 주문 (D16). 같은 사람·주소는 가장 최근 것 하나예요.
export type PastOrder = { id: string; order: Order; sentAt: string };

const monthDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
});
const weekday = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  weekday: "short",
});

// 같은 주문을 보낸 적이 있으면 가장 최근에 보낸 날짜("12/9(수)")를 돌려줘요.
export function findSent(
  history: SentHistory,
  original: string,
  key: string | null,
) {
  const text = original.trim();
  const times = [
    ...history.keys.filter((sent) => key !== null && sent.key === key),
    ...history.originals.filter(
      (sent) => text !== "" && sent.text.trim() === text,
    ),
  ].map((sent) => Date.parse(sent.sentAt));
  if (!times.length) return undefined;
  const latest = Math.max(...times);
  return `${monthDay.format(latest)}(${weekday.format(latest)})`;
}
