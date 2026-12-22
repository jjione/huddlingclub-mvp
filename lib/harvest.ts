// 수확량 (D20). 화면에서는 kg, 저장은 g이에요.

export const MAX_HARVEST_GRAMS = 1_000_000; // 1,000kg (가정)

// "30", "12.5", "12.5kg"를 그램으로. 소수는 한 자리까지만 읽고, 읽을 수 없으면 null이에요.
export function kgToGrams(text: string) {
  const found = text.trim().match(/^(\d{1,4})(?:\.(\d))?\s*(?:kg|㎏)?$/i);
  if (!found) return null;
  return Number(found[1]) * 1000 + Number(found[2] ?? 0) * 100;
}

// 저장할 수 있는 범위인지: 0보다 크고 1,000kg 이하
export function inRange(grams: number) {
  return grams > 0 && grams <= MAX_HARVEST_GRAMS;
}

// 입력칸에 다시 보여 줄 글. 12500 → "12.5", 30000 → "30"
export function gramsToKgText(grams: number) {
  return String(grams / 1000);
}
