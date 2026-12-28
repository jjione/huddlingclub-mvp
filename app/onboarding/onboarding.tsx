"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getDraft } from "@/lib/draft-store";
import { CoachMark } from "./coach-mark";
import { DoneModal } from "./done-modal";
import styles from "./onboarding.module.css";
import { PracticeBoard } from "./practice-board";
import { getStatus, setStatus } from "./status";

export type Step = 1 | 2 | 3 | "done";

// 화면이 보인 뒤 코치마크가 뜨기까지. 처음 온 사람은 화면을 알아볼 시간을 주고,
// "사용법 다시 보기"를 누른 사람은 덜 기다려요.
const START_DELAY = 1500;
const REPLAY_DELAY = 500;

// 연습을 마치고 시작할 때, 문자를 넣을 칸의 테두리를 잠깐 연보라로 보여 줘요.
// 글을 넣기 시작하거나 6초가 지나면 원래대로 돌아가요.
function invite() {
  const box = document.querySelector<HTMLTextAreaElement>(
    'textarea[aria-label="받은 주문 문자"]',
  );
  if (!box) return;
  const stop = () => {
    clearTimeout(timer);
    box.classList.remove(styles.invite);
    box.removeEventListener("input", stop);
  };
  const timer = setTimeout(stop, 6000);
  box.classList.add(styles.invite);
  box.addEventListener("input", stop);
}

// 주문 화면을 감싸요. 연습 중에는 진짜 화면을 숨기기만 하고(입력하던 글과 주문은 그대로),
// 그 자리에 연습 화면을 그려요. 연습에서는 저장·전송·주문 처리를 아무것도 하지 않아요.
export function Onboarding({
  userId,
  newUser,
  children,
}: {
  userId: string;
  // 보낸 기록도 매장도 수확도 없는 계정. 이 사람에게만 저절로 보여 줘요.
  newUser: boolean;
  children: React.ReactNode;
}) {
  const guide = useSearchParams().get("guide");
  const [step, setStep] = useState<Step | null>(null);
  // 다시 연습할 때 연습 화면을 처음 상태로 만들어요.
  const [round, setRound] = useState(0);
  const [solved, setSolved] = useState(false);
  // 한 단계 안의 다음 동작으로 넘어갔는지: 2단계는 글을 고치는 중, 3단계는 보낸 뒤 확인.
  const [next, setNext] = useState(false);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const before = useRef<HTMLElement | null>(null);

  const start = useCallback(() => {
    before.current = document.activeElement as HTMLElement | null;
    setStatus(userId, "in_progress");
    setSolved(false);
    setNext(false);
    setRound((value) => value + 1);
    setStep(1);
    window.scrollTo(0, 0);
  }, [userId]);

  // 설정의 "사용법 다시 보기"로 온 경우
  useEffect(() => {
    if (guide !== "1") return;
    const timer = setTimeout(() => {
      start();
      window.history.replaceState(null, "", "/");
    }, REPLAY_DELAY);
    return () => clearTimeout(timer);
  }, [guide, start]);

  // 처음 온 사람: 화면을 먼저 알아볼 수 있게 1.5초 뒤에 시작해요.
  useEffect(() => {
    if (!newUser || guide === "1") return;
    const status = getStatus(userId);
    if (status === "completed" || status === "skipped") return;
    const timer = setTimeout(() => {
      const draft = getDraft();
      // 이미 쓰던 내용이 있으면 끼어들지 않아요.
      if (draft.text || draft.items.length || draft.pending) return;
      start();
    }, START_DELAY);
    return () => clearTimeout(timer);
  }, [newUser, userId, guide, start]);

  // 호수를 넣은 결과를 잠깐 보여 주고 다음 단계로
  useEffect(() => {
    if (step !== 2 || !solved) return;
    const timer = setTimeout(() => {
      setNext(false);
      setStep(3);
    }, 1400);
    return () => clearTimeout(timer);
  }, [step, solved]);

  const finish = useCallback(
    (status: "completed" | "skipped") => {
      setStatus(userId, status);
      setStep(null);
      window.scrollTo(0, 0);
      if (status === "completed") requestAnimationFrame(invite);
      // 시작 전에 있던 곳으로, 그곳이 없어졌으면 화면 처음으로 초점을 돌려요.
      requestAnimationFrame(() => {
        const last = before.current;
        const back =
          last && last !== document.body && last.isConnected
            ? last
            : document.querySelector<HTMLElement>("main h1");
        if (!back) return;
        if (back.tagName === "H1") back.tabIndex = -1;
        back.focus({ preventScroll: true });
      });
    },
    [userId],
  );
  const skip = useCallback(() => finish("skipped"), [finish]);

  return (
    <>
      <div className={step === null ? "contents" : "hidden"}>{children}</div>
      {step !== null && (
        <>
          <PracticeBoard
            key={round}
            step={step === "done" ? 3 : step}
            next={next}
            solved={solved}
            targetRef={setTarget}
            onAdd={() => {
              setNext(false);
              setStep(2);
            }}
            onEdit={() => setNext(true)}
            onSolve={() => {
              setNext(false);
              setSolved(true);
            }}
            onSend={() => setNext(true)}
            onSent={() => setStep("done")}
          />
          {step === "done" ? (
            <DoneModal onStart={() => finish("completed")} onAgain={start} />
          ) : (
            <CoachMark step={step} next={next} target={target} onSkip={skip} />
          )}
        </>
      )}
    </>
  );
}
