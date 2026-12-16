import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LargeToggle } from "@/app/large-toggle";
import { LogoutButton } from "@/app/logout-button";
import { PasteBoard } from "@/app/paste-board";
import { ScreenLinks } from "@/app/screen-links";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4">
      <Suspense fallback={<PasteLoading />}>
        <PasteScreen />
      </Suspense>
    </main>
  );
}

// 불러오는 동안에도 메뉴와 제목은 같은 자리에 둬요.
function PasteLoading() {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <ScreenLinks current="/" />
        <LogoutButton />
      </div>
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-title font-bold">주문 붙여넣기</h1>
        <LargeToggle />
      </header>
      <p className="text-center text-small text-sub">확인 중 · · ·🫐</p>
    </>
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
      <div className="flex items-center justify-between gap-2">
        <ScreenLinks current="/" />
        <LogoutButton />
      </div>
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-title font-bold">주문 붙여넣기</h1>
        <LargeToggle />
      </header>
      <PasteBoard />
    </>
  );
}
