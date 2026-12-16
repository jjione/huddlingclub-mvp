"use client";

import { logout } from "@/app/actions";
import { TEXT_BUTTON } from "@/app/ui";
import { clearDraft } from "@/lib/draft-store";

// 로그아웃할 때 휴대폰에 임시 저장한 주문도 함께 지워요.
export function LogoutButton() {
  return (
    <form action={logout} onSubmit={clearDraft}>
      <button type="submit" className={`${TEXT_BUTTON} text-small text-sub`}>
        로그아웃
      </button>
    </form>
  );
}
