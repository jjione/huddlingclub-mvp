"use client";

import { useEffect, useState } from "react";
import { Art } from "@/app/berry";
import { Icon } from "@/app/icons";
import { CoachMark } from "@/app/onboarding/coach-mark";
import { DoneModal } from "@/app/onboarding/done-modal";
import styles from "@/app/onboarding/onboarding.module.css";
import { PageHeader } from "@/app/page-header";
import { GROUP, GroupTitle, Row } from "@/app/stats/rows";
import { UnitPill } from "@/app/stats/unit-pill";
import { PRIMARY, TEXT_BUTTON } from "@/app/ui";
import { dayLabel, shiftDay, todayInKorea } from "@/lib/days";

// 통계 연습. 화면의 값은 모두 지어낸 것이고, 파일도 받지 않아요.
// 진짜 통계 화면(period-bar, shipment-card)과 같은 모양이에요.
const TABS = ["일간", "주간", "월간"];
const PRESETS = ["최근 7일", "지난달", "올해"];
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const DOWNLOAD = "flex items-center gap-1 text-small text-sub";

// 택배 연습처럼 눌러야 할 것은 보라색 굵은 글씨로 적어요.
const Strong = ({ children }: { children: React.ReactNode }) => (
  <b className={styles.strong}>{children}</b>
);

const GUIDES = [
  {
    title: "보고 싶은 단위를 골라요",
    text: (
      <>
        <Strong>‘월간’</Strong>을 눌러 보세요.
      </>
    ),
    after: (
      <>
        <Strong>이번 달 것</Strong>이 모여 보여요.
      </>
    ),
  },
  {
    title: "원하는 기간도 고를 수 있어요",
    text: (
      <>
        날짜 옆 <Strong>달력</Strong>을 눌러 보세요.
      </>
    ),
    after: (
      <>
        <Strong>‘최근 7일’</Strong>을 눌러 보세요.
      </>
    ),
  },
  {
    title: "자세한 내용도 볼 수 있어요",
    text: (
      <>
        <Strong>‘로컬 매장’</Strong> 줄을 눌러 보세요.
      </>
    ),
    after: (
      <>
        <Strong>매장과 팩별</Strong>로 나간 양이 보여요.
      </>
    ),
  },
  {
    title: "파일로 받을 수 있어요",
    text: (
      <>
        <Strong>‘내려받기’</Strong>를 눌러 보세요. 지금 보는 기간이 담겨요.
      </>
    ),
    after: null,
  },
];
// 2단계에서 "최근 7일"을 누른 뒤
const PICKED = (
  <>
    <Strong>‘조회하기’</Strong>를 눌러 주세요.
  </>
);

