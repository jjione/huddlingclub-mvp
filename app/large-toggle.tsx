"use client";

import { useEffect, useSyncExternalStore } from "react";

// 고른 글자 크기는 이 휴대폰에만 기억해요. 고객 정보가 아니에요.
const KEY = "large-text";
const listeners = new Set<() => void>();
let current: boolean | null = null;

function read() {
  if (current === null) {
    try {
      current = window.localStorage.getItem(KEY) === "1";
    } catch {
      current = false;
    }
  }
  return current;
}

function write(large: boolean) {
  current = large;
  try {
    window.localStorage.setItem(KEY, large ? "1" : "0");
  } catch {
    // 저장이 안 돼도 이번에는 바뀌어요.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function useLarge() {
  const large = useSyncExternalStore(subscribe, read, () => false);

  useEffect(() => {
    // 서버에서 그린 첫 화면(false)으로 덮어쓰지 않게 저장된 값을 써요.
    document.documentElement.toggleAttribute("data-large", read());
  }, [large]);

  return large;
}

// 토글이 없는 화면(로그인 등)에서도 고른 글자 크기를 써요.
export function LargeText() {
  useLarge();
  return null;
}

export function LargeToggle() {
  const large = useLarge();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={large}
      onClick={() => write(!large)}
      className="flex min-h-11 shrink-0 cursor-pointer items-center"
    >
      {/* "큰글" 글자가 토글 안에 있어요. 켜면 손잡이가 오른쪽으로 가요. */}
      <span
        className={`flex h-8 w-20 items-center justify-between gap-1 rounded-full p-0.5 text-badge font-semibold transition-colors ${large ? "bg-primary text-on-primary" : "flex-row-reverse bg-line-strong"}`}
      >
        <span className="flex-1 text-center">큰글</span>
        <span
          aria-hidden="true"
          className="size-7 shrink-0 rounded-full bg-background shadow"
        />
      </span>
    </button>
  );
}
