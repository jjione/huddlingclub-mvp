"use client";

import { useState } from "react";
import { logout } from "@/app/actions";
import { TEXT_BUTTON } from "@/app/ui";
import { clearDraft } from "@/lib/draft-store";

// 로그아웃할 때 휴대폰에 임시 저장한 주문도 함께 지워요.
// 실수로 눌러 비밀번호를 다시 찾지 않게, 늘 한 번 물어봐요.
export function LogoutButton({ className = "" }: { className?: string }) {
  const [asking, setAsking] = useState(false);

  return (
    <form
      action={logout}
      onSubmit={(event) => {
        if (!asking) {
          event.preventDefault();
          setAsking(true);
          return;
        }
        clearDraft();
      }}
    >
      <button
        type="submit"
        disabled={asking}
        className={className || `${TEXT_BUTTON} text-small text-sub`}
      >
        로그아웃
      </button>
      {asking && (
        <div
          role="alertdialog"
          aria-label="로그아웃 확인"
          className="fixed inset-x-5 bottom-6 z-20 mx-auto flex max-w-[536px] flex-col gap-2 rounded-xl border border-foreground bg-background p-4"
        >
          <p className="text-title font-bold">로그아웃할까요?</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setAsking(false)}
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
