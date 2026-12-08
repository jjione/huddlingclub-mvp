import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import { PasteBoard } from "@/app/paste-board";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4">
      <Suspense fallback={<p>불러오는 중…</p>}>
        <PasteScreen />
      </Suspense>
    </main>
  );
}

// proxy.ts와 별개로 화면에서도 로그인을 한 번 더 확인해요.
async function PasteScreen() {
  // 로그인 확인은 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">주문 붙여넣기</h1>
        <form action={logout}>
          <button type="submit" className="rounded border border-gray-400 px-3 py-1">
            로그아웃
          </button>
        </form>
      </header>
      <PasteBoard />
    </>
  );
}
