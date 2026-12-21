"use client";

import { useEffect } from "react";

// 끝난 일의 결과를 화면 아래에 2.5초 보여 줘요.
export function Toast({
  message,
  onDone,
  error = false,
}: {
  message: string;
  onDone: () => void;
  // 실패 알림은 연한 빨강 바탕에 빨간 글자로 보여 줘요.
  error?: boolean;
}) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDone, 2500);
    return () => clearTimeout(timer);
  }, [message, onDone]);

  return (
    <p
      role="status"
      className={
        message
          ? `fixed inset-x-5 bottom-[76px] z-10 mx-auto flex max-w-xl items-center gap-3 rounded-xl px-5 py-4 font-bold ${error ? "bg-error-bg text-error" : "bg-foreground text-background"}`
          : "sr-only"
      }
    >
      {message && !error && <CheckIcon />}
      {message}
    </p>
  );
}

// 끝난 일을 알리는 토스트 앞의 체크 표시
export function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M5 12.5 10 17.5 19 7.5" />
    </svg>
  );
}
