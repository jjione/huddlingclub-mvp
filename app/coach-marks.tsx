"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { CARD, PRIMARY, STEP_BUTTON, TEXT_BUTTON } from "@/app/ui";

// 처음 들어온 사람에게 눌러야 할 곳을 하나씩 밝혀 주는 안내예요 (코치마크).
// 봤는지는 이 휴대폰에만 기억해요. 고객 정보는 담지 않아요.
// target은 화면의 data-coach 값이에요. 화면에 없는 대상의 단계는 건너뛰어요.
type Step = { target: string; text: string };

const GUIDES: Record<"parcel" | "delivery", Step[]> = {
  parcel: [
    { target: "paste", text: "받은 문자를 그대로 붙여넣어 주세요." },
    { target: "add", text: "여기를 누르면 깔끔하게 정리돼요." },
    { target: "history", text: "보낸 주문은 여기에 차곡차곡 모여요." },
  ],
  delivery: [
    { target: "harvest", text: "오늘 수확한 양은 여기에 적어요." },
    { target: "store", text: "여기를 눌러 매장 카드를 만들어요." },
    { target: "count", text: "납품한 팩 수는 +로 적어요." },
    { target: "leftover", text: "회수하거나 할인한 팩도 기록할 수 있어요." },
  ],
};

const GAP = 6; // 밝은 칸이 대상보다 살짝 넓게
const ARROW = 140; // 화살표가 이보다 길어지지 않게

type Box = { top: number; left: number; width: number; height: number };

const find = (target: string) =>
  document.querySelector(`[data-coach="${target}"]`);

// 대상이 화면 아래쪽에 있으면 위(HIGH)로 끌어올려, 설명 글 자리를 비워 둬요.
const HIGH = 100;
const isLow = (element: Element) =>
  element.getBoundingClientRect().bottom + window.scrollY >
  window.innerHeight * 0.4;

function seen(key: string) {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return true; // 기억할 수 없으면 매번 뜨지 않게 아예 안 보여요.
  }
}

// 안내용 예시 카드: 눌러도 아무것도 저장하지 않고, 안내를 닫으면 사라져요.
function SampleStore() {
  const stepper = `${STEP_BUTTON} flex items-center justify-center`;
  return (
    <div aria-hidden="true" className={`${CARD} flex flex-col gap-2`}>
      <p className="flex min-h-11 items-center gap-2 text-strong">
        <Icon name="store" className="size-5 text-sub" />
        예시 매장
      </p>
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-strong">300g</span>
          <span className="text-small text-sub">× 15,000원</span>
        </div>
        <div data-coach="count" className="flex items-center gap-2">
          <span className={stepper}>−</span>
          <span className="w-12 text-center text-title font-bold">10</span>
          <span className={stepper}>+</span>
        </div>
      </div>
      <p
        data-coach="leftover"
        className="flex min-h-11 items-center justify-between border-t border-line text-small"
      >
        <span className="text-sub">회수·할인</span>
        <span>적기 ›</span>
      </p>
    </div>
  );
}

