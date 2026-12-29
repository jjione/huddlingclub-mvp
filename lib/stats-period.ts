// 통계의 조회 기간 계산. 화면에 적는 기간(first~last)과 실제로 읽는 끝(end)을 나눠요.
// 날짜는 모두 한국 날짜 글자("2026-12-09")이고, 한 주는 일요일부터 토요일까지예요.
import { dayLabel, monthOf, shiftDay } from "./days";

export type Tab = "day" | "week" | "month";
export type Period = {
  range: Tab | "year" | "custom";
  first: string;
  last: string;
  // 오늘 뒤는 아직 없으니 여기까지만 읽어요.
  end: string;
};
export type PeriodQuery = {
  range?: unknown;
  at?: unknown;
  from?: unknown;
  to?: unknown;
};

function isDay(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    shiftDay(value, 0) === value
  );
}

export const weekStart = (day: string) =>
  shiftDay(day, -new Date(`${day}T00:00:00Z`).getUTCDay());
export const monthStart = (day: string) => monthOf(day).first;
export const monthEnd = (day: string) => shiftDay(monthOf(day).until, -1);
export const daysBetween = (first: string, last: string) =>
  Math.round((Date.parse(last) - Date.parse(first)) / 86400000) + 1;

// 그 날이 들어 있는 하루·한 주·한 달
export function unitPeriod(tab: Tab, day: string, today: string): Period {
  const first =
    tab === "day" ? day : tab === "week" ? weekStart(day) : monthStart(day);
  const last =
    tab === "day" ? day : tab === "week" ? shiftDay(first, 6) : monthEnd(day);
  return { range: tab, first, last, end: last < today ? last : today };
}

export function periodOf(query: PeriodQuery, today: string): Period {
  const at = isDay(query.at) && query.at <= today ? query.at : today;
  const range = query.range;
  if (range === "day" || range === "week" || range === "month") {
    return unitPeriod(range, at, today);
  }
  if (range === "last") {
    return unitPeriod("month", shiftDay(monthStart(today), -1), today);
  }
  if (range === "year") {
    const first = `${today.slice(0, 4)}-01-01`;
    return { range, first, last: today, end: today };
  }
  if (range !== "custom") return unitPeriod("month", today, today);

  // 직접: 값이 이상하면 이번 달 1일부터 오늘까지. 너무 긴 기간은 1년으로 줄여요.
  let first =
    isDay(query.from) && query.from <= today ? query.from : monthStart(today);
  let last = isDay(query.to) && query.to <= today ? query.to : today;
  if (last < first) [first, last] = [last, first];
  const limit = shiftDay(last, -365);
  if (first < limit) first = limit;
  // 하루·한 주·한 달과 딱 맞으면 그 탭으로 보여 줘요.
  for (const tab of ["day", "week", "month"] as const) {
    const unit = unitPeriod(tab, first, today);
    if (unit.first === first && unit.end === last) return unit;
  }
  return { range: "custom", first, last, end: last };
}

export function hrefOf(period: Period, today: string) {
  if (period.range === "year") return "/stats?range=year";
  if (period.range === "custom") {
    return `/stats?range=custom&from=${period.first}&to=${period.last}`;
  }
  // 지금이 들어 있는 기간은 날짜를 빼서, 날이 지나도 따라가요.
  const current = period.first <= today && today <= period.last;
  return `/stats?range=${period.range}${current ? "" : `&at=${period.first}`}`;
}

// 다른 탭에 다녀와도 같은 기간이 보이게 담아 두는 값 (날짜만)
export function savedValue(period: Period, today: string) {
  if (period.range === "year") return "year";
  if (period.range === "custom") {
    return `custom.${period.first}.${period.last}`;
  }
  const current = period.first <= today && today <= period.last;
  return current ? period.range : `${period.range}.${period.first}`;
}

export function readSaved(value: string): PeriodQuery {
  const [range, a, b] = value.split(".");
  return range === "custom" ? { range, from: a, to: b } : { range, at: a };
}

// 앞뒤 기간. 아직 오지 않은 기간이면 null이에요.
export function neighbor(period: Period, step: -1 | 1, today: string) {
  const { range } = period;
  if (range === "year" || range === "custom") return null;
  const day =
    step === -1 ? shiftDay(period.first, -1) : shiftDay(period.last, 1);
  return day > today ? null : unitPeriod(range, day, today);
}

const monthDay = (day: string) =>
  `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;

// "12월 1일 ~ 31일", 올해가 아니거나 해가 걸치면 연도도 붙여요.
export function spanLabel(first: string, last: string, today: string) {
  const year = (day: string) => `${day.slice(0, 4)}년 `;
  const thisYear = today.slice(0, 4);
  // 올해를 끼고 해가 바뀌는 한 주는 날짜만으로 알 수 있어서 연도를 빼요 (한 줄에 보이게).
  const newYearWeek =
    daysBetween(first, last) <= 7 &&
    (first.startsWith(thisYear) || last.startsWith(thisYear));
  const sameYear = newYearWeek || first.slice(0, 4) === last.slice(0, 4);
  const head = !newYearWeek && (!sameYear || first.slice(0, 4) !== thisYear);
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${head ? year(first) : ""}${monthDay(first)} ~ ${
    sameMonth
      ? `${Number(last.slice(8, 10))}일`
      : `${sameYear ? "" : year(last)}${monthDay(last)}`
  }`;
}

export function periodLabel(period: Period, today: string) {
  if (period.range === "day") return dayLabel(period.first, today);
  // 월간은 "12월"이면 충분해요. 올해가 아니면 "2025년 12월".
  if (period.range === "month") {
    const year = period.first.slice(0, 4);
    const head = year === today.slice(0, 4) ? "" : `${year}년 `;
    return `${head}${Number(period.first.slice(5, 7))}월`;
  }
  return spanLabel(period.first, period.last, today);
}

export type Bucket = {
  unit: "day" | "week" | "month";
  first: string;
  last: string;
  axis: string;
  title: string;
};

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const short = (day: string) =>
  `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;

// 그래프의 막대 하나씩. 하루 보기에는 그래프가 없어요.
export function bucketsOf(period: Period, today: string): Bucket[] {
  const { range, first, last } = period;
  if (range === "day") return [];
  const length = daysBetween(first, last);
  const unit =
    range === "week" || (range !== "month" && length <= 7)
      ? "day"
      : range === "month" || length <= 92
        ? "week"
        : "month";
  const list: Bucket[] = [];
  for (let start = first; start <= last;) {
    const natural =
      unit === "day"
        ? start
        : unit === "week"
          ? shiftDay(weekStart(start), 6)
          : monthEnd(start);
    const stop = natural < last ? natural : last;
    list.push({
      unit,
      first: start,
      last: stop,
      axis:
        unit === "month"
          ? String(Number(start.slice(5, 7)))
          : range === "week"
            ? WEEKDAYS[new Date(`${start}T00:00:00Z`).getUTCDay()]
            : range === "month"
              ? `${list.length + 1}주`
              : short(start),
      title:
        unit === "day"
          ? dayLabel(start, today)
          : unit === "week"
            ? `${range === "month" ? `${list.length + 1}주 · ` : ""}${spanLabel(start, stop, today)}`
            : `${Number(start.slice(5, 7))}월`,
    });
    start = shiftDay(stop, 1);
  }
  return list;
}
