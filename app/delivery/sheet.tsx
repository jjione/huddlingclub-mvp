"use client";

// 아래에서 올라오는 창의 틀: 제목은 위에, 버튼은 아래에 고정하고 가운데만 스크롤해요.
import { useEffect, useRef } from "react";
import { useKeyboardFit, useScrollLock } from "@/app/delivery/popup-hooks";
import { Icon } from "@/app/icons";

export function Sheet({
  label,
  title,
  busy,
  onClose,
  onSubmit,
  footer,
  children,
}: {
  label: string;
  title: string;
  // 저장 중에는 닫지 않아요.
  busy: boolean;
  onClose: () => void;
  onSubmit?: () => void;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDialogElement>(null);
  useKeyboardFit(box);
  useScrollLock(true);

  // 회수·할인 창처럼, 글자판 없이 먼저 띄워요. 적는 칸을 누르면 글자판이 올라와요.
  useEffect(() => {
    const dialog = box.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    dialog.focus();
  }, []);

  return (
    <dialog
      ref={box}
      tabIndex={-1}
      aria-label={label}
      // Esc나 뒤로 가기도 닫기와 같아요.
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      // 바깥(어두운 곳)을 누르면 닫아요.
      onClick={(event) => {
        const top = event.currentTarget.getBoundingClientRect().top;
        const outside =
          event.target === event.currentTarget && event.clientY < top;
        if (outside && !busy) onClose();
      }}
      className="sheet-up mx-auto mb-0 mt-auto max-h-[90dvh] [@media(max-height:520px)]:max-h-[calc(100dvh-8px)] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-background p-0 text-foreground outline-none backdrop:bg-foreground/40 open:flex"
    >
      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.();
        }}
      >
        <div className="flex shrink-0 items-center justify-between px-5 pt-5 pb-2">
          <h2 className="text-strong font-bold">{title}</h2>
          <button
            type="button"
            aria-label="닫기"
            className="-mr-2 flex size-12 cursor-pointer items-center justify-center rounded-lg disabled:text-disabled-text"
            disabled={busy}
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-5 py-2">
          {children}
        </div>
        <div className="flex shrink-0 flex-col gap-2 border-t border-line px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      </form>
    </dialog>
  );
}
