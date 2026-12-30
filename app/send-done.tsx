"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { PRIMARY, SOFT } from "@/app/ui";
import { SEND_DONE_ANIMATION } from "@/lib/send-done-animation";

// 보낸 기록을 저장한 뒤 화면 전체를 덮는 완료 화면.
export function SendDone({
  count,
  onHistory,
  onMore,
}: {
  count: number;
  onHistory: () => void;
  onMore: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const art = useRef<HTMLButtonElement>(null);
  // 그림을 누르면 처음부터 다시 틀어요 (2026-12-30 사용자 요청).
  const replay = useRef(() => {});
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    dialog.focus();
  }, []);

  useEffect(() => {
    let stopped = false;
    let destroy = () => {};
    // 움직임을 줄이도록 설정한 휴대폰에는 마지막 모습만 보여 줘요.
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("lottie-web/build/player/lottie_light").then(
      ({ default: lottie }) => {
        if (stopped || !art.current) return;
        const animation = lottie.loadAnimation({
          container: art.current,
          renderer: "svg",
          loop: false,
          autoplay: !calm,
          // 로티가 받은 자료를 고쳐 쓰기 때문에 복사해서 넘겨요.
          animationData: structuredClone(SEND_DONE_ANIMATION),
        });
        if (calm) animation.goToAndStop(SEND_DONE_ANIMATION.op - 1, true);
        else replay.current = () => animation.goToAndPlay(0, true);
        destroy = () => animation.destroy();
      },
    );
    return () => {
      stopped = true;
      replay.current = () => {};
      destroy();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label="보내기 완료"
      // Esc 키는 "추가 택배 보내기"와 같아요.
      onCancel={(event) => {
        event.preventDefault();
        onMore();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col bg-background px-5 pb-6 text-foreground outline-none open:flex"
    >
      <div className="mx-auto flex w-full max-w-[536px] flex-1 flex-col items-center justify-center gap-2 text-center">
        <button
          type="button"
          ref={art}
          aria-label="그림 다시 보기"
          onClick={() => replay.current()}
          className="aspect-[240/214] w-[124px] cursor-pointer"
        />
        <p className="text-title font-bold">총 {count}건을 보냈어요</p>
      </div>
      <div className="mx-auto flex w-full max-w-[536px] flex-col gap-2">
        <Link
          href="/history"
          onClick={onHistory}
          className={`${PRIMARY} flex items-center justify-center`}
        >
          주문 기록으로 가기
        </Link>
        <button type="button" onClick={onMore} className={SOFT}>
          추가 택배 보내기
        </button>
      </div>
    </dialog>
  );
}
