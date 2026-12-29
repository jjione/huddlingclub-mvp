// 통계에서 "안 적은 곳"이나 "›"를 눌러 갔다가 돌아올 때, 보던 기간을 기억해요.
// 주소에는 날짜만 담아요: back=2026-11-01.2026-12-23

const BACK = /^(\d{4}-\d{2}-\d{2})\.(\d{4}-\d{2}-\d{2})$/;

// 직접 고른 기간일 때만 붙여요. 버튼(이번 달 등)으로 고른 기간은 붙이지 않아요.
export function backParam(range: string, first: string, last: string) {
  return range === "custom" ? `&back=${first}.${last}` : "";
}

// 다음 화면으로 넘어갈 때 그대로 이어 붙일 것. 모양이 다르면 버려요.
export function keepBack(back: unknown) {
  return typeof back === "string" && BACK.test(back) ? `&back=${back}` : "";
}

// 돌아갈 통계 주소
export function statsHref(back: unknown) {
  const match = typeof back === "string" ? BACK.exec(back) : null;
  return match
    ? `/stats?range=custom&from=${match[1]}&to=${match[2]}`
    : "/stats";
}
