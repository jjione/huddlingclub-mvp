"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/app/icons";
import { StatsPractice } from "@/app/stats/practice";
import { HELP_BUTTON } from "@/app/ui";

// "?"를 누르면 통계 연습을 열어요. 로컬 매장의 "?"와 같은 방식이에요.
// 연습하는 동안 진짜 화면은 숨기기만 해요 (app/globals.css의 data-practice).
export function StatsHelp() {
  const opener = useRef<HTMLButtonElement>(null);
  const [page, setPage] = useState<HTMLElement | null>(null);
  // "다시 연습하기"를 누르면 처음 상태로 만들어요.
  const [round, setRound] = useState(0);

  function open() {
    const main = opener.current?.closest("main");
    if (!main) return;
    main.setAttribute("data-practice", "");
    setPage(main);
    window.scrollTo(0, 0);
  }

  function close() {
    page?.removeAttribute("data-practice");
    setPage(null);
    window.scrollTo(0, 0);
    // 닫으면 "사용법" 버튼으로 초점을 돌려요.
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }

  return (
    <>
      <button
        ref={opener}
        type="button"
        aria-label="사용법"
        onClick={open}
        className={`${HELP_BUTTON} -mr-2.5`}
      >
        <Icon name="help" className="size-6 text-sub" />
      </button>
      {page &&
        createPortal(
          <StatsPractice
            key={round}
            onClose={close}
            onAgain={() => setRound(round + 1)}
          />,
          page,
        )}
    </>
  );
}
