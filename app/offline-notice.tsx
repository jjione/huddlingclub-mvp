"use client";

import { useSyncExternalStore } from "react";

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
    <p
      role="alert"
      className="fixed inset-x-5 bottom-20 z-10 mx-auto max-w-xl rounded-xl border border-line-strong bg-background p-4 text-error"
    >
      인터넷이 끊겼어요. 연결되면 다시 해 주세요.
    </p>
  );
}
