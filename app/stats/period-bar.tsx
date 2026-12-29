"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { recordDays } from "@/app/stats/actions";
import { PRIMARY } from "@/app/ui";
import { dayLabel, monthOf, shiftDay } from "@/lib/days";
import {
  daysBetween,
  hrefOf,
  monthStart,
  neighbor,
  periodLabel,
  periodOf,
  savedValue,
  unitPeriod,
  type Period,
  type Tab,
} from "@/lib/stats-period";

const TABS: { tab: Tab; name: string }[] = [
  { tab: "day", name: "오늘" },
  { tab: "week", name: "주간" },
  { tab: "month", name: "월간" },
];
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

type Preset = "today" | "yesterday" | "week" | "month" | "last" | "year";
const PRESETS: { kind: Preset; name: string }[] = [
  { kind: "today", name: "오늘" },
  { kind: "yesterday", name: "어제" },
  { kind: "week", name: "최근 7일" },
  { kind: "month", name: "이번 달" },
  { kind: "last", name: "지난달" },
  { kind: "year", name: "올해" },
];

function presetDays(kind: Preset, today: string): [string, string] {
  if (kind === "today") return [today, today];
  if (kind === "yesterday") {
    const day = shiftDay(today, -1);
    return [day, day];
  }
  if (kind === "week") return [shiftDay(today, -6), today];
  if (kind === "month") return [monthStart(today), today];
  if (kind === "last") {
    const end = shiftDay(monthStart(today), -1);
    return [monthStart(end), end];
  }
  return [`${today.slice(0, 4)}-01-01`, today];
}

