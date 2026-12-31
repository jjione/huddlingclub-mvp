"use client";

import { useEffect, useState } from "react";
import { Art, Basket } from "@/app/berry";
import { PageHeader } from "@/app/page-header";
import { StoreMark } from "@/app/brand";
import { Icon } from "@/app/icons";
import { CoachMark } from "@/app/onboarding/coach-mark";
import { DoneModal } from "@/app/onboarding/done-modal";
import styles from "@/app/onboarding/onboarding.module.css";
import {
  CARD,
  FIELD,
  PRIMARY,
  SHORT_DIVIDER,
  TEXT_BUTTON,
  CARD_LINK,
  PILL,
  DASHED,
  STEP_BUTTON,
} from "@/app/ui";
import { todayInKorea, dayLabel } from "@/lib/days";

// 로컬 매장 연습. 화면의 값은 모두 지어낸 것이고, 누른 것은 어디에도 저장하지 않아요.
// 진짜 로컬 매장 화면(day-summary, delivery-cards)과 같은 모양이에요.
const CHIP = "flex min-h-12 items-center justify-center rounded-lg border px-4";
const PRICE = 15000;
const RETURNS_HEAD =
  "-my-2 flex min-h-12 w-full items-center justify-between gap-2 text-strong font-semibold";

const GUIDES = [
  {
    title: "그날 수확한 양을 적어요",
    text: "‘수확량 적기’를 눌러 보세요.",
    after: "연습이라 30을 넣어 뒀어요. ‘저장’을 눌러 주세요.",
  },
  {
    title: "매장을 등록해 볼까요?",
    text: "‘+ 매장 추가하기’를 눌러 보세요. 처음 한 번만 하면 돼요.",
    after: "이름과 팩 종류, 가격을 넣어 뒀어요. ‘저장’을 눌러 주세요.",
  },
  {
    title: "보낸 팩 수를 눌러요",
    text: "500g 팩의 +를 두 번 누르면 남은 양이 17kg에서 16kg으로 줄어요.",
    after: "",
  },
  {
    title: "돌아온 팩이 있으면 남겨요",
    text: "‘회수·할인’을 눌러 보세요.",
    after: "+를 눌러 1팩으로 만들고 ‘추가’를 눌러 주세요.",
  },
];

