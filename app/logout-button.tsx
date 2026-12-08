"use client";

import { logout } from "@/app/actions";
import { clearDraft } from "@/lib/draft-store";

// 로그아웃할 때 휴대폰에 임시 저장한 주문도 함께 지워요.
export function LogoutButton() {
  return (
    <form action={logout} onSubmit={clearDraft}>
      <button type="submit" className="rounded border border-gray-400 px-3 py-1">
        로그아웃
      </button>
    </form>
  );
}
