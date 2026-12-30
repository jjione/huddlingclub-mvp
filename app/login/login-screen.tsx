"use client";

import { useLayoutEffect, useRef } from "react";
import { mountBasketOpening } from "./basket-opening.mjs";
import { LoginForm } from "./login-form";

// 모듈이 "이번에 이미 틀었음"을 적어 두는 이름
const PLAYED = Symbol.for("basket.login.harvest.v1");

// 로그인 화면이 새로 나올 때마다 시작 화면을 재생해요 (2026-12-30 사용자 요청).
// 번호를 틀려 다시 적을 때는 화면이 새로 나오는 것이 아니라서 반복하지 않아요.
export function LoginScreen() {
  const slot = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    let dispose = () => {};
    // 개발 모드에서 효과가 두 번 실행돼도 한 번만 틀도록 한 박자 미뤄요.
    const frame = requestAnimationFrame(() => {
      if (!slot.current || !area.current) return;
      delete (window as unknown as Record<symbol, unknown>)[PLAYED];
      dispose = mountBasketOpening({
        needsLogin: true,
        logoSlot: slot.current,
        loginArea: area.current,
        // 건너뛰거나 끝나면 바로 번호를 누를 수 있게 해요.
        onReady: () =>
          document.getElementById("password")?.focus({ preventScroll: true }),
      });
      // 첫 화면에 깔아 둔 덮개를 걷어요.
      document.documentElement.removeAttribute("data-splash");
    });
    return () => {
      cancelAnimationFrame(frame);
      dispose();
    };
  }, []);

  return (
    <>
      {/* 로고 자리(446:104). 아래에 슬로건이 붙어서 넘쳐 보여야 해요. */}
      <div
        ref={slot}
        className="mx-auto mt-[calc(18svh-24px)] aspect-[446/104] w-[clamp(164px,51vw,212px)] landscape:mt-0"
      />
      <div
        ref={area}
        className="mt-[50px] flex flex-col gap-3 landscape:mt-[31px]"
      >
        <h1 className="text-title font-bold">로그인</h1>
        <LoginForm />
      </div>
    </>
  );
}