const shortDay = (day: string, today: string) =>
  `${day.slice(0, 4) === today.slice(0, 4) ? "" : `${day.slice(0, 4)}년 `}${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;

// 통계의 맨 위: 제목, 오늘·주간·월간, 기간(달력)과 앞뒤 이동, 그리고 기간 고르기 창.
// 주소와 브라우저에는 날짜만 담아요 (고객 정보는 넣지 않아요).
export function PeriodBar({
  period,
  today,
}: {
  period: Period;
  today: string;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(period.first);
  const [end, setEnd] = useState<string | null>(period.end);
  const [field, setField] = useState<"start" | "end">("start");
  const [chosen, setChosen] = useState<Preset | null>(null);
  const [view, setView] = useState(period.end.slice(0, 7));
  // 달 → 기록이 있는 날 (읽지 못하면 null)
  const [dots, setDots] = useState<Record<string, string[] | null>>({});

  // 다른 탭에 다녀와도 보던 기간을 그대로 보여 줘요 (브라우저를 닫을 때까지).
  const saved = savedValue(period, today);
  useEffect(() => {
    document.cookie = `stats-period=${saved}; path=/stats; SameSite=Lax`;
  }, [saved]);

  const loaded = view in dots;
  useEffect(() => {
    if (!open || loaded) return;
    recordDays(view)
      .catch(() => null)
      .then((days) => setDots((all) => ({ ...all, [view]: days })));
  }, [open, view, loaded]);

  function openSheet() {
    setStart(period.first);
    setEnd(period.end);
    setView(period.end.slice(0, 7));
    setField("start");
    setChosen(period.range === "year" ? "year" : null);
    // 기록을 새로 적었을 수 있으니 점은 열 때마다 다시 읽어요.
    setDots({});
    setOpen(true);
    ref.current?.showModal();
  }

  function preset(kind: Preset) {
    const [from, to] = presetDays(kind, today);
    setStart(from);
    setEnd(to);
    setView(to.slice(0, 7));
    setField("start");
    setChosen(kind);
  }

  function pickDay(day: string) {
    setChosen(null);
    if (field === "start") {
      setStart(day);
      if (end !== null && end < day) setEnd(null);
      setField("end");
    } else if (day < start) {
      setStart(day);
      setEnd(null);
    } else {
      setEnd(day);
      setField("start");
    }
  }

  // 끝날을 아직 안 골랐으면 하루만 봐요. 1년을 넘으면 마지막 1년만 봐요.
  const last = end ?? start;
  const limit = shiftDay(last, -365);
  const from = start < limit ? limit : start;
  const count = daysBetween(from, last);

  function apply() {
    let next = periodOf({ range: "custom", from, to: last }, today);
    // 1일에는 "이번 달"이, 1월에는 "올해"가 하루·한 달과 날짜가 같아서 누른 버튼을 따라요.
    if (chosen === "year") next = periodOf({ range: "year" }, today);
    if (chosen === "month") next = unitPeriod("month", today, today);
    if (chosen === "last") next = unitPeriod("month", from, today);
    ref.current?.close();
    router.push(hrefOf(next, today));
  }

  // 탭을 바꿀 때: 보던 기간에 오늘이 있으면 오늘 기준, 아니면 그 기간의 끝날 기준
  const anchor =
    period.first <= today && today <= period.last ? today : period.end;
  const previous = neighbor(period, -1, today);
  const next = neighbor(period, 1, today);
  const arrows = period.range !== "year" && period.range !== "custom";

  const month = monthOf(`${view}-01`);
  const lead = new Date(`${month.first}T00:00:00Z`).getUTCDay();
  const length = daysBetween(month.first, shiftDay(month.until, -1));
  const previousMonth = shiftDay(month.first, -1).slice(0, 7);
  const nextMonth = month.until.slice(0, 7);

  return (
    <>
      <header className="flex items-center">
        <h1 className="flex min-h-11 items-center text-title font-bold">
          통계
        </h1>
      </header>

      <nav aria-label="조회 단위" className="flex rounded-xl bg-line p-1">
        {TABS.map(({ tab, name }) => {
          const active = period.range === tab;
          return (
            <Link
              key={tab}
              href={hrefOf(unitPeriod(tab, anchor, today), today)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 flex-1 items-center justify-center rounded-lg ${
                active ? "bg-background font-bold" : "text-sub"
              }`}
            >
              {/* 지난 날을 보고 있으면 "오늘"이 아니에요. */}
              {tab === "day" && active && period.first !== today
                ? "일간"
                : name}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center justify-between">
        {arrows && previous ? (
          <Link
            href={hrefOf(previous, today)}
            aria-label="이전 기간"
            className="flex size-12 shrink-0 items-center justify-center"
          >
            <Icon name="left" />
          </Link>
        ) : (
          <span className="size-12 shrink-0" />
        )}
        <button
          type="button"
          onClick={openSheet}
          aria-label={`기간 바꾸기, 지금 ${periodLabel(period, today)}`}
          className="flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-2 text-strong font-bold"
        >
          {periodLabel(period, today)}
          <Icon name="calendar" className="size-5 shrink-0" />
        </button>
        {arrows ? (
          next ? (
            <Link
              href={hrefOf(next, today)}
              aria-label="다음 기간"
              className="flex size-12 shrink-0 items-center justify-center"
            >
              <Icon name="right" />
            </Link>
          ) : (
            <span
              aria-hidden="true"
              className="flex size-12 shrink-0 items-center justify-center text-disabled-text"
            >
              <Icon name="right" />
            </span>
          )
        ) : (
          <span className="size-12 shrink-0" />
        )}
      </div>

      <dialog
        ref={ref}
        aria-label="기간 선택"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // 어두운 바깥을 누르면 닫아요.
          if (event.target === ref.current) ref.current?.close();
        }}
        className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-xl flex-col overflow-y-auto rounded-t-2xl bg-background text-foreground backdrop:bg-foreground/40 open:flex"
      >
        <div className="flex flex-col gap-3 px-3 pt-3 pb-6">
          <div className="flex items-center justify-between pl-2">
            <h2 className="text-strong font-bold">기간 선택</h2>
            <button
              type="button"
              aria-label="닫기"
              onClick={() => ref.current?.close()}
              className="flex size-11 cursor-pointer items-center justify-center"
            >
              <Icon name="close" className="size-6" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {PRESETS.map(({ kind, name }) => {
              const [a, b] = presetDays(kind, today);
              const active = chosen
                ? chosen === kind
                : start === a && end === b;
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={active}
                  onClick={() => preset(kind)}
                  className={`min-h-11 cursor-pointer rounded-lg border text-small font-semibold ${
                    active
                      ? "border-primary bg-primary-soft text-on-primary-soft"
                      : "border-line-strong"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["start", "시작일", start],
                ["end", "종료일", end],
              ] as const
            ).map(([key, name, value]) => (
              <button
                key={key}
                type="button"
                aria-pressed={field === key}
                onClick={() => setField(key)}
                className={`flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-lg border ${
                  field === key ? "border-2 border-primary" : "border-line"
                }`}
              >
                <span className="text-small text-sub">{name}</span>
                <span className="font-semibold">
                  {value ? shortDay(value, today) : "선택"}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="이전 달"
              onClick={() => setView(previousMonth)}
              className="flex size-11 cursor-pointer items-center justify-center"
            >
              <Icon name="left" className="size-6" />
            </button>
            <p className="text-strong font-bold">{month.label}</p>
            <button
              type="button"
              aria-label="다음 달"
              disabled={nextMonth > today.slice(0, 7)}
              onClick={() => setView(nextMonth)}
              className="flex size-11 cursor-pointer items-center justify-center disabled:cursor-default disabled:text-disabled-text"
            >
              <Icon name="right" className="size-6" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-y-1">
            {WEEK.map((name) => (
              <span key={name} className="text-center text-small text-sub">
                {name}
              </span>
            ))}
            {Array.from({ length: lead }, (_, index) => (
              <span key={`blank-${index}`} />
            ))}
            {Array.from({ length }, (_, index) => {
              const day = `${view}-${String(index + 1).padStart(2, "0")}`;
              const future = day > today;
              const edge = day === start || day === end;
              const inside = end !== null && day > start && day < end;
              const recorded = dots[view]?.includes(day);
              // 시작과 끝 사이는 연보라 띠로 이어요.
              const band =
                end !== null && start !== end
                  ? inside
                    ? "bg-primary-soft"
                    : day === start
                      ? "rounded-l-full bg-primary-soft"
                      : day === end
                        ? "rounded-r-full bg-primary-soft"
                        : ""
                  : "";
              return (
                <button
                  key={day}
                  type="button"
                  disabled={future}
                  aria-pressed={edge || inside}
                  aria-label={`${dayLabel(day, today)}${day === today ? ", 오늘" : ""}${recorded ? ", 기록 있음" : ""}`}
                  onClick={() => pickDay(day)}
                  className={`flex h-12 cursor-pointer items-center justify-center disabled:cursor-default disabled:text-disabled-text ${band}`}
                >
                  <span
                    className={`flex size-11 flex-col items-center justify-center rounded-full text-[length:calc(var(--strong)-1px)] leading-none ${
                      edge
                        ? "bg-primary font-bold text-on-primary"
                        : day === today
                          ? "border border-foreground"
                          : ""
                    }`}
                  >
                    {index + 1}
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 size-1.5 rounded-full ${
                        recorded ? (edge ? "bg-on-primary" : "bg-primary") : ""
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <p aria-live="polite" className="text-center text-small text-sub">
            {start < limit
              ? "1년까지 볼 수 있어 마지막 1년만 보여요"
              : field === "end"
                ? "종료일을 눌러 주세요. 같은 날을 누르면 하루만 봐요"
                : "점은 판 기록이 있는 날이에요"}
          </p>
          {dots[view] === null && (
            <p role="alert" className="text-center text-small text-error">
              기록이 있는 날을 읽지 못했어요.
            </p>
          )}

          <button type="button" onClick={apply} className={PRIMARY}>
            {count === 1
              ? `${shortDay(last, today)} 조회하기`
              : `${count}일간 조회하기`}
          </button>
          {/* 날짜별 택배·매장 기록으로 가는 기존 달력 화면 */}
          <Link
            href="/stats/calendar"
            className="flex min-h-11 items-center justify-center gap-1 text-small font-semibold"
          >
            날짜별 기록 보기
            <Icon name="right" className="size-5" />
          </Link>
        </div>
      </dialog>
    </>
  );
}
