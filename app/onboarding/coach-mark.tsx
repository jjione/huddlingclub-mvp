"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Art } from "@/app/berry";
import styles from "./onboarding.module.css";

const PAD = 7; // 밝은 칸이 대상보다 넓은 만큼
const GAP = 22; // 밝은 칸과 말풍선 사이
const EDGE = 20; // 화면 가장자리 여백
const WIDEST = 420;
// 말풍선의 양옆은 넓은 밝은 칸의 양옆과 맞춰, 어느 단계에서나 폭이 같아요.
const SIDE = EDGE - PAD;

function titleOf(step: 1 | 2 | 3, next: boolean) {
  if (step === 1) return "받은 문자를 그대로 넣어요";
  if (step === 2) return "빠진 호수를 채워 볼까요?";
  return next ? "‘보냈어요’를 꼭 눌러요" : "마지막은 보내기예요";
}

type Box = { top: number; left: number; width: number; height: number };
type Place = {
  box: Box;
  above: boolean;
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  tail: number;
};

const Strong = ({ children }: { children: React.ReactNode }) => (
  <b className={styles.strong}>{children}</b>
);

function Description({
  step,
  next,
  above,
}: {
  step: 1 | 2 | 3;
  next: boolean;
  above: boolean;
}) {
  if (step === 1)
    return (
      <>
        여러 건이면 주문 사이에 한 줄을 비워 주세요. {above ? "아래" : "위"}의{" "}
        <Strong>‘주문 추가’</Strong>를 눌러 보세요.
      </>
    );
  if (step === 2)
    return next ? (
      <>
        여기에 호수를 적어요. 연습이라 <Strong>502호</Strong>를 넣어 뒀어요.{" "}
        <Strong>‘수정 완료’</Strong>를 눌러 주세요.
      </>
    ) : (
      <>
        고객에게 호수를 확인했다면 <Strong>‘수정’</Strong>을 눌러 보세요.
      </>
    );
  return next ? (
    <>
      눌러야 <Strong>주문 기록에 남아요.</Strong>
    </>
  ) : (
    <>
      문자 앱에서 기사님께 <Strong>전송까지</Strong> 눌러야 보내져요.
    </>
  );
}

