"use client";

import { useSyncExternalStore } from "react";
import { Art } from "@/app/berry";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

// 인터넷이 끊긴 동안만 화면 아래에 보여요.
export function OfflineNotice() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;

  return (
    <>
      {/* 상자에 가린 내용을 올려 볼 수 있게 아래를 비워 둬요. */}
      <div aria-hidden="true" className="h-48 shrink-0" />
      <p
        role="alert"
        className="fixed inset-x-5 bottom-[calc(var(--tab-h)+24px)] z-10 mx-auto flex max-w-[536px] items-center gap-3 rounded-xl bg-error-bg p-4 text-error"
      >
        <Art
          name="face-flustered"
          width={40}
          height={40}
          className="berry-shake"
        />
        인터넷 연결을 확인해 주세요.
      </p>
    </>
  );
}
