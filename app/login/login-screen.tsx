"use client";

import { useLayoutEffect, useRef } from "react";
import { LoginForm } from "./login-form";
import { mountPodongSplash } from "./podong-splash";
import { markSplashSeen, splashSeen } from "./splash-seen";

// 로고 자리에 시작 화면 모듈을 붙여요. 재생이 끝나면 그 자리에 로고가 남아요.
export function LoginScreen() {
  const slot = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  // 개발 모드에서 효과가 두 번 실행돼도 같은 결정을 써요.
  const play = useRef<boolean | null>(null);

  useLayoutEffect(() => {
    if (!slot.current) return;
    play.current ??= !splashSeen();
    markSplashSeen();
    const dispose = mountPodongSplash(slot.current, {
      play: play.current,
      controls: controls.current,
      // 건너뛰거나 끝나면 바로 번호를 누를 수 있게 해요.
      onDone: () =>
        document.getElementById("password")?.focus({ preventScroll: true }),
    });
    // 첫 화면에 깔아 둔 보라색 덮개를 걷어요.
    document.documentElement.removeAttribute("data-splash");
    return dispose;
  }, []);

  return (
    <>
      <div ref={slot} className="min-h-32" />
      <div ref={controls} className="flex flex-col gap-3">
        <h1 className="text-title font-bold">로그인</h1>
        <LoginForm />
      </div>
    </>
  );
}
