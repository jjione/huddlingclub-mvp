import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadFailed } from "@/app/history/states";
import { Icon } from "@/app/icons";
import { LargeToggle } from "@/app/large-toggle";
import { Diary } from "@/app/stats/diary";
import { TabBar } from "@/app/tab-bar";
import { monthOf, todayInKorea } from "@/lib/days";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";

type SearchParams = Promise<{
  month?: string | string[];
  day?: string | string[];
}>;

// 통계 안의 달력 화면. 기록이 있는 날을 보고, 그날 기록으로 가요 (D29).
export default function CalendarPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center">
          <Link
            href="/stats"
            aria-label="통계로 돌아가기"
            className="-ml-2 flex size-11 items-center justify-center"
          >
            <Icon name="left" />
          </Link>
          <h1 className="text-title font-bold">달력</h1>
        </div>
        <LargeToggle />
      </header>
      <Suspense
        fallback={
          <p role="status" className="text-center text-small text-sub">
            확인 중 · · ·🫐
          </p>
        }
      >
        <Calendar searchParams={searchParams} />
      </Suspense>
      <TabBar current="stats" />
    </main>
  );
}

async function Calendar({ searchParams }: { searchParams: SearchParams }) {
  // 로그인 확인과 오늘 날짜는 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  // 고른 달과 날. 이상한 값이면 이번 달·오늘로 보여 줘요.
  const today = todayInKorea();
  const query = await searchParams;
  const thisMonth = today.slice(0, 7);
  const month =
    typeof query.month === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(query.month) &&
    query.month <= thisMonth
      ? query.month
      : thisMonth;
  const day =
    typeof query.day === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(query.day) &&
    query.day.startsWith(month) &&
    query.day <= today
      ? query.day
      : month === thisMonth
        ? today
        : null;
  const { first, until } = monthOf(`${month}-01`);

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [orders, deliveries] = await Promise.all([
    readAll<{ sent_at: string; weight: string | null }>((from, to) =>
      supabase
        .from("sent_orders")
        .select("sent_at, weight")
        .gte("sent_at", `${first}T00:00:00+09:00`)
        .lt("sent_at", `${until}T00:00:00+09:00`)
        .order("id")
        .range(from, to),
    ),
    readAll<{
      delivery_date: string;
      pack_grams: number;
      pack_count: number;
    }>((from, to) =>
      supabase
        .from("deliveries")
        .select("delivery_date, pack_grams, pack_count")
        .gte("delivery_date", first)
        .lt("delivery_date", until)
        .order("id")
        .range(from, to),
    ),
  ]);

  if (!orders || !deliveries) {
    return (
      <LoadFailed
        message="달력을 불러오지 못했어요."
        href={`/stats/calendar?month=${month}`}
      />
    );
  }

  return (
    <Diary
      month={month}
      day={day}
      today={today}
      orders={orders}
      deliveries={deliveries}
    />
  );
}
