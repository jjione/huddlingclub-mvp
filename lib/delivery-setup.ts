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
