// 매장 이름과 팩 규격 등록 (S23, D22). 화면과 서버가 같은 규칙을 써요.

export const MAX_STORE_NAME = 20;
export const MAX_PACK_GRAMS = 10_000; // 10kg (가정)

// 앞뒤 빈칸을 없애고 안의 빈칸은 하나로. 비었거나 너무 길면 null이에요.
export function cleanStoreName(text: string) {
  const name = text.trim().replace(/\s+/g, " ");
  return name.length >= 1 && name.length <= MAX_STORE_NAME ? name : null;
}

// "300", "300g"를 그램으로. 정수가 아니거나 범위 밖이면 null이에요.
export function packGrams(text: string) {
  const found = text.trim().match(/^(\d{1,5})\s*g?$/i);
  if (!found) return null;
  const grams = Number(found[1]);
  return grams > 0 && grams <= MAX_PACK_GRAMS ? grams : null;
}

export function packLabel(grams: number) {
  return `${grams.toLocaleString("ko-KR")}g`;
}

export const MAX_PACK_COUNT = 999;

// 매장 카드 하나의 합계(g) = 팩 무게 × 팩 수의 합 (S24)
export function storeTotal(cells: { grams: number; count: number }[]) {
  return cells.reduce((sum, cell) => sum + cell.grams * cell.count, 0);
}

// 그 밖의 양의 종류 (S28, D26). DB의 check 규칙과 같아야 해요.
export const OTHER_KINDS = ["후숙", "직접 배송", "기타"] as const;
export type OtherKind = (typeof OTHER_KINDS)[number];

export function isOtherKind(value: unknown): value is OtherKind {
  return OTHER_KINDS.includes(value as OtherKind);
}

// 팩 하나 가격 (S29, D27). 화면은 원 단위 정수, 저장도 정수예요.
export const MAX_PACK_PRICE = 10_000_000; // (가정)

// "12000", "12,000", "12,000원"을 숫자로. 빈칸이면 null(가격 지우기), 읽을 수 없으면 undefined예요.
export function parsePrice(text: string): number | null | undefined {
  const cleaned = text.trim().replace(/원$/, "").replace(/,/g, "").trim();
  if (cleaned === "") return null;
  if (!/^\d{1,8}$/.test(cleaned)) return undefined;
  const price = Number(cleaned);
  return price <= MAX_PACK_PRICE ? price : undefined;
}

export function wonLabel(price: number) {
  // 빼기는 화면의 다른 "−"와 같은 글자로 적어요.
  return `${price.toLocaleString("ko-KR").replace("-", "−")}원`;
}
