// 택배 무게 합계 (D14).
// 확실하지 않은 것은 계산하지 않고 따로 알려요.

const WORDS: Record<string, number> = { 한: 1, 두: 2, 세: 3, 네: 4 };

// "2kg", "1.5kg", "2kg 2박스"를 그램으로. 읽을 수 없으면 null이에요.
export function weightGrams(weight: string) {
  const found = weight
    .trim()
    .match(
      /^(\d+(?:\.\d+)?)\s*(?:kg|㎏|키로|킬로)(?:(?:\s*씩)?\s*[x×*]?\s*(\d+|한|두|세|네)\s*(?:박스|상자|개|통))?$/i,
    );
  if (!found) return null;
  const times = found[2] ?? "1";
  return Math.round(Number(found[1]) * 1000) * (WORDS[times] ?? Number(times));
}

export function sumWeights(weights: (string | null)[]) {
  let grams = 0;
  let unknown = 0;
  for (const weight of weights) {
    const value = weightGrams(weight ?? "");
    if (value === null) unknown += 1;
    else grams += value;
  }
  return { count: weights.length, grams, unknown };
}

// 14000 → "14kg", 300 → "0.3kg"
export function kgLabel(grams: number) {
  // 빼기는 화면의 다른 "−"와 같은 글자로 적어요.
  return `${(grams / 1000).toLocaleString("ko-KR", { maximumFractionDigits: 3 }).replace("-", "−")}kg`;
}
