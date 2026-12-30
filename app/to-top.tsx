"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/app/icons";

function watch(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}

// 화면 절반 넘게 내렸을 때만 보여요.
const isFar = () => window.scrollY > window.innerHeight / 2;

// 목록이 길 때 맨 위로 올라가는 버튼. raised는 아래에 "보내기" 줄이 있을 때예요.
export function ToTop({ raised = false }: { raised?: boolean }) {
  const far = useSyncExternalStore(watch, isFar, () => false);
  if (!far) return null;
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-[8] mx-auto flex max-w-xl justify-end px-5 ${raised ? "bottom-[calc(var(--tab-h)+84px)]" : "bottom-[calc(var(--tab-h)+16px)]"}`}
    >
      <button
        type="button"
        aria-label="맨 위로 이동"
        onClick={() => {
          const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
          window.scrollTo({
            top: 0,
            behavior: calm.matches ? "auto" : "smooth",
          });
        }}
        className="pointer-events-auto flex size-11 cursor-pointer items-center justify-center rounded-full bg-foreground/80 text-background backdrop-blur-sm"
      >
        <Icon name="top" />
      </button>
    </div>
  );
}
