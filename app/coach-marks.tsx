"use client";

import { useEffect, useRef, useState } from "react";
import { PRIMARY, TEXT_BUTTON } from "@/app/ui";

// 처음 들어온 사람에게 눌러야 할 곳을 하나씩 밝혀 주는 안내예요 (코치마크).
// 봤는지는 이 휴대폰에만 기억해요. 고객 정보는 담지 않아요.
const KEY = "coach-parcel-seen";

// target은 화면의 data-coach 값이에요.
const STEPS = [
  { target: "paste", text: "받은 문자를 그대로 붙여넣어 주세요." },
  { target: "add", text: "여기를 누르면 깔끔하게 정리돼요." },
  { target: "history", text: "보낸 주문은 여기에 차곡차곡 모여요." },
];

const GAP = 6; // 밝은 칸이 대상보다 살짝 넓게
const ARROW = 140; // 화살표가 이보다 길어지지 않게

type Box = { top: number; left: number; width: number; height: number };

function seen() {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return true; // 기억할 수 없으면 매번 뜨지 않게 아예 안 보여요.
  }
}

export function CoachMarks() {
  const [step, setStep] = useState<number | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  // 모든 단계의 대상 중 가장 낮은 곳. 설명 글을 늘 같은 자리에 두려고 재요.
  const [low, setLow] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (seen()) return;
    const frame = requestAnimationFrame(() => setStep(0));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (step === null) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    const measure = () => {
      const target = document.querySelector(
        `[data-coach="${STEPS[step].target}"]`,
      );
      if (!target) return;
      const { top, left, width, height } = target.getBoundingClientRect();
      setBox({ top, left, width, height });
      setLow(
        Math.max(
          ...STEPS.map(
            (s) =>
              document
                .querySelector(`[data-coach="${s.target}"]`)
                ?.getBoundingClientRect().bottom ?? 0,
          ),
        ),
      );
    };
    const frame = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step]);

  if (step === null) return null;

  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // 저장하지 못해도 안내는 닫아요.
    }
    setStep(null);
  };
  const last = step === STEPS.length - 1;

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
            aria-label={`${STEPS.length}단계 중 ${step + 1}단계`}
            className="fixed left-5 top-4 z-10 flex h-11 items-center gap-1.5"
          >
            {STEPS.map(({ target }, index) => (
              <span
                key={target}
                className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${index === step ? "w-5 bg-background" : "w-1.5 bg-background/40"}`}
              />
            ))}
          </p>
          {/* 그림자를 아주 크게 깔아 대상만 밝게 남겨요. 흰 글이 읽히게 진하게 덮어요. */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed rounded-2xl shadow-[0_0_0_9999px_rgba(0,17,20,0.82)] transition-all duration-300 motion-reduce:transition-none"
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
              {STEPS[step].text}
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
  );
}
