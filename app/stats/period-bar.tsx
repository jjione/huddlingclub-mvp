"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/app/page-header";
import { Fragment, useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { recordDays } from "@/app/stats/actions";
import { StatsHelp } from "@/app/stats/help";
import { UnitPill } from "@/app/stats/unit-pill";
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
  spanLabel,
  unitPeriod,
  type Period,
  type Tab,
} from "@/lib/stats-period";

const TABS: { tab: Tab; name: string }[] = [
  { tab: "day", name: "일간" },
  { tab: "week", name: "주간" },
  { tab: "month", name: "월간" },
];
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

// 오늘·이번 달은 위의 탭에서 볼 수 있어서 여기에는 없어요.
type Preset = "week" | "last" | "year";
const PRESETS: { kind: Preset; name: string }[] = [
  { kind: "week", name: "최근 7일" },
  { kind: "last", name: "지난달" },
  { kind: "year", name: "올해" },
];

function presetDays(kind: Preset, today: string): [string, string] {
  if (kind === "week") return [shiftDay(today, -6), today];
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
  aside,
}: {
  period: Period;
  today: string;
  // 제목 줄 오른쪽 끝 (내려받기)
  aside?: React.ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(period.first);
  const [end, setEnd] = useState<string | null>(period.end);
  const [chosen, setChosen] = useState<Preset | null>(null);
  const [view, setView] = useState(period.end.slice(0, 7));
  // 달 → 기록이 있는 날 (읽지 못하면 null)
  const [dots, setDots] = useState<Record<string, string[] | null>>({});

  // 다른 탭에 다녀와도 보던 기간을 그대로 보여 줘요 (브라우저를 닫을 때까지).
  const saved = savedValue(period, today);
  // 누르자마자 흰 칸이 움직이게, 화면이 바뀌기 전에는 누른 칸을 보여 줘요.
  const [picked, setPicked] = useState<Tab | null>(null);
  const [shownFor, setShownFor] = useState(saved);
  if (shownFor !== saved) {
    setShownFor(saved);
    setPicked(null);
  }
  const unit = picked ?? period.range;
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
    setChosen(kind);
  }

  // 한 번 누르면 하루, 다른 날을 더 누르면 그 사이 기간이에요 (순서는 상관없어요).
  // 기간이 정해진 뒤에 누르면 새로 골라요.
  function pickDay(day: string) {
    setChosen(null);
    if (end !== null) {
      setStart(day);
      setEnd(null);
    } else if (day < start) {
      setStart(day);
      setEnd(start);
    } else {
      setEnd(day);
    }
  }

  // 하루만 눌렀으면 하루만 봐요. 1년을 넘으면 마지막 1년만 봐요.
  const last = end ?? start;
  const limit = shiftDay(last, -365);
  const from = start < limit ? limit : start;

  function apply() {
    let next = periodOf({ range: "custom", from, to: last }, today);
    // 1월에는 "올해"가 하루·한 달과 날짜가 같아서 누른 버튼을 따라요.
    if (chosen === "year") next = periodOf({ range: "year" }, today);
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
      <PageHeader title="통계" help={<StatsHelp />} aside={aside} />

      <nav
        aria-label="조회 단위"
        className="relative flex rounded-xl bg-line p-1"
      >
        <UnitPill index={TABS.findIndex(({ tab }) => tab === unit)} />
        {TABS.map(({ tab, name }) => {
          const active = period.range === tab;
          return (
            <Link
              key={tab}
              href={hrefOf(unitPeriod(tab, anchor, today), today)}
              aria-current={active ? "page" : undefined}
              onClick={() => setPicked(tab)}
              className={`relative flex min-h-12 flex-1 items-center justify-center rounded-lg ${
                unit === tab ? "font-bold" : "text-sub"
              }`}
            >
              {name}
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
          {/* 좁으면 "~" 뒤에서만 줄을 바꿔요. 앞뒤 날짜가 각각 한 덩어리예요. */}
          <span className="text-center">
            {periodLabel(period, today)
              .split(" ~ ")
              .map((part, index, parts) => (
                <Fragment key={part}>
                  {index > 0 && " "}
                  <span className="inline-block">
                    {part}
                    {index < parts.length - 1 && " ~"}
                  </span>
                </Fragment>
              ))}
          </span>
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
        className="sheet-up mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-xl flex-col overflow-y-auto rounded-t-2xl bg-background text-foreground backdrop:bg-foreground/40 open:flex"
      >
        <div className="flex flex-col gap-4 p-5 pb-8">
          <div className="flex items-center justify-between">
            <h2 className="text-strong font-bold">기간 선택</h2>
            <button
              type="button"
              aria-label="닫기"
              onClick={() => ref.current?.close()}
              className="-mr-2 flex size-12 cursor-pointer items-center justify-center rounded-lg"
            >
              <Icon name="close" />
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
                  className={`min-h-12 cursor-pointer rounded-lg border text-small font-semibold whitespace-nowrap ${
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

          <div className="-mx-3 grid grid-cols-7 gap-y-1">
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
              // 시작과 끝 사이는 보랏빛 없는 연회색 띠로 이어요.
              const band =
                end !== null && start !== end
                  ? inside
                    ? "bg-[#ececec]"
                    : day === start
                      ? "rounded-l-full bg-[#ececec]"
                      : day === end
                        ? "rounded-r-full bg-[#ececec]"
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
                        ? "bg-foreground font-bold text-background"
                        : day === today
                          ? "border border-foreground"
                          : ""
                    }`}
                  >
                    {index + 1}
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 size-1.5 rounded-full ${
                        recorded ? (edge ? "bg-background" : "bg-sub") : ""
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          {start < limit && (
            <p role="status" className="text-center text-small text-sub">
              1년까지 볼 수 있어 마지막 1년만 보여요
            </p>
          )}
          {dots[view] === null && (
            <p role="alert" className="text-center text-small text-error">
              기록이 있는 날을 읽지 못했어요.
            </p>
          )}

          <button type="button" onClick={apply} className={PRIMARY}>
            {from === last
              ? shortDay(last, today)
              : spanLabel(from, last, today)}{" "}
            조회하기
          </button>
        </div>
      </dialog>
    </>
  );
}
