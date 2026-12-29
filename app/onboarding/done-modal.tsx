"use client";

import { useEffect, useRef } from "react";
import { Art } from "@/app/berry";
import { PRIMARY, TEXT_BUTTON } from "@/app/ui";
import styles from "./onboarding.module.css";

export function DoneModal({
  onStart,
  onAgain,
  title = "첫 주문 연습 완료!",
  text = "이제 내 주문 문자를 붙여넣어 보세요.",
  note = "연습 주문은 저장되지 않았어요.",
  action = "내 주문 시작하기",
}: {
  title?: string;
  text?: string;
  note?: string;
  action?: string;
  onStart: () => void;
  onAgain: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="practice-done"
      // Escape를 누르면 연습을 마쳐요.
      onCancel={(event) => {
        event.preventDefault();
        onStart();
      }}
      className={styles.done}
    >
      {/* 웃는 블루베리가 통통 튀어요. */}
      <Art
        name="berry-plain"
        width={72}
        height={72}
        className="berry-bounce mx-auto mb-3 block"
      />
      <h2 id="practice-done" className={styles.title}>
        {title}
      </h2>
      <p className={styles.text}>{text}</p>
      <p className="mt-2 text-small text-sub">{note}</p>
      <div className="mt-4 flex flex-col gap-1">
        <button type="button" onClick={onStart} className={PRIMARY}>
          {action}
        </button>
        <button type="button" onClick={onAgain} className={TEXT_BUTTON}>
          다시 연습하기
        </button>
      </div>
    </dialog>
  );
}
