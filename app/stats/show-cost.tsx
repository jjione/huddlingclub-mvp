"use client";

import type { MouseEvent } from "react";
import { Icon } from "@/app/icons";

const GAP = 24; // 비용 카드 아래 끝과 아래 메뉴 사이

// 위 카드의 "수수료·택배비 보기": 매출 카드 아래의 비용을 펼치고 그 카드로 내려가요.
// 내려가면 비용 부분에 연한 라벤더 바탕이 잠깐 나타나서 어디를 볼지 알려 줘요.
export function ShowCost() {
  function show(event: MouseEvent<HTMLButtonElement>) {
    // 이전 화면이 숨어 남아 있을 수 있어, 지금 화면 안에서만 찾아요.
    const cost = event.currentTarget.closest("main")?.querySelector("#cost");
    if (!(cost instanceof HTMLDetailsElement)) return;
    cost.open = true;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 펼쳐지는(220ms) 중에는 화면이 아직 짧아 끝까지 못 내려가요. 다 펼친 뒤에 가요.
    setTimeout(
      async () => {
        // 바쁜 휴대폰에서는 펼침이 늦게 끝날 수 있어, 끝난 것을 확인해요.
        await Promise.allSettled(
          cost.getAnimations({ subtree: true }).map((item) => item.finished),
        );
        // 다 펼친 높이로 계산해요. 아래 메뉴는 실제 위치를 재서, 큰 글씨처럼
        // 메뉴가 높아져도 맞아요.
        const card = cost.closest("section");
        const menu = cost
          .closest("main")
          ?.querySelector('nav[aria-label="화면 이동"]');
        if (!card || !menu) return;
        const hidden =
          card.getBoundingClientRect().bottom -
          (menu.getBoundingClientRect().top - GAP);
        // 이미 충분히 보이면 그대로 두고, 내려가도 "비용" 제목은 화면에 남겨요.
        const move = Math.min(hidden, cost.getBoundingClientRect().top - 8);
        if (move > 0) {
          window.scrollBy({ top: move, behavior: calm ? "auto" : "smooth" });
        }
        if (calm) return;
        // 내려간 뒤 0.8초 동안 바탕이 나타났다가 사라져요. 글자에 딱 붙지 않게 8px 넓게 칠해요.
        const off = {
          backgroundColor: "transparent",
          boxShadow: "0 0 0 8px transparent",
          borderRadius: "8px",
        };
        const on = {
          backgroundColor: "#e9e4ff",
          boxShadow: "0 0 0 8px #e9e4ff",
          borderRadius: "8px",
        };
        cost.animate(
          [off, { ...on, offset: 0.2 }, { ...on, offset: 0.65 }, off],
          { duration: 800, delay: 300, easing: "ease-in-out" },
        );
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
