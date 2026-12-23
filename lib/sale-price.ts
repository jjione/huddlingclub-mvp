// 택배 금액 (S20, D29). 1kg 가격을 무게에 곱해서 주문마다 금액을 정해요.
import { MAX_PACK_PRICE } from "@/lib/delivery-setup";
import { weightGrams } from "@/lib/totals";

// "25,000"이나 "25000원"을 숫자로. 비었으면 null, 이상하면 undefined예요.
export function parseKgPrice(text: string): number | null | undefined {
  const cleaned = text.trim().replace(/원$/, "").replace(/,/g, "").trim();
  if (cleaned === "") return null;
  if (!/^\d{1,8}$/.test(cleaned)) return undefined;
  const price = Number(cleaned);
  return price <= MAX_PACK_PRICE ? price : undefined;
}

// 무게를 읽을 수 없으면 금액도 정하지 않아요(null). 지어내지 않아요.
export function amountFor(weight: string, pricePerKg: number) {
  const grams = weightGrams(weight);
  if (grams === null) return null;
  const amount = Math.round((grams * pricePerKg) / 1000);
  return amount <= MAX_PACK_PRICE ? amount : null;
}

// 쉼표를 넣어 보여 줘요. 숫자만 받아요.
export function formatDigits(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits === "" ? "" : Number(digits).toLocaleString("ko-KR");
}

// 택배 한 건당 배송비 (원). 같은 사람이 2kg 이상 주문하면 농장이 냅니다 (D29).
// 2kg 미만은 손님이 낸 택배비를 그대로 기사님께 드리니 매출도 비용도 아니에요.
export const SHIPPING_PER_ORDER = 4000;
export const FREE_SHIPPING_GRAMS = 2000;

// 무료배송한 택배의 날짜 (건마다 하나). 같은 날 같은 사람의 무게를 더해 2kg 이상이면 그 사람 건을 모두 세요.
// "같은 사람"은 보내는 사람이 적혀 있으면 그 이름, 없으면 받는 전화번호예요 (가정).
// 금액을 적은 건만 세요 (금액이 없으면 매출도 빠지니까요).
export function freeShippingDays(
  orders: {
    day: string;
    sender: string | null;
    phone: string | null;
    weight: string | null;
    amount: number | null;
  }[],
) {
  const groups = new Map<
    string,
    { day: string; grams: number; billed: number }
  >();
  orders.forEach((order, index) => {
    const who = order.sender?.trim() || order.phone || `#${index}`;
    const key = `${order.day}|${who}`;
    const group = groups.get(key) ?? { day: order.day, grams: 0, billed: 0 };
    group.grams += weightGrams(order.weight ?? "") ?? 0;
    if (order.amount !== null) group.billed += 1;
    groups.set(key, group);
  });
  const days: string[] = [];
  for (const group of groups.values()) {
    if (group.grams < FREE_SHIPPING_GRAMS) continue;
    for (let at = 0; at < group.billed; at += 1) days.push(group.day);
  }
  return days;
}
