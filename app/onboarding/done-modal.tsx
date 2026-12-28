"use client";

import { useEffect, useRef } from "react";
import { PRIMARY, TEXT_BUTTON } from "@/app/ui";
import styles from "./onboarding.module.css";
import { ParcelBox } from "./parcel-box";

export function DoneModal({
  onStart,
  onAgain,
}: {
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
      <div className="relative mx-auto mb-3 w-fit">
        <ParcelBox className="size-20" />
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={`${styles.pop} absolute -bottom-1 -right-3 size-9`}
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
      </div>
      <h2 id="practice-done" className={styles.title}>
        첫 주문 연습 완료!
      </h2>
      <p className={styles.text}>이제 내 주문 문자를 붙여넣어 보세요.</p>
      <p className="mt-2 text-small text-sub">연습 주문은 저장되지 않았어요.</p>
      <div className="mt-4 flex flex-col gap-1">
        <button type="button" onClick={onStart} className={PRIMARY}>
          내 주문 시작하기
        </button>
        <button type="button" onClick={onAgain} className={TEXT_BUTTON}>
          다시 연습하기
        </button>
      </div>
    </dialog>
  );
}
