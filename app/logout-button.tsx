"use client";

import { useState } from "react";
import { logout } from "@/app/actions";
import { PRIMARY, TEXT_BUTTON } from "@/app/ui";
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
        // "보냈는지 확인" 창과 같은 모양이에요. Esc로도 닫혀요.
        <dialog
          ref={(box) => {
            if (box && !box.open) box.showModal();
          }}
          aria-label="로그아웃 확인"
          onClose={() => setAsking(false)}
          className="sheet-up mx-auto mb-6 mt-auto w-[calc(100%-40px)] max-w-[536px] flex-col gap-4 rounded-xl bg-background p-4 text-foreground backdrop:bg-[rgb(0_17_20/0.4)] open:flex"
        >
          <p className="font-bold">로그아웃할까요?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAsking(false)}
              className="min-h-14 flex-1 cursor-pointer rounded-lg border border-line-strong bg-background px-4 font-bold"
            >
              취소
            </button>
            <button
              type="submit"
              className={`${PRIMARY} flex-1 cursor-pointer`}
            >
              로그아웃
            </button>
          </div>
        </dialog>
      )}
    </form>
  );
}
