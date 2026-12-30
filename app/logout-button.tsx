"use client";

import { useState } from "react";
import { logout } from "@/app/actions";
import { markSplashSeen } from "@/app/login/splash-seen";
import { TEXT_BUTTON } from "@/app/ui";
import { clearDraft, getDraft } from "@/lib/draft-store";

// 로그아웃할 때 휴대폰에 임시 저장한 주문도 함께 지워요.
// 아직 저장하지 않은 보낸 기록이 있으면 먼저 물어봐요. 없으면 묻지 않아요.
export function LogoutButton({ className = "" }: { className?: string }) {
  // 물어보는 중이면 저장 안 한 기록의 건수
  const [unsaved, setUnsaved] = useState(0);

  return (
    <form
      action={logout}
      onSubmit={(event) => {
        const count = getDraft().pending?.orders.length ?? 0;
        if (count && !unsaved) {
          event.preventDefault();
          setUnsaved(count);
          return;
        }
        clearDraft();
        // 같은 실행에서 다시 로그인 화면에 와도 시작 화면은 건너뛰어요.
        markSplashSeen();
      }}
    >
      <button
        type="submit"
        disabled={unsaved > 0}
        className={className || `${TEXT_BUTTON} text-small text-sub`}
      >
        로그아웃
      </button>
      {unsaved > 0 && (
        <div
          role="alertdialog"
          aria-label="로그아웃 확인"
          className="fixed inset-x-5 bottom-6 z-20 mx-auto flex max-w-[536px] flex-col gap-2 rounded-xl border border-foreground bg-background p-4"
        >
          <p className="text-strong font-bold">
            저장하지 않은 기록이 있어요. 그래도 로그아웃할까요?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setUnsaved(0)}
              className={`${TEXT_BUTTON} font-normal`}
            >
              취소
            </button>
            <button type="submit" className={`${TEXT_BUTTON} text-error`}>
              로그아웃
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
