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

// 긴 스위치 모양의 3단계예요. 왼쪽부터 기본, 크게, 더 크게이고, 끌지 않고 눌러서 골라요.
// 바탕은 디자인 규칙의 색만 써요. 기본은 line-strong, 크게는 primary-mid(달력 윗색), 더 크게는 주색이에요.
const SLIDE = ["", "translate-x-10", "translate-x-20"];
const TRACK = ["bg-line-strong", "bg-primary-mid", "bg-primary"];

export function TextSizePicker() {
  const size = useTextSize();

  return (
    <div
      role="radiogroup"
      aria-label="글씨 크기"
      className="relative flex shrink-0"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 inset-y-0.5 rounded-full transition-colors motion-reduce:transition-none ${TRACK[size]}`}
      />
      {/* 고른 칸으로 미끄러지는 흰 손잡이 */}
      <span
        aria-hidden="true"
        className={`absolute left-1 top-1.5 size-8 rounded-full bg-background shadow-sm transition-transform motion-reduce:transition-none ${SLIDE[size]}`}
      />
      {SIZES.map((name, value) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={size === value}
          aria-label={name}
          onClick={() => write(value)}
          className="relative flex h-11 w-10 cursor-pointer items-center justify-center rounded-full"
        >
          {/* 비어 있는 칸은 약한 점으로 몇 단계인지 알려 줘요. 고른 칸은 손잡이가 덮어요. */}
          {size !== value && (
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${size === 0 ? "bg-disabled-text" : "bg-line-strong"}`}
            />
          )}
        </button>
      ))}
    </div>
  );
}
