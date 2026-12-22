import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DayNav } from "@/app/day-nav";
import { LargeToggle } from "@/app/large-toggle";
import { TabBar } from "@/app/tab-bar";
import { readDay, todayInKorea } from "@/lib/days";
import { createClient } from "@/lib/supabase/server";

type SearchParams = Promise<{ date?: string | string[] }>;

// 납품 탭 (S21). 날짜를 고르면 그날 화면이 열려요. 아직 적을 칸은 없어요.
export default function DeliveryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="flex min-h-11 items-center text-title font-bold">
          납품
        </h1>
        <LargeToggle />
      </header>
      <Suspense
        fallback={
          <p role="status" className="text-center text-small text-sub">
            확인 중 · · ·🫐
          </p>
        }
      >
        <DeliveryDay searchParams={searchParams} />
      </Suspense>
      <TabBar current="delivery" />
    </main>
  );
}

async function DeliveryDay({ searchParams }: { searchParams: SearchParams }) {
  // 로그인 확인과 오늘 날짜는 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // proxy.ts와 별개로 화면에서도 로그인을 한 번 더 확인해요.
  if (!auth?.claims) redirect("/login");

  // 주소창에는 날짜만 담아요.
  const today = todayInKorea();
  const day = readDay((await searchParams).date, today);

  return (
    <>
      <DayNav base="/delivery" day={day} today={today} />
      <p className="py-8 text-center text-sub">이 날 적은 기록이 없어요.</p>
    </>
  );
}