export function CoachMarks({ id }: { id: keyof typeof GUIDES }) {
  const KEY = `coach-${id}-seen`;
  const [steps, setSteps] = useState<Step[]>([]);
  // null은 아직 정하기 전이에요.
  const [sample, setSample] = useState<boolean | null>(null);
  const [closed, setClosed] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  // 모든 단계의 대상 중 가장 낮은 곳. 설명 글을 늘 같은 자리에 두려고 재요.
  const [low, setLow] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);

  // 처음이라 매장 카드가 없으면, 안내하는 동안만 예시 카드를 띄워요.
  useEffect(() => {
    if (seen(KEY)) return;
    const frame = requestAnimationFrame(() => {
      const needed = id === "delivery" && !find("count");
      // 한 번만 정해요. 다시 실행되면 예시 카드를 진짜 카드로 착각할 수 있어요.
      setSample((now) => now ?? needed);
    });
    return () => cancelAnimationFrame(frame);
  }, [id, KEY]);

  // 예시 카드가 화면에 그려진 다음에 단계를 세요.
  useEffect(() => {
    if (sample === null || seen(KEY)) return;
    const frame = requestAnimationFrame(() => {
      const present = GUIDES[id].filter((item) => find(item.target));
      if (present.length === 0) return;
      setSteps(present);
      setStep(0);
    });
    return () => cancelAnimationFrame(frame);
  }, [id, KEY, sample]);

  useEffect(() => {
    if (step === null) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    const measure = () => {
      const target = find(steps[step].target);
      if (!target) return;
      const { top, left, width, height } = target.getBoundingClientRect();
      setBox({ top, left, width, height });
      setLow(
        Math.max(
          ...steps.map((item) => {
            const element = find(item.target);
            if (!element) return 0;
            const rect = element.getBoundingClientRect();
            return isLow(element)
              ? HIGH + rect.height
              : rect.bottom + window.scrollY;
          }),
        ),
      );
    };
    const frame = requestAnimationFrame(() => {
      const target = find(steps[step].target);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, isLow(target) ? top - HIGH : 0);
      }
      measure();
    });
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step, steps]);

  const example = sample && !closed ? <SampleStore /> : null;
  if (step === null) return example;

  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // 저장하지 못해도 안내는 닫아요.
    }
    setStep(null);
    setClosed(true);
    window.scrollTo(0, 0);
  };
  const last = step === steps.length - 1;

  // 글 위에서 밝은 칸 아래까지 부드럽게 휘는 선 화살표
  const centerX = typeof window === "undefined" ? 0 : window.innerWidth / 2;
  const endY = box ? box.top + box.height + GAP + 10 : 0;
  // 설명 글은 모든 단계에서 같은 자리: 화면 가운데쯤, 가장 낮은 대상보다는 아래.
  const guideTop = box
    ? Math.max(Math.round(window.innerHeight * 0.45), low + GAP + 66)
    : 0;
  const endX = box ? box.left + box.width / 2 : 0;
  // 대상이 멀면 화살표를 글까지 다 긋지 않고 대상 쪽에 짧게 그려요.
  const reach = guideTop - 12 - endY;
  const ratio = reach > ARROW ? ARROW / reach : 1;
  const startY = endY + reach * ratio;
  const startX = endX + (centerX - endX) * ratio;
  const midY = (startY + endY) / 2;

  return (
    <>
      {example}
      <dialog
        ref={dialog}
        aria-label="처음 사용 안내"
        data-coach-open
        onCancel={close}
        // 안내 글만 손글씨처럼 부드러운 글꼴(고운돋움)을 써서 앱 화면보다 부드럽게 보여요.
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 font-[Gowun_Dodum,var(--font-sans)] text-background backdrop:bg-transparent"
      >
        {/* App Router에서는 이 링크가 한 번만 올라가요 (pages 폴더용 경고). */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          precedence="default"
          href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap"
        />
        {box && (
          <>
            {/* 건너뛰기는 늘 오른쪽 위. 밝은 칸이 거기 있으면 가리지 않게 탭 바 위로 내려요. */}
            <button
              type="button"
              onClick={close}
              className={`${TEXT_BUTTON} fixed right-5 z-10 font-normal ${box.top < 70 && box.left + box.width > window.innerWidth - 120 ? "top-20" : "top-4"} ${last ? "hidden" : ""}`}
            >
              건너뛰기
            </button>
            {/* 순서 점은 왼쪽 위, 건너뛰기와 같은 높이 */}
            <p
              aria-label={`${steps.length}단계 중 ${step + 1}단계`}
              className="fixed left-5 top-4 z-10 flex h-11 items-center gap-1.5"
            >
              {steps.map(({ target }, index) => (
                <span
                  key={target}
                  className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${index === step ? "w-5 bg-background" : "w-1.5 bg-background/40"}`}
                />
              ))}
            </p>
            {/* 그림자를 아주 크게 깔아 대상만 밝게 남겨요. 흰 글이 읽히게 진하게 덮어요. */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed rounded-2xl shadow-[0_0_0_9999px_rgba(0,17,20,0.9)] transition-all duration-300 motion-reduce:transition-none"
              style={{
                top: box.top - GAP,
                left: box.left - GAP,
                width: box.width + GAP * 2,
                height: box.height + GAP * 2,
              }}
            />
            {/* 누를 곳의 테두리만 살짝 흔들어요. 단계가 바뀌면 처음부터 다시 흔들려요. */}
            <div
              key={step}
              aria-hidden="true"
              className="coach-wiggle pointer-events-none fixed rounded-2xl border-[3px] border-background"
              style={{
                top: box.top - GAP,
                left: box.left - GAP,
                width: box.width + GAP * 2,
                height: box.height + GAP * 2,
              }}
            />
            {startY - endY > 24 && (
              <svg
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 h-full w-full fill-none stroke-background stroke-2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d={`M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`}
                />
                <path
                  d={`M ${endX - 7} ${endY + 9} L ${endX} ${endY} L ${endX + 7} ${endY + 9}`}
                />
              </svg>
            )}
            <div
              className="fixed inset-x-5 mx-auto flex max-w-xl flex-col items-center gap-3 text-center"
              style={{ top: guideTop }}
            >
              <p
                aria-live="polite"
                className="text-balance break-keep text-title"
              >
                {steps[step].text}
              </p>
              <button
                type="button"
                autoFocus
                onClick={last ? close : () => setStep(step + 1)}
                className={`${PRIMARY} mt-2 min-w-32 rounded-2xl px-8 !font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background`}
              >
                {last ? "알겠어요" : "다음"}
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
