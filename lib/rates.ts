// 택배비·수수료율의 기간별 값 (D29). "어느 날부터 얼마" 목록으로 그날의 값을 골라요.

export type RateKind = "fee" | "shipping";
export type Rate = { kind: RateKind; start_date: string; value: number };

export const BASE_FEE_PERCENT = 12;

// 그날 쓰는 값. 첫 시작일보다 앞이면 처음 값(base)이에요.
export function rateOn(
  rates: Rate[],
  kind: RateKind,
  day: string,
  base: number,
) {
  let found: Rate | null = null;
  for (const rate of rates) {
    if (rate.kind !== kind || rate.start_date > day) continue;
    if (!found || rate.start_date > found.start_date) found = rate;
  }
  return found ? Number(found.value) : base;
}
