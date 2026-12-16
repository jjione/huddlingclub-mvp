"use client";

import { useEffect } from "react";

// 끝난 일의 결과를 화면 아래에 2.5초 보여 줘요.
export function Toast({
  message,
  onDone,
}: {
  message: string;
  onDone: () => void;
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
          ? "fixed bottom-6 left-1/2 z-10 w-max max-w-[calc(100%-40px)] -translate-x-1/2 rounded-lg bg-foreground px-4 py-3 text-background"
          : "sr-only"
      }
    >
      {message}
    </p>
  );
}