export function StatsPractice({
  onClose,
  onAgain,
}: {
  onClose: () => void;
  onAgain: () => void;
}) {
  const [step, setStep] = useState(1);
  // 단계 안에서 첫 버튼을 눌렀는지 (월간 고름, 달력 열림, 줄 펼침)
  const [next, setNext] = useState(false);
  // 달력에서 "최근 7일"을 눌렀는지
  const [week, setWeek] = useState(false);
  const [done, setDone] = useState(false);
  const [target, setTarget] = useState<HTMLElement | null>(null);

  // 누른 결과(월간, 펼친 내용)를 잠깐 보여 주고 다음 단계로
  useEffect(() => {
    if ((step !== 1 && step !== 3) || !next) return;
    const timer = setTimeout(() => {
      setNext(false);
      setStep(step + 1);
    }, 1800);
    return () => clearTimeout(timer);
  }, [step, next]);

  function go(to: number) {
    setNext(false);
    setStep(to);
  }

  const today = todayInKorea();
  const month = Number(today.slice(5, 7));
  const from = shiftDay(today, -6);
  // 달력은 "최근 7일"이 다 들어가는 주(일요일)부터 오늘까지만 보여 줘요.
  const first = shiftDay(from, -new Date(`${from}T00:00:00Z`).getUTCDay());
  const days: string[] = [];
  for (let day = first; day <= today; day = shiftDay(day, 1)) days.push(day);
  const monthly = step === 2 || (step === 1 && next);
  const toMonth = Number(today.slice(5, 7));
  const fromMonth = Number(from.slice(5, 7));
  const span = `${fromMonth}월 ${Number(from.slice(8))}일~${fromMonth === toMonth ? "" : `${toMonth}월 `}${Number(today.slice(8))}일`;
  const period =
    step >= 3 ? span : monthly ? `${month}월` : dayLabel(today, today);
  // 기간을 바꾸면 무엇이 달라지는지 보이게, 일간·월간·최근 7일의 숫자를 다르게 둬요.
  const shown =
    step >= 3
      ? { total: "36kg", parcel: "30kg", store: "6kg", packs: "500g × 12팩" }
      : monthly
        ? {
            total: "120kg",
            parcel: "100kg",
            store: "20kg",
            packs: "500g × 40팩",
          }
        : { total: "6kg", parcel: "5kg", store: "1kg", packs: "500g × 2팩" };
  const picking = step === 2 && next;
  const { title, text, after } = GUIDES[step - 1];

  return (
    // 아래를 비워 둬야 말풍선 자리를 만들 수 있게 화면을 올릴 수 있어요.
    <div data-practice-board className="flex flex-col gap-3 pb-[60vh]">
      <PageHeader
        title={
          <>
            통계
            <span className="text-small font-normal text-sub">(연습)</span>
          </>
        }
        help={
          <span
            aria-hidden="true"
            className="-mr-2.5 flex size-11 items-center justify-center text-sub"
          >
            <Icon name="help" className="size-6" />
          </span>
        }
        aside={
          step === 4 ? (
            <button
              ref={setTarget}
              type="button"
              onClick={() => setDone(true)}
              className={`${TEXT_BUTTON} ${DOWNLOAD}`}
            >
              내려받기
              <Icon name="download" className="size-4" />
            </button>
          ) : (
            <span aria-hidden="true" className={`${TEXT_BUTTON} ${DOWNLOAD}`}>
              내려받기
              <Icon name="download" className="size-4" />
            </span>
          )
        }
      />

      <div
        ref={step === 1 ? setTarget : undefined}
        className="relative flex rounded-xl bg-line p-1"
      >
        <UnitPill index={step > 2 ? -1 : monthly ? 2 : 0} />
        {TABS.map((name) => {
          const active = name === (monthly || step > 2 ? "월간" : "일간");
          const look = `relative flex min-h-12 flex-1 items-center justify-center rounded-lg ${
            step < 3 && active ? "font-bold" : "text-sub"
          }`;
          return step === 1 && !next && name === "월간" ? (
            <button
              key={name}
              type="button"
              onClick={() => setNext(true)}
              className={`${look} cursor-pointer`}
            >
              {name}
            </button>
          ) : (
            <span key={name} aria-hidden="true" className={look}>
              {name}
            </span>
          );
        })}
      </div>

      <div className="flex items-center justify-between">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center"
        >
          {step < 3 && <Icon name="left" />}
        </span>
        {step === 2 && !next ? (
          <button
            ref={setTarget}
            type="button"
            onClick={() => setNext(true)}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-background px-2 text-strong font-bold"
          >
            {period}
            <Icon name="calendar" className="size-5" />
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="flex min-h-11 items-center gap-2 text-strong font-bold"
          >
            {period}
            <Icon name="calendar" className="size-5" />
          </span>
        )}
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center text-disabled-text"
        >
          {step < 3 && <Icon name="right" />}
        </span>
      </div>

      {picking && (
        // 진짜 "기간 선택" 창과 같은 칸들
        <div
          ref={setTarget}
          className="flex flex-col gap-2 rounded-2xl border border-line bg-background px-5 py-2"
        >
          <p className="text-strong font-bold">기간 선택</p>
          <div className="grid grid-cols-3 gap-2">
            {PRESETS.map((name) => {
              const look = `flex min-h-12 items-center justify-center rounded-lg border text-small font-semibold whitespace-nowrap ${
                week && name === "최근 7일"
                  ? "border-primary bg-primary-soft text-on-primary-soft"
                  : "border-line-strong"
              }`;
              return name === "최근 7일" ? (
                <button
                  key={name}
                  type="button"
                  aria-pressed={week}
                  onClick={() => setWeek(true)}
                  className={`${look} cursor-pointer`}
                >
                  {name}
                </button>
              ) : (
                <span key={name} aria-hidden="true" className={look}>
                  {name}
                </span>
              );
            })}
          </div>
          <div aria-hidden="true" className="-mx-4 grid grid-cols-7 gap-y-1">
            {WEEK.map((name) => (
              <span key={name} className="text-center text-small text-sub">
                {name}
              </span>
            ))}
            {days.map((day) => {
              // 동그라미와 회색 띠는 진짜 "기간 선택" 달력(period-bar)과 같은 모양이에요.
              const edge = week && (day === from || day === today);
              const band = !week
                ? ""
                : day === from
                  ? "rounded-l-full bg-[#ececec]"
                  : day === today
                    ? "rounded-r-full bg-[#ececec]"
                    : day > from && day < today
                      ? "bg-[#ececec]"
                      : "";
              return (
                <span
                  key={day}
                  className={`flex h-11 items-center justify-center ${band}`}
                >
                  <span
                    className={`flex size-11 items-center justify-center rounded-full text-[length:calc(var(--strong)-1px)] leading-none ${
                      edge
                        ? "bg-foreground font-bold text-background"
                        : day === today
                          ? "border border-foreground"
                          : ""
                    }`}
                  >
                    {Number(day.slice(8))}
                  </span>
                </span>
              );
            })}
          </div>
          <button
            type="button"
            disabled={!week}
            onClick={() => go(3)}
            className={`${PRIMARY} cursor-pointer`}
          >
            조회하기
          </button>
        </div>
      )}

      {!picking && (
        <div
          ref={step === 3 ? setTarget : undefined}
          onClick={(event) => {
            const line = (event.target as Element).closest("summary");
            if (step === 3 && line) setNext(true);
            else if (line) event.preventDefault();
          }}
          className={GROUP}
        >
          <GroupTitle name="출고량" value={shown.total} />
          <ul className="flex flex-col">
            <Row icon="box" name="택배" value={shown.parcel} lines={[]} />
            <Row
              icon="store"
              name="로컬 매장"
              value={shown.store}
              lines={[
                {
                  name: "연습 매장",
                  value: shown.store,
                  details: [[shown.packs, shown.store]],
                  store: true,
                },
              ]}
            />
          </ul>
        </div>
      )}

      {done ? (
        <DoneModal
          title="통계 연습 완료!"
          text="이제 내 기록을 기간별로 확인해 보세요."
          note="연습이라 파일은 받지 않았어요."
          action="시작하기"
          onStart={onClose}
          onAgain={onAgain}
        />
      ) : (
        <CoachMark
          step={step}
          next={next}
          target={target}
          onSkip={onClose}
          guide={{
            name: "통계 연습",
            icon: <Art name="cluster" width={32} height={32} />,
            total: GUIDES.length,
            title,
            text: week && step === 2 ? PICKED : next && after ? after : text,
          }}
        />
      )}
    </div>
  );
}
