"use client";

import { useEffect } from "react";
import { Art } from "@/app/berry";

// 끝난 일의 결과를 화면 아래에 2.5초 보여 줘요.
export function Toast({
  message,
  onDone,
  error = false,
  raised = false,
  flustered = false,
}: {
  message: string;
  onDone: () => void;
  // 실패 알림은 연한 빨강 바탕에 빨간 글자로 보여 줘요.
  error?: boolean;
  // 탭 바 위에 버튼이 떠 있는 화면에서는 그 위에 보여 줘요.
  raised?: boolean;
  // 찾는 것이 없을 때는 당황한 블루베리를 보여 줘요.
  flustered?: boolean;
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
          ? `rise fixed inset-x-5 ${raised ? "bottom-[calc(var(--tab-h)+84px)]" : "bottom-[calc(var(--tab-h)+24px)]"} z-10 mx-auto flex max-w-[536px] items-center gap-3 rounded-xl px-5 py-4 font-bold ${error ? "bg-error-bg text-error" : "bg-foreground/80 text-background backdrop-blur-sm"}`
          : "sr-only"
      }
    >
      {message &&
        !error &&
        (flustered ? (
          <Art name="face-flustered" width={28} height={28} />
        ) : (
          <Berry />
        ))}
      {message}
    </p>
  );
}

// 잘 끝난 일을 알리는 토스트 앞의 블루베리 한 알
export function Berry() {
  return <Art name="berry-count" width={28} height={28} />;
}
