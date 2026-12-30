// 통계 내려받기: 고른 기간을 날짜별 한 줄씩 담은 표(CSV)를 만들어요.
// 고객 정보(이름·전화번호·주소)는 넣지 않고 날짜별 합계만 담아요.

export type DayValues = {
  parcelCount: number;
  parcelGrams: number;
  parcelSales: number;
  storeGrams: number;
  storeSales: number;
  directGrams: number;
  directSales: number;
  otherGrams: number;
  // 반올림하기 전의 수수료
  fee: number;
  shipping: number;
  // 금액이나 가격을 안 적은 것
  missing: number;
};

const EMPTY: DayValues = {
  parcelCount: 0,
  parcelGrams: 0,
  parcelSales: 0,
  storeGrams: 0,
  storeSales: 0,
  directGrams: 0,
  directSales: 0,
  otherGrams: 0,
  fee: 0,
  shipping: 0,
  missing: 0,
};

const HEAD = [
  "날짜",
  "택배(건)",
  "택배(kg)",
  "택배 매출(원)",
  "로컬 매장(kg)",
  "로컬 매장 매출(원)",
  "직접 배송(kg)",
  "직접 배송 매출(원)",
  "기타(kg)",
  "매출 합계(원)",
  "수수료(원)",
  "택배비(원)",
  "예상 정산 금액(원)",
  "금액 안 적은 것(건)",
];

// 날짜마다 값을 더해 가는 그릇이에요.
export function dayBook() {
  const days = new Map<string, DayValues>();
  return {
    days,
    add(day: string, values: Partial<DayValues>) {
      const sum = { ...(days.get(day) ?? EMPTY) };
      for (const key of Object.keys(values) as (keyof DayValues)[]) {
        sum[key] += values[key] ?? 0;
      }
      days.set(day, sum);
    },
  };
}

// 숫자는 쉼표 없이 적어야 엑셀에서 바로 더할 수 있어요.
function line(label: string, row: DayValues, fee: number) {
  const sales = row.parcelSales + row.storeSales + row.directSales;
  return [
    label,
    row.parcelCount,
    row.parcelGrams / 1000,
    row.parcelSales,
    row.storeGrams / 1000,
    row.storeSales,
    row.directGrams / 1000,
    row.directSales,
    row.otherGrams / 1000,
    sales,
    fee,
    row.shipping,
    sales - fee - row.shipping,
    row.missing,
  ].join(",");
}

export function statsCsv(days: Map<string, DayValues>) {
  const total = { ...EMPTY };
  // 수수료는 화면처럼 기간 전체를 한 번 반올림한 값이 되게, 쌓아 가며 나눠요.
  let paid = 0;
  const lines = [...days.keys()].sort().map((day) => {
    const row = days.get(day)!;
    for (const key of Object.keys(total) as (keyof DayValues)[]) {
      total[key] += row[key];
    }
    const fee = Math.round(total.fee) - paid;
    paid += fee;
    return line(day, row, fee);
  });
  return [HEAD.join(","), ...lines, line("합계", total, paid)]
    .join("\r\n")
    .concat("\r\n");
}
