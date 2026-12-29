// 날짜는 한국 시간으로 나눠요. "2026-12-09" 모양이에요.
const koreanDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInKorea() {
  return koreanDay.format(new Date());
}

// 날짜 글자만 계산할 때는 시간대의 영향이 없게 UTC로 다뤄요.
export function shiftDay(day: string, amount: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

// 주소창의 값이 실제 날짜이고 오늘보다 뒤가 아닐 때만 써요.
export function readDay(value: string | string[] | undefined, today: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return today;
  }
  const real = !Number.isNaN(Date.parse(value)) && shiftDay(value, 0) === value;
  return real && value < today ? value : today;
}

// 올해가 아니면 연도도 보여 줘요.
export function dayLabel(day: string, today: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "UTC",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date(`${day}T00:00:00Z`));
}

// 그 날이 속한 달의 첫날, 다음 달 첫날, "2026년 12월"
export function monthOf(day: string) {
  const first = `${day.slice(0, 7)}-01`;
  const next = new Date(`${first}T00:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  return {
    first,
    until: next.toISOString().slice(0, 10),
    label: `${day.slice(0, 4)}년 ${Number(day.slice(5, 7))}월`,
  };
}

// 시각(예: 보낸 시각)이 한국 시간으로 어느 날인지 "2026-12-09"로 돌려줘요.
export function dayInKorea(iso: string) {
  return koreanDay.format(new Date(iso));
}

// 기간 버튼(이번 달·지난달·올해)이 가리키는 첫날과 끝날.
export function presetPeriod(kind: "month" | "last" | "year", today: string) {
  const monthStart = `${today.slice(0, 7)}-01`;
  if (kind === "month") return { first: monthStart, last: today };
  if (kind === "year")
    return { first: `${today.slice(0, 4)}-01-01`, last: today };
  const last = shiftDay(monthStart, -1);
  return { first: `${last.slice(0, 7)}-01`, last };
}
