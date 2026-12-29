"use client";

import { useEffect, useState } from "react";
import { Art } from "@/app/berry";
import { Brand } from "@/app/brand";
import { Icon } from "@/app/icons";
import { CoachMark } from "@/app/onboarding/coach-mark";
import { DoneModal } from "@/app/onboarding/done-modal";
import styles from "@/app/onboarding/onboarding.module.css";
import { CARD, CARD_BUTTON, FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import { todayInKorea, dayLabel } from "@/lib/days";

// 로컬 매장 연습. 화면의 값은 모두 지어낸 것이고, 누른 것은 어디에도 저장하지 않아요.
// 진짜 로컬 매장 화면(day-summary, delivery-cards)과 같은 모양이에요.
const STEP_BUTTON =
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong text-xl disabled:opacity-40";
const DASHED =
  "flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong text-sub";
const CHIP = "flex min-h-11 items-center justify-center rounded-lg border px-4";
const PRICE = 15000;

const GUIDES = [
  {
    title: "그날 수확한 양을 적어요",
    text: "수확 옆 ‘적기’를 눌러 보세요.",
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

function Row({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-2">
      <span className="text-sub">{name}</span>
      <span>{value}</span>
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
      <Brand className="-mb-0.5" />
      <h1 className="flex min-h-11 items-center gap-2 text-title font-bold">
        로컬 매장
        <span className="text-small font-normal text-sub">(연습)</span>
      </h1>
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
        {step === 1 && next ? (
          <div className="flex flex-col gap-2 py-2">
            <span className="font-semibold">수확</span>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value="30"
                aria-label="연습 수확량 (kg)"
                className={`${FIELD} min-h-12 min-w-0 flex-1 bg-background`}
              />
              <span>kg</span>
            </div>
            <div className="flex justify-end gap-2">
              <Shape className={`${TEXT_BUTTON} flex items-center`}>취소</Shape>
              <button
                type="button"
                onClick={() => go(2)}
                className={`${PRIMARY} cursor-pointer`}
              >
                저장
              </button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-12 items-center justify-between gap-2">
            <span className="font-semibold">수확</span>
            <span className="flex items-center gap-3">
              {harvest === null ? (
                <span className="text-sub">-</span>
              ) : (
                <strong className="text-title font-bold">{harvest}kg</strong>
              )}
              {step === 1 ? (
                <button
                  type="button"
                  onClick={() => setNext(true)}
                  className={CARD_BUTTON}
                >
                  적기
                </button>
              ) : (
                <Shape className={`${CARD_BUTTON} flex items-center`}>
                  수정
                </Shape>
              )}
            </span>
          </div>
        )}
        <div className="border-y border-line py-1">
          <Row name="택배" value="13kg" />
          <Row name="로컬 매장" value={`${delivery}kg`} />
          <Row name="기타" value="0kg" />
        </div>
        <div className="flex min-h-12 items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-semibold">
            남은 양
            {left !== null && <Art name="harvest" width={56} height={48} />}
          </span>
          {left === null ? (
            <span className="text-sub">-</span>
          ) : (
            <strong className="text-strong font-bold">{left}kg</strong>
          )}
        </div>
        {left !== null && (
          <div
            aria-hidden="true"
            className="mb-2 h-3 overflow-hidden rounded bg-line-strong"
          >
            <div
              className="h-full rounded bg-primary transition-[width] duration-200 motion-reduce:transition-none"
              style={{ width: `${(left / 30) * 100}%` }}
            />
          </div>
        )}
      </div>

      {step === 2 &&
        (next ? (
          // 진짜 "매장 추가" 창과 같은 칸들
          <div
            ref={setTarget}
            className="flex flex-col gap-4 rounded-2xl border border-line bg-background p-5"
          >
            <p className="text-strong">매장 추가</p>
            <label className="flex flex-col gap-1">
              <span className="text-small text-sub">매장 이름</span>
              <input
                readOnly
                value="연습 매장"
                className={`${FIELD} min-h-12 min-w-0`}
              />
            </label>
            <div className="flex flex-col gap-2">
              <p className="text-small text-sub">팩 종류와 가격</p>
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
        <div ref={setTarget} className={`${CARD} flex flex-col gap-2`}>
          <div className="-mb-1 -mt-2 flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-strong">
              <Icon name="store" className="size-5 text-sub" />
              연습 매장
            </p>
            <Shape className={`${CARD_BUTTON} flex items-center`}>수정</Shape>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col items-start">
              <span className="text-strong font-bold">500g</span>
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
              <span className="flex size-12 items-center justify-center text-number font-extrabold">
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
              <span className="text-small text-sub">합계 {delivery}kg</span>
              <span className="text-strong font-bold">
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
          {step === 4 && (
            <button
              type="button"
              onClick={() => setNext(true)}
              className="-mb-2 flex min-h-11 cursor-pointer items-center justify-between gap-2 border-t border-line text-small text-sub"
            >
              회수·할인
              <Icon name="right" className="size-5" />
            </button>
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
            <span className={`${CHIP} flex-1 border-foreground font-semibold`}>
              회수
            </span>
            <span className={`${CHIP} flex-1 border-line-strong`}>할인</span>
          </div>
          <div aria-hidden="true" className="flex">
            <span className={`${CHIP} border-foreground font-semibold`}>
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
          <button
            type="button"
            disabled={back === 0}
            onClick={() => setDone(true)}
            className={`${PRIMARY} cursor-pointer disabled:cursor-default`}
          >
            추가
          </button>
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
