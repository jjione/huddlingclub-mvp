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

// 택배 한 건당 배송비 (원). 기사님께 건당 4,000원을 드린다고 해서 (사용자 말, D29),
// 순수익에서 주문마다 뺍니다. 가정: 주문 금액에 택배비가 들어 있다.
export const SHIPPING_PER_ORDER = 4000;