// 지금 누를 차례가 아닌 버튼은 모양만 보여 줘요.
function Shape({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return (
    <span aria-hidden="true" className={`${className} cursor-default`}>
      {children}
    </span>
  );
}

function Cell({
  name,
  value,
  divided = false,
  add = false,
}: {
  name: string;
  value: string;
  divided?: boolean;
  add?: boolean;
}) {
  return (
    <div
      className={`flex min-h-12 flex-col items-center justify-center gap-0.5 py-2 text-center ${divided ? SHORT_DIVIDER : ""}`}
    >
      <span className="flex items-center gap-1 text-small text-sub">
        {name}
        {add && <Icon name="down" className="size-4" />}
      </span>
      <span className={value === "0kg" ? "text-sub" : "font-semibold"}>
        {value}
      </span>
    </div>
  );
}

export function StorePractice({
  onClose,
  onAgain,
}: {
  onClose: () => void;
  onAgain: () => void;
}) {
  const [step, setStep] = useState(1);
  // 단계 안에서 첫 버튼을 눌러 칸이 열렸는지
  const [next, setNext] = useState(false);
  const [packs, setPacks] = useState(0);
  const [back, setBack] = useState(0);
  const [done, setDone] = useState(false);
  const [target, setTarget] = useState<HTMLElement | null>(null);

  // 두 팩을 누른 결과를 잠깐 보여 주고 다음 단계로
  useEffect(() => {
    if (step !== 3 || packs < 2) return;
    const timer = setTimeout(() => setStep(4), 1400);
    return () => clearTimeout(timer);
  }, [step, packs]);

  function go(to: number) {
    setNext(false);
    setStep(to);
  }

  const harvest = step > 1 ? 30 : null;
  const delivery = packs * 0.5;
  const left = harvest === null ? null : harvest - 13 - delivery;
  const today = todayInKorea();
  const { title, text, after } = GUIDES[step - 1];

  return (
    // 아래를 비워 둬야 말풍선 자리를 만들 수 있게 화면을 올릴 수 있어요.
    <div data-practice-board className="flex flex-col gap-3 pb-[60vh]">
      <PageHeader
        title={
          <>
            로컬 매장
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
      />
      <div aria-hidden="true" className="flex items-center justify-between">
        <span className="flex size-12 items-center justify-center">
          <Icon name="left" />
        </span>
        <span className="flex items-center gap-2 text-strong font-bold">
          {dayLabel(today, today)}
          <Icon name="calendar" className="size-5" />
        </span>
        <span className="flex size-12 items-center justify-center text-disabled-text">
          <Icon name="right" />
        </span>
      </div>

      <div
        ref={step === 1 ? setTarget : undefined}
        className="flex flex-col rounded-xl border border-line bg-background px-4 py-2"
      >
        <div className="flex items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center gap-x-1">
              {step === 1 && next ? (
                <>
                  <span className="text-sub">수확</span>
                  <input
                    readOnly
                    value="30"
                    aria-label="연습 수확량 (kg)"
                    className="h-11 w-14 rounded-lg border border-line-strong bg-background text-center font-bold"
                  />
                  <span className="text-sub">kg</span>
                  <button
                    type="button"
                    onClick={() => go(2)}
                    className="min-h-11 cursor-pointer px-1.5 text-small font-bold text-primary"
                  >
                    저장
                  </button>
                  <Shape className="flex min-h-11 items-center px-1.5 text-small text-sub">
                    취소
                  </Shape>
                </>
              ) : harvest === null ? (
                <>
                  <button
                    type="button"
                    onClick={() => setNext(true)}
                    className="my-0.5 min-h-12 cursor-pointer rounded-lg border border-line-strong bg-background px-3 text-small"
                  >
                    수확량 적기
                  </button>
                </>
              ) : (
                <>
                  <span className="text-sub">
                    수확{" "}
                    <strong className="font-bold text-foreground">
                      {harvest}kg
                    </strong>{" "}
                    중
                  </span>
                  <Shape className="flex min-h-11 min-w-11 items-center px-1.5 text-small text-sub">
                    <span className="rounded-full border border-line-strong px-2.5 py-1.5">
                      수정
                    </span>
                  </Shape>
                </>
              )}
            </div>
            {left !== null && (
              <p className="text-primary">
                <strong className="text-number leading-tight font-extrabold">
                  {left}
                  <span className="text-strong font-semibold text-foreground">
                    kg
                  </span>
                </strong>{" "}
                <span className="whitespace-nowrap text-strong font-bold text-foreground">
                  남음
                </span>
              </p>
            )}
          </div>
          {/* 진짜 화면처럼 적는 동안에는 바구니를 숨겨, "저장·취소"가 한 줄에 들어가요. */}
          {!(step === 1 && next) && (
            <span className="flex mr-2 h-[4.5rem] w-[6.5rem] shrink-0 translate-y-0.5 items-center justify-center">
              <Basket grams={left === null ? null : left * 1000} />
            </span>
          )}
        </div>
        {left === null ? (
          <div className="h-2" />
        ) : (
          <div
            aria-hidden="true"
            className="my-2 h-1 overflow-hidden rounded-full bg-line-strong"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-200 motion-reduce:transition-none"
              style={{ width: `${(left / 30) * 100}%` }}
            />
          </div>
        )}
        <div className="grid grid-cols-3 border-t border-line pt-2">
          <Cell name="택배" value="13kg" />
          <Cell divided name="로컬" value={`${delivery}kg`} />
          <Cell divided add name="기타" value="0kg" />
        </div>
      </div>

      {step === 2 &&
        (next ? (
          // 진짜 "매장 추가" 창과 같은 칸들
          <div
            ref={setTarget}
            className="flex flex-col gap-4 rounded-2xl border border-line bg-background p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-strong font-bold">매장 추가</p>
              <Shape className="-mr-2 flex size-12 items-center justify-center">
                <Icon name="close" />
              </Shape>
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-small text-sub">매장 이름</span>
              <input
                readOnly
                value="연습 매장"
                className={`${FIELD} min-h-12 min-w-0`}
              />
            </label>
            <div className="flex flex-col gap-2">
              <p className="text-small text-sub">
                팩 종류 (나중에도 적을 수 있어요)
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value="500"
                  aria-label="연습 팩 무게"
                  className={`${FIELD} min-h-12 min-w-0 flex-1`}
                />
                <span>g</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={PRICE.toLocaleString("ko-KR")}
                  aria-label="연습 팩 하나 가격"
                  className={`${FIELD} min-h-12 min-w-0 flex-1 text-right`}
                />
                <span>원</span>
              </div>
              <Shape className={`${DASHED} min-h-12`}>
                <Icon name="plus" className="size-5" />팩 종류 추가
              </Shape>
            </div>
            <div className="flex justify-end gap-2">
              <Shape className={`${TEXT_BUTTON} flex items-center`}>취소</Shape>
              <button
                type="button"
                onClick={() => go(3)}
                className={`${PRIMARY} cursor-pointer`}
              >
                저장
              </button>
            </div>
          </div>
        ) : (
          <button
            ref={setTarget}
            type="button"
            onClick={() => setNext(true)}
            className={`${DASHED} dashed-box min-h-14 bg-background`}
          >
            <Icon name="plus" className="size-5" />
            매장 추가하기
          </button>
        ))}

      {step >= 3 && !(step === 4 && next) && (
        <div aria-hidden="true" className="flex flex-wrap gap-1.5">
          <span className="flex min-h-12 items-center rounded-full border border-primary bg-primary-soft px-3.5 font-semibold text-on-primary-soft">
            연습 매장
          </span>
          <span className="dashed-pill flex min-h-12 items-center gap-1 rounded-full px-3 text-sub">
            <Icon name="plus" className="size-5" />
            매장
          </span>
        </div>
      )}

      {step >= 3 && !(step === 4 && next) && (
        <div
          ref={step === 3 ? setTarget : undefined}
          className={`${CARD} flex flex-col gap-2`}
        >
          <div className="-mb-1 -mt-2 flex items-center justify-between gap-2">
            <p className="flex items-center gap-[8px] text-strong font-semibold">
              <StoreMark />
              연습 매장
            </p>
            <Shape className={`${CARD_LINK} flex items-center`}>
              <span className={PILL}>수정</span>
            </Shape>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col items-start">
              <span className="text-strong">500g</span>
              <span className="text-small text-sub">
                × {PRICE.toLocaleString("ko-KR")}원
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label="연습 500g 팩 줄이기"
                disabled={step !== 3 || packs === 0}
                onClick={() => setPacks(packs - 1)}
                className={STEP_BUTTON}
              >
                <Icon name="minus" />
              </button>
              <span className="flex size-12 items-center justify-center text-number font-semibold">
                {packs}
              </span>
              <button
                type="button"
                aria-label="연습 500g 팩 늘리기"
                disabled={step !== 3 || packs >= 2}
                onClick={() => setPacks(packs + 1)}
                className={STEP_BUTTON}
              >
                <Icon name="plus" />
              </button>
            </div>
          </div>
          {packs > 0 && (
            <p className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
              <span className="text-small text-sub">납품 {delivery}kg</span>
              <span className="font-semibold">
                {(packs * PRICE).toLocaleString("ko-KR")}원
              </span>
            </p>
          )}
          {/* 택배 연습의 "확인 완료"와 같은 표시예요. */}
          {step === 3 && packs === 2 && (
            <p
              role="status"
              className="flex items-center gap-2 text-small font-semibold text-[#18794e]"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={`${styles.pop} size-6`}
              >
                <circle cx="12" cy="12" r="11" fill="#18794E" />
                <path
                  d="m7 12.5 3.5 3.5L17 9"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              남은 양이 16kg이 됐어요
            </p>
          )}
        </div>
      )}

      {step >= 3 && !(step === 4 && next) && (
        <div
          ref={step === 4 ? setTarget : undefined}
          className={`${CARD} flex flex-col`}
        >
          {step === 4 ? (
            <button
              type="button"
              onClick={() => setNext(true)}
              className={`${RETURNS_HEAD} cursor-pointer`}
            >
              <span className="flex items-center gap-[8px]">
                <span className="flex w-[30px] justify-center">
                  <Icon name="returns" />
                </span>
                회수·할인
              </span>
              <Icon name="right" className="-mr-1 size-5 text-sub" />
            </button>
          ) : (
            <Shape className={RETURNS_HEAD}>
              <span className="flex items-center gap-[8px]">
                <span className="flex w-[30px] justify-center">
                  <Icon name="returns" />
                </span>
                회수·할인
              </span>
              <Icon name="right" className="-mr-1 size-5 text-sub" />
            </Shape>
          )}
        </div>
      )}

      {step === 4 && next && (
        // 진짜 "회수·할인" 창과 같은 칸들
        <div
          ref={setTarget}
          className={`${CARD} flex flex-col gap-3 bg-background`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold">연습 매장</p>
            <Shape className="flex size-11 items-center justify-center">
              <Icon name="close" className="size-6" />
            </Shape>
          </div>
          <div aria-hidden="true" className="flex gap-2">
            <span
              className={`${CHIP} flex-1 border-primary bg-primary-soft text-on-primary-soft font-semibold`}
            >
              회수
            </span>
            <span className={`${CHIP} flex-1 border-line-strong bg-background`}>
              할인
            </span>
          </div>
          <div aria-hidden="true" className="flex">
            <span
              className={`${CHIP} border-primary bg-primary-soft text-on-primary-soft font-semibold`}
            >
              500g
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>팩 수</span>
            <span className="flex items-center gap-2">
              <button
                type="button"
                aria-label="연습 회수 팩 줄이기"
                disabled={back === 0}
                onClick={() => setBack(0)}
                className={STEP_BUTTON}
              >
                <Icon name="minus" />
              </button>
              <span className="w-12 text-center text-number font-extrabold">
                {back}
              </span>
              <button
                type="button"
                aria-label="연습 회수 팩 늘리기"
                disabled={back >= 1}
                onClick={() => setBack(1)}
                className={STEP_BUTTON}
              >
                <Icon name="plus" />
              </button>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={PRICE.toLocaleString("ko-KR")}
              aria-label="연습 원래 가격"
              className={`${FIELD} min-h-12 w-0 min-w-0 flex-1 text-right`}
            />
            <span>원짜리</span>
          </div>
          <button
            type="button"
            disabled={back === 0}
            onClick={() => setDone(true)}
            className={`${PRIMARY} cursor-pointer disabled:cursor-default`}
          >
            추가
          </button>
          <Shape className={`${TEXT_BUTTON} flex items-center justify-center`}>
            완료
          </Shape>
        </div>
      )}

      {step >= 3 && !(step === 4 && next) && (
        <div
          aria-hidden="true"
          className="flex flex-col gap-1 rounded-xl border border-line bg-background px-4 py-3"
        >
          <p className="flex items-center justify-between gap-2">
            <span className="text-strong font-bold">
              {Number(today.slice(5, 7))}월 전체 합계
            </span>
            <span className="text-sub">
              <Icon name="down" />
            </span>
          </p>
          <p className="flex justify-between gap-2">
            <span>수확</span>
            <span>30kg</span>
          </p>
          <p className="flex justify-between gap-2">
            <span>납품</span>
            <span>{delivery}kg</span>
          </p>
          <p className="flex justify-between gap-2">
            <span>회수</span>
            <span>0kg</span>
          </p>
        </div>
      )}

      {done ? (
        <DoneModal
          title="로컬 매장 연습 완료!"
          text="이제 내 매장에 낸 팩 수를 적어 보세요."
          note="연습 내용은 저장되지 않았어요."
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
            name: "로컬 매장 연습",
            icon: <Art name="harvest" width={36} height={31} />,
            total: GUIDES.length,
            title,
            text: next ? after : text,
          }}
        />
      )}
    </div>
  );
}
