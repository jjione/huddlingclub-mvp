"use client";

import { useEffect } from "react";
import { Art } from "@/app/berry";
import { Icon } from "@/app/icons";

// 끝난 일의 결과를 화면 아래에 2.5초 보여 줘요.
export function Toast({
  message,
  onDone,
  error = false,
  raised = false,
  berry = false,
}: {
  message: string;
  onDone: () => void;
  // 실패 알림은 연한 빨강 바탕에 빨간 글자로 보여 줘요.
  error?: boolean;
  // 탭 바 위에 버튼이 떠 있는 화면에서는 그 위에 보여 줘요.
  raised?: boolean;
  // 주소를 복사했을 때는 체크 대신 블루베리 한 알을 보여 줘요.
  berry?: boolean;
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
          ? `rise fixed inset-x-5 ${raised ? "bottom-[128px]" : "bottom-[76px]"} z-10 mx-auto flex max-w-[536px] items-center gap-3 rounded-xl px-5 py-4 font-bold ${error ? "bg-error-bg text-error" : "bg-foreground/80 text-background backdrop-blur-sm"}`
          : "sr-only"
      }
    >
      {message && !error && (berry ? <Berry /> : <CheckIcon />)}
      {message}
    </p>
  );
}

// 복사 알림의 블루베리
export function Berry() {
  return <Art name="berry-plain" width={24} height={24} />;
}

// 끝난 일을 알리는 토스트 앞의 표시: 주색 동그라미 속 흰 체크
export function CheckIcon() {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-white">
      <Icon name="check" className="size-4" />
    </span>
  );
}
