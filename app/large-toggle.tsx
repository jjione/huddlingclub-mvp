"use client";

import { useEffect, useSyncExternalStore } from "react";

// 고른 글자 크기는 이 휴대폰에만 기억해요. 고객 정보가 아니에요.
// "0" 기본, "1" 큰 글씨(처음 값), "2" 더 큰 글씨.
const KEY = "large-text";
const SIZES = ["기본", "크게", "더 크게"];
const listeners = new Set<() => void>();
let current: number | null = null;

function read() {
  if (current === null) {
    try {
      const saved = window.localStorage.getItem(KEY);
      current = saved === "0" ? 0 : saved === "2" ? 2 : 1;
    } catch {
      current = 1;
    }
  }
  return current;
}

function write(size: number) {
  current = size;
  try {
    window.localStorage.setItem(KEY, String(size));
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

function useTextSize() {
  const size = useSyncExternalStore(subscribe, read, () => 0);

  useEffect(() => {
    // 서버에서 그린 첫 화면(0)으로 덮어쓰지 않게 저장된 값을 써요.
    document.documentElement.toggleAttribute("data-large", read() > 0);
    document.documentElement.toggleAttribute("data-larger", read() === 2);
  }, [size]);

  return size;
}

// 설정이 없는 화면(로그인 등)에서도 고른 글자 크기를 써요.
export function LargeText() {
  useTextSize();
  return null;
}

// 글 없이 점 세 개(○─○─○). 왼쪽부터 기본, 크게, 더 크게예요. 끌지 않고 눌러서 골라요.
export function TextSizePicker() {
  const size = useTextSize();

  return (
    <div
      role="radiogroup"
      aria-label="글씨 크기"
      className="relative flex w-36 shrink-0 justify-between"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-[22px] top-1/2 h-0.5 -translate-y-1/2 bg-line-strong"
      />
      {SIZES.map((name, value) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={size === value}
          aria-label={name}
          onClick={() => write(value)}
          className="relative flex size-11 cursor-pointer items-center justify-center rounded-full"
        >
          <span
            className={`rounded-full transition-all motion-reduce:transition-none ${size === value ? "size-7 bg-primary" : "size-4 border-2 border-line-strong bg-background"}`}
          />
        </button>
      ))}
    </div>
  );
}
