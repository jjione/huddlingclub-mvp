import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LargeToggle } from "@/app/large-toggle";
import { PasteBoard } from "@/app/paste-board";
import { TabBar } from "@/app/tab-bar";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/app/icons";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4">
      <Suspense fallback={<PasteLoading />}>
        <PasteScreen />
      </Suspense>
      <TabBar current="parcel" />
    </main>
  );
}

// 불러오는 동안에도 메뉴와 제목은 같은 자리에 둬요.
function PasteLoading() {
  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-title font-bold">주문 붙여넣기</h1>
        <span className="flex items-center gap-3">
          <Link
            href="/history"
            className="flex min-h-11 items-center text-small text-sub"
          >
            주문 기록
            <Icon name="right" className="size-5" />
          </Link>
          <LargeToggle />
        </span>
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
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-title font-bold">주문 붙여넣기</h1>
        <span className="flex items-center gap-3">
          <Link
            data-coach="history"
            href="/history"
            className="flex min-h-11 items-center text-small text-sub"
          >
            주문 기록
            <Icon name="right" className="size-5" />
          </Link>
          <LargeToggle />
        </span>
      </header>
      <PasteBoard />
    </>
  );
}
