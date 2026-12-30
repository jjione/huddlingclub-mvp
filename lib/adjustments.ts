// 로컬 매장의 회수·할인 (D31). 안 팔려 가져온 것(회수)은 팩 값 전체를,
// 값을 낮춘 것(할인)은 깎은 만큼만 매출에서 빼요.

export type Adjustment = {
  adjust_date: string;
  store_name: string;
  pack_grams: number;
  discard_count: number;
  discount_count: number;
  discount_price: number | null;
};

type Delivered = {
  delivery_date: string;
  store_name: string;
  pack_grams: number;
  pack_price: number | null;
};

// 회수·할인으로 덜 받는 금액. 원래 가격을 모르면 빼지 않아요.
export function cutOf(deliveries: Delivered[], item: Adjustment) {
  const original = originalPrice(deliveries, item);
  const lost = original ? original.price * item.discard_count : 0;
  const off =
    original && item.discount_price !== null
      ? Math.max(0, original.price - item.discount_price) * item.discount_count
      : 0;
  return { lost, off, soldDate: original?.date ?? item.adjust_date };
}

// 원래 가격: 정리한 날보다 먼저 가져다 놓은 것 중 가장 최근 가격이에요.
// 없으면 같은 날 가져다 놓은 가격을 써요. 따로 저장하지 않고 볼 때 찾아요.
export function originalPrice(deliveries: Delivered[], item: Adjustment) {
  let found: Delivered | null = null;
  for (const row of deliveries) {
    if (
      row.store_name !== item.store_name ||
      row.pack_grams !== item.pack_grams ||
      !row.pack_price ||
      row.delivery_date > item.adjust_date
    ) {
      continue;
    }
    const earlier = row.delivery_date < item.adjust_date;
    const foundEarlier =
      found !== null && found.delivery_date < item.adjust_date;
    if (
      !found ||
      (earlier && !foundEarlier) ||
      (earlier === foundEarlier && row.delivery_date > found.delivery_date)
    ) {
      found = row;
    }
  }
  return found
    ? { price: found.pack_price as number, date: found.delivery_date }
    : null;
}

// 출고량에서 뺄 회수 무게. 가져온 날이 아니라 "가져다 놓았던 날"에서 빼요.
// 통계(합계·그래프), 로컬 매장의 월 합계와 그날 합계가 모두 이 기준이에요.
// 가격을 안 적었어도 무게는 빼요. 가져다 놓은 기록이 없으면 가져온 날로 쳐요.
export function returnedBetween(
  deliveries: (Delivered & { pack_count: number })[],
  adjustments: Adjustment[],
  first: string,
  until: string,
) {
  const placed = deliveries
    .filter((row) => row.pack_count > 0)
    .map((row) => ({ ...row, pack_price: 1 }));
  return adjustments
    .filter((item) => item.discard_count > 0)
    .map((item) => ({
      store_name: item.store_name,
      pack_grams: item.pack_grams,
      count: item.discard_count,
      soldDate: originalPrice(placed, item)?.date ?? item.adjust_date,
    }))
    .filter((item) => item.soldDate >= first && item.soldDate < until);
}
