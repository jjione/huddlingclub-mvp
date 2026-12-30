"use client";

import type { MouseEvent } from "react";
import { Icon } from "@/app/icons";

// 위 카드의 "수수료·택배비 보기": 매출 카드 아래의 비용을 펼치고 그 카드로 내려가요.
// 내려가면 비용 부분이 잠깐 흐려졌다가 돌아와서 어디를 볼지 알려 줘요.
export function ShowCost() {
  function show(event: MouseEvent<HTMLButtonElement>) {
    // 이전 화면이 숨어 남아 있을 수 있어, 지금 화면 안에서만 찾아요.
    const cost = event.currentTarget.closest("main")?.querySelector("#cost");
    if (!(cost instanceof HTMLDetailsElement)) return;
    cost.open = true;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 펼쳐지는(220ms) 중에는 화면이 아직 짧아 끝까지 못 내려가요. 다 펼친 뒤에 가요.
    setTimeout(
      () => {
        cost
          .closest("section")
          ?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
        if (calm) return;
        // 내려간 뒤 비용 부분이 잠깐 흐려졌다가 돌아와요.
        cost.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], {
          duration: 300,
          delay: 300,
          easing: "ease-in-out",
        });
      },
      calm ? 0 : 240,
    );
  }
  return (
    <button
      type="button"
      onClick={show}
      className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 border-t border-line text-small text-sub"
    >
      수수료·택배비 보기
      <Icon name="down" className="size-5 shrink-0" />
    </button>
  );
}
