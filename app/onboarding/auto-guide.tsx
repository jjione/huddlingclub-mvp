"use client";

import { useEffect, useRef } from "react";
import { getStatus, setStatus } from "./status";

// 새 계정이 로컬 매장·통계에 처음 들어오면, 택배처럼 1.5초 뒤에 연습을 열어요.
// 같은 화면의 "?"를 대신 눌러 주고, 화면마다 한 번만 해요.
export function AutoGuide({ id }: { id: string }) {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (getStatus(id) !== "not_started") return;
    // 그 사이에 화면을 쓰기 시작하면 끼어들지 않아요. 다음에 들어올 때 다시 봐요.
    const stop = () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", stop);
      document.removeEventListener("keydown", stop);
    };
    const timer = setTimeout(() => {
      stop();
      const button = anchor.current
        ?.closest("main")
        ?.querySelector<HTMLButtonElement>('button[aria-label="사용법"]');
      if (!button) return;
      setStatus(id, "completed");
      button.click();
    }, 1500);
    document.addEventListener("pointerdown", stop);
    document.addEventListener("keydown", stop);
    return stop;
  }, [id]);

  return <span ref={anchor} hidden />;
}