// 대상 하나만 밝게 두고 말풍선으로 설명해요. 위치는 실제 화면의 대상에서 재요.
export function CoachMark({
  step,
  next,
  target,
  onSkip,
  guide,
}: {
  step: number;
  next: boolean;
  target: HTMLElement | null;
  onSkip: () => void;
  // 택배가 아닌 연습(로컬 매장)은 말풍선 내용을 직접 넘겨요.
  guide?: {
    name: string;
    icon: React.ReactNode;
    total: number;
    title: string;
    text: React.ReactNode;
  };
}) {
  // 택배 3단계는 "보내기"를 가리지 않게 늘 말풍선을 위에 둬요.
  const onTop = !guide && step === 3;
  const bubble = useRef<HTMLDivElement>(null);
  // 떠 있는 것의 왼쪽 기준점. PC에서는 스크롤 막대 자리를 양쪽에 비워 두어(globals.css) 0이 아니에요.
  const origin = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Place | null>(null);

  useLayoutEffect(() => {
    const card = bubble.current;
    if (!target || !card) return;

    const sizes = () => {
      const view = window.visualViewport;
      const screen = view?.height ?? window.innerHeight;
      // 화면에 떠 있는 것이 실제로 쓰는 폭 (PC의 스크롤 막대 자리를 뺀 것)
      const across =
        origin.current?.getBoundingClientRect().width ??
        document.documentElement.clientWidth;
      const usual = Math.min(across - SIDE * 2, WIDEST);
      // 밝은 칸이 말풍선만큼 넓으면, 말풍선의 양옆을 밝은 칸에 딱 맞춰요.
      const spot = target.getBoundingClientRect().width;
      const wide = spot >= usual * 0.8;
      const width = wide ? spot + PAD * 2 : usual;
      card.style.width = `${width}px`;
      return { screen, across, width, wide, height: card.scrollHeight };
    };

    const measure = () => {
      const { screen, across, width, wide, height } = sizes();
      const rect = target.getBoundingClientRect();
      const zero = origin.current?.getBoundingClientRect().left ?? 0;
      const box = {
        top: rect.top - PAD,
        left: rect.left - zero - PAD,
        width: rect.width + PAD * 2,
        height: rect.height + PAD * 2,
      };
      const below = screen - (box.top + box.height) - GAP - EDGE / 2;
      const over = box.top - GAP - EDGE / 2;
      // 3단계는 버튼을 가리지 않게 늘 위에, 나머지는 아래가 모자랄 때만 위에
      const above =
        (onTop && over >= Math.min(height, 160)) ||
        (below < height && over > below);
      const maxHeight = Math.max(150, above ? over : below);
      const shown = Math.min(height, maxHeight);
      const center = rect.left - zero + rect.width / 2;
      const left = wide
        ? box.left
        : Math.min(Math.max(center - width / 2, SIDE), across - SIDE - width);
      setPlace({
        box,
        above,
        left,
        width,
        maxHeight,
        top: above
          ? Math.max(EDGE / 2, box.top - GAP - shown)
          : Math.min(box.top + box.height + GAP, screen - shown - EDGE / 2),
        tail: Math.min(Math.max(center - left, 28), width - 28),
      });
    };

    // 대상과 말풍선이 함께 보이게 화면을 옮겨요.
    const fit = () => {
      const { screen, height } = sizes();
      const rect = target.getBoundingClientRect();
      const both = rect.height + PAD * 2 + GAP + height + EDGE;
      let want = rect.top; // 대상의 윗변이 있어야 할 곳
      if (both > screen) {
        // 다 들어가지 않으면 대상의 아래(누를 버튼)가 보이게
        want = onTop ? screen - rect.height - EDGE : EDGE;
      } else if (onTop) {
        want = Math.max(rect.top, height + GAP + PAD + EDGE / 2);
        want = Math.min(want, screen - rect.height - PAD - EDGE);
      } else if (rect.top + rect.height + GAP + PAD + height + EDGE > screen) {
        want = screen - both + PAD + EDGE / 2;
      } else if (rect.top < EDGE) {
        want = EDGE;
      }
      window.scrollBy(0, rect.top - want);
      measure();
    };

    fit();
    const watcher = new ResizeObserver(measure);
    watcher.observe(target);
    watcher.observe(card);
    window.addEventListener("resize", fit);
    window.addEventListener("scroll", measure, true);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      watcher.disconnect();
      window.removeEventListener("resize", fit);
      window.removeEventListener("scroll", measure, true);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, [step, next, target, onTop]);

  // Escape는 건너뛰기, Tab은 밝은 칸과 말풍선 안에서만 돌아요.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return onSkip();
      if (event.key !== "Tab") return;
      const list = [target, bubble.current].flatMap((root) =>
        Array.from(
          root?.querySelectorAll<HTMLElement>(
            "button:not(:disabled), textarea, input",
          ) ?? [],
        ),
      );
      if (!list.length) return;
      event.preventDefault();
      const now = list.indexOf(document.activeElement as HTMLElement);
      const next = event.shiftKey ? now - 1 : now + 1;
      list[(next + list.length) % list.length].focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [target, onSkip]);

  useEffect(() => {
    bubble.current?.focus({ preventScroll: true });
  }, [step]);

  const box = place?.box;

  return (
    <div className={styles.layer}>
      <div ref={origin} aria-hidden="true" className="fixed inset-x-0 top-0" />
      {box && (
        <>
          {/* 밝은 칸 바깥은 네 조각으로 눌리지 않게 막아요. */}
          <div
            className={styles.block}
            style={{ top: 0, left: 0, right: 0, height: Math.max(0, box.top) }}
          />
          <div
            className={styles.block}
            style={{ top: box.top + box.height, left: 0, right: 0, bottom: 0 }}
          />
          <div
            className={styles.block}
            style={{
              top: box.top,
              left: 0,
              width: Math.max(0, box.left),
              height: box.height,
            }}
          />
          <div
            className={styles.block}
            style={{
              top: box.top,
              left: box.left + box.width,
              right: 0,
              height: box.height,
            }}
          />
          <div aria-hidden="true" className={styles.spot} style={box} />
        </>
      )}
      <div
        className={styles.holder}
        style={{
          top: place?.top ?? 0,
          left: place?.left ?? EDGE,
          visibility: place ? "visible" : "hidden",
        }}
      >
        {place && (
          <span
            aria-hidden="true"
            className={place.above ? styles.tailDown : styles.tailUp}
            style={{ left: place.tail }}
          />
        )}
        <div
          key={step}
          ref={bubble}
          role="dialog"
          aria-label={`${guide?.name ?? "첫 주문 연습"} ${step}/${guide?.total ?? 3}`}
          tabIndex={-1}
          className={styles.bubble}
          style={{ maxHeight: place?.maxHeight }}
        >
          <div className={styles.head}>
            <p className={styles.step}>
              {guide?.icon ?? <Art name="guide-box" width={30} height={30} />}
              {guide?.name ?? "첫 주문 연습"}
              <span className="whitespace-nowrap">
                {step} / {guide?.total ?? 3}
              </span>
            </p>
            <button type="button" onClick={onSkip} className={styles.skip}>
              건너뛰기
            </button>
          </div>
          <h2 className={styles.title}>
            {guide?.title ?? titleOf(step as 1 | 2 | 3, next)}
          </h2>
          <p className={styles.text}>
            {guide?.text ?? (
              <Description
                step={step as 1 | 2 | 3}
                next={next}
                above={place?.above ?? false}
              />
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
