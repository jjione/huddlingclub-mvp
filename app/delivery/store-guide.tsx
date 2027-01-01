"use client";

import { Icon } from "@/app/icons";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { StorePractice } from "@/app/delivery/store-practice";
import { HELP_BUTTON } from "@/app/ui";

// "?"가 무엇인지 처음 한 번만 알려 줘요. 봤다는 표시만 이 휴대폰에 남겨요.
const TIP_KEY = "store-guide-tip-seen";

// "?"를 누르면 로컬 매장 연습을 열어요. 새 계정에는 처음 한 번 저절로 열려요.
// 연습하는 동안 진짜 화면은 숨기기만 해요 (app/globals.css의 data-practice).
export function StoreGuide() {
  const opener = useRef<HTMLButtonElement>(null);
  const [page, setPage] = useState<HTMLElement | null>(null);
  // "다시 연습하기"를 누르면 처음 상태로 만들어요.
  const [round, setRound] = useState(0);
  const [tip, setTip] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (!localStorage.getItem(TIP_KEY)) setTip(true);
      } catch {
        // 저장을 못 쓰는 브라우저에서는 말풍선을 띄우지 않아요.
      }
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  // 화면 아무 곳이나 누르면(글자판 포함) 사라지고 다시 나오지 않아요.
  useEffect(() => {
    if (!tip) return;
    const dismiss = () => {
      setTip(false);
      try {
        localStorage.setItem(TIP_KEY, "1");
      } catch {}
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [tip]);

  function open() {
    const main = opener.current?.closest("main");
    if (!main) return;
    main.setAttribute("data-practice", "");
    // 연습을 열었으면 "?" 말풍선은 더 필요 없어요.
    setTip(false);
    try {
      localStorage.setItem(TIP_KEY, "1");
    } catch {}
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
      <div className="relative -mr-2.5">
        <button
          ref={opener}
          type="button"
          onClick={open}
          aria-label="사용법"
          // 동그라미는 작게, 누르는 칸은 44px
          aria-describedby={tip ? "store-guide-tip" : undefined}
          className={HELP_BUTTON}
        >
          <Icon name="help" className="size-6 text-sub" />
        </button>
        {tip && (
          <p
            id="store-guide-tip"
            role="tooltip"
            className="rise absolute right-1 top-full z-20 mt-1 whitespace-nowrap rounded-lg bg-foreground px-3 py-2 text-small font-normal text-background shadow-lg"
          >
            <span
              aria-hidden="true"
              className="absolute -top-1 right-3.5 size-2.5 rotate-45 bg-foreground"
            />
            눌러서 사용법을 연습해 보세요
          </p>
        )}
      </div>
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
