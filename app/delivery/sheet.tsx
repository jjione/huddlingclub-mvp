"use client";

// 아래에서 올라오는 창의 틀: 제목은 위에, 버튼은 아래에 고정하고 가운데만 스크롤해요.
import { useRef } from "react";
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
  const box = useRef<HTMLFormElement>(null);
  useKeyboardFit(box);
  useScrollLock(true);

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-foreground/40"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <form
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="sheet-up flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-2xl bg-background"
        onClick={(event) => event.stopPropagation()}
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
    </div>
  );
}
