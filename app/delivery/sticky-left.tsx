"use client";

import { useEffect, useRef, useState } from "react";

// 요약 카드가 화면 위로 지나가면, 남은 양 한 줄을 맨 위에 고정해서 보여요.
// 아래쪽 매장의 팩 수를 누를 때도 결과를 바로 볼 수 있어요.
export function StickyLeft({ text, short }: { text: string; short: boolean }) {
  const mark = useRef<HTMLSpanElement>(null);
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    const card = mark.current?.closest("section");
    if (!card) return;
    const observer = new IntersectionObserver(([entry]) => {
      // 위로 지나간 경우만 보여요.
      setPassed(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <span ref={mark} hidden />
      {passed && (
        // 화면 읽기 기능은 요약 카드에서 이미 읽어요.
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-20 border-b border-line bg-background pt-[env(safe-area-inset-top)]"
        >
          <p className="mx-auto flex min-h-11 max-w-xl items-center justify-between gap-2 px-5">
            <span className="text-sub">{short ? "수확보다" : "남은 양"}</span>
            <strong
              className={`text-strong font-bold ${short ? "text-error" : "text-primary"}`}
            >
              {text}
              {short ? " 초과" : ""}
            </strong>
          </p>
        </div>
      )}
    </>
  );
}
