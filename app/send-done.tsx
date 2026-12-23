"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { PRIMARY } from "@/app/ui";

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
  const art = useRef<HTMLDivElement>(null);
  // 비행기가 날아간 뒤(또는 움직임을 줄인 휴대폰)에는 검정 체크를 보여 줘요.
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    dialog.focus();
  }, []);

  useEffect(() => {
    let stopped = false;
    let destroy = () => {};
    async function play() {
      // 움직임을 줄이도록 설정한 휴대폰에는 체크만 보여 줘요.
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setFinished(true);
        return;
      }
      try {
        const [{ default: lottie }, { default: data }] = await Promise.all([
          import("lottie-web/build/player/lottie_light"),
          import("@/lib/send-done-animation.json"),
        ]);
        if (stopped || !art.current) return;
        const animation = lottie.loadAnimation({
          container: art.current,
          renderer: "svg",
          loop: false,
          autoplay: true,
          // 로티가 받은 자료를 고쳐 쓰기 때문에 복사해서 넘겨요.
          animationData: structuredClone(data),
        });
        animation.addEventListener("complete", () => setFinished(true));
        destroy = () => animation.destroy();
      } catch {
        // 그림을 못 불러와도 체크는 보여 줘요.
        setFinished(true);
      }
    }
    play();
    return () => {
      stopped = true;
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
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-2 text-center">
        <div aria-hidden="true" className="relative size-72">
          <div ref={art} className="size-full" />
          {finished && (
            <span className="absolute inset-0 m-auto flex size-24 items-center justify-center rounded-full bg-foreground text-background">
              <Icon name="check" className="size-14" />
            </span>
          )}
        </div>
        <p className="text-title font-bold">총 {count}건을 보냈어요</p>
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-2">
        <Link
          href="/history"
          onClick={onHistory}
          className={`${PRIMARY} flex items-center justify-center`}
        >
          기록으로 가기
        </Link>
        <button
          type="button"
          onClick={onMore}
          className="min-h-12 cursor-pointer rounded-lg border border-line-strong bg-background px-4 font-bold"
        >
          추가 택배 보내기
        </button>
      </div>
    </dialog>
  );
}
