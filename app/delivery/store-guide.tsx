"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { StorePractice } from "@/app/delivery/store-practice";
import { TEXT_BUTTON } from "@/app/ui";

// "사용법"을 누르면 로컬 매장 연습을 열어요. 저절로 뜨지는 않아요.
// 연습하는 동안 진짜 화면은 숨기기만 해요 (app/globals.css의 data-practice).
export function StoreGuide() {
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
        onClick={open}
        className={`${TEXT_BUTTON} shrink-0 text-small text-sub underline underline-offset-4`}
      >
        사용법
      </button>
      {page &&
        createPortal(
          <StorePractice
            key={round}
            onClose={close}
            onAgain={() => setRound(round + 1)}
          />,
          page,
        )}
    </>
  );
}
