import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DayNav } from "@/app/day-nav";
import { HistoryList } from "@/app/history/day-orders";
import { NextMissing } from "@/app/next-missing";
import { ExportButton, ExportFallback } from "@/app/history/export-button";
import { ListLoading, LoadFailed, TotalsLoading } from "@/app/history/states";
import { BackToCalendar, HideFromCalendar } from "@/app/from-calendar";
import { TabBar } from "@/app/tab-bar";
import { ToTop } from "@/app/to-top";
import {
  dayInKorea,
  monthOf,
  readDay,
  shiftDay,
  todayInKorea,
} from "@/lib/days";
import { formatPhone, formatWeight } from "@/lib/parse-orders";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";
import { keepBack, statsHref } from "@/lib/stats-return";
import { kgLabel, sumWeights } from "@/lib/totals";
import { Icon } from "@/app/icons";
import { PAGE, SHORT_DIVIDER } from "@/app/ui";

type Row = {
  id: string;
  recipient_name: string | null;
  phone: string | null;
  address: string | null;
  postcode: string | null;
  weight: string | null;
  sender_name: string | null;
  sale_amount: number | null;
};

// fix=1은 통계에서 "금액 안 적은 주문"을 눌러 온 경우예요.
type SearchParams = Promise<{
  date?: string | string[];
  fix?: string | string[];
  // back은 돌아갈 통계의 기간이에요.
  back?: string | string[];
  from?: string | string[];
}>;

export default function HistoryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className={PAGE}>
      <Suspense>
        <BackToCalendar />
      </Suspense>
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center">
          <Suspense>
            <HideFromCalendar>
              {/* 택배(붙여넣기) 화면으로 돌아가요. */}
              <Link
                href="/"
                aria-label="주문 붙여넣기로 돌아가기"
                className="-ml-2 flex size-11 items-center justify-center"
              >
                <Icon name="left" />
              </Link>
            </HideFromCalendar>
          </Suspense>
          <h1 className="text-title font-bold">주문 기록</h1>
        </div>
        <span className="flex items-center gap-3">
          <Suspense fallback={<ExportFallback />}>
            <ExportButton />
          </Suspense>
        </span>
      </header>
      <Suspense fallback={<ListLoading />}>
        <History searchParams={searchParams} />
      </Suspense>
      <ToTop />
      <TabBar current="parcel" />
    </main>
  );
}

async function History({ searchParams }: { searchParams: SearchParams }) {
  // 로그인 확인과 오늘 날짜는 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  // 주소창에는 날짜만 담아요. 고객 정보는 넣지 않아요.
  const today = todayInKorea();
  const query = await searchParams;
  const day = readDay(query.date, today);
  const fix = query.fix === "1";
  const from = query.from === "calendar" ? "calendar" : "";

  // 날짜를 고르지 않고 열었는데 오늘 보낸 것이 없으면, 마지막으로 보낸 날을 보여 줘요.
  if (!query.date && !fix) {
    const latest = await supabase
      .from("sent_orders")
      .select("sent_at")
      .order("sent_at", { ascending: false })
      .limit(1);
    const sentAt = latest.data?.[0]?.sent_at;
    const last = sentAt ? dayInKorea(sentAt) : null;
    if (last && last < today) redirect(`/history?date=${last}`);
  }

  return (
    <>
      {/* key가 바뀌면 다시 "불러오는 중"을 보여 줘요. */}
      <Suspense key={day.slice(0, 7)} fallback={<TotalsLoading />}>
        <MonthTotals day={day} />
      </Suspense>
      <DayNav base="/history" day={day} today={today} from={from} />
      <Suspense key={day} fallback={<ListLoading />}>
        <DayOrders day={day} fix={fix} back={query.back} />
      </Suspense>
    </>
  );
}

// 보고 있는 날짜가 속한 달의 택배 합계
async function MonthTotals({ day }: { day: string }) {
  const supabase = await createClient();
  const { first, until, label } = monthOf(day);
  const orders = await readAll<{ weight: string | null }>((from, to) =>
    supabase
      .from("sent_orders")
      .select("weight")
      .gte("sent_at", `${first}T00:00:00+09:00`)
      .lt("sent_at", `${until}T00:00:00+09:00`)
      .order("id")
      .range(from, to),
  );
  const parcel = orders && sumWeights(orders.map((row) => row.weight));

  if (!parcel) {
    return (
      <LoadFailed
        message={`${label} 합계를 불러오지 못했어요.`}
        href={`/history?date=${day}`}
        // 목록도 실패하면 아래 버튼 하나만 남겨요.
        hideRetryIfListFailed
      />
    );
  }

  // kg 글자는 작게, 숫자만 크게
  const [, weight, unit] = kgLabel(parcel.grams).match(/^([\d.,]+)(.*)$/) ?? [
    "",
    kgLabel(parcel.grams),
    "",
  ];

  return (
    <div className="rounded-xl border border-line bg-background px-4 py-3">
      {/* 연도까지 늘 적어요 (예: 2026년 12월 택배). */}
      <h2 className="text-small text-sub">{label} 택배</h2>
      <div className="flex items-center">
        <div className="flex items-center">
          <p className="pr-4">
            <strong className="text-number font-extrabold">
              {parcel.count}
            </strong>{" "}
            건
          </p>
          <p className={`${SHORT_DIVIDER} pl-4`}>
            <strong className="text-number font-extrabold">{weight}</strong>{" "}
            {unit}
          </p>
        </div>
        {/* 남는 자리에만 블루베리를 두고, 50px보다 좁으면 숨겨요. */}
        <div aria-hidden="true" className="@container min-w-0 flex-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/blueberry/parcel-peek.svg"
            alt=""
            width={132}
            height={112}
            className="-mt-6 -mb-2 ml-auto hidden h-auto w-full max-w-[5.25rem] @min-[50px]:block"
          />
        </div>
      </div>
      {parcel.unknown > 0 && (
        <p className="text-small text-sub">무게 미확인 {parcel.unknown}건</p>
      )}
    </div>
  );
}

async function DayOrders({
  day,
  fix,
  back,
}: {
  day: string;
  fix: boolean;
  back?: string | string[];
}) {
  const supabase = await createClient();
  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const { data, error } = await supabase
    .from("sent_orders")
    .select(
      "id, recipient_name, phone, address, postcode, weight, sender_name, sale_amount",
    )
    .gte("sent_at", `${day}T00:00:00+09:00`)
    .lt("sent_at", `${shiftDay(day, 1)}T00:00:00+09:00`)
    .order("sent_at", { ascending: false })
    .order("id");

  if (error) {
    return (
      <LoadFailed
        list
        message="기록을 불러오지 못했어요. 다시 확인해 주세요."
        href={`/history?date=${day}`}
      />
    );
  }

  // 비어 있는 모양도 HistoryList가 그려요. 마지막 기록을 지워도 알림이 남아요.
  const rows = data as Row[];

  // 이 날을 다 적었으면, 금액이 없는 가장 최근 날을 찾아 안내해요.
  let next: string | null = null;
  const done = fix && !rows.some((row) => row.sale_amount === null);
  if (done) {
    const missing = await supabase
      .from("sent_orders")
      .select("sent_at")
      .is("sale_amount", null)
      .order("sent_at", { ascending: false })
      .limit(1);
    const sentAt = missing.data?.[0]?.sent_at;
    next = sentAt
      ? `/history?date=${dayInKorea(sentAt)}&fix=1${keepBack(back)}`
      : null;
  }

  // 날짜를 옮기면 체크한 것이 남지 않게 key에 날짜를 둬요.
  const list = (
    <HistoryList
      key={day}
      fix={fix}
      total={sumWeights(rows.map((row) => row.weight))}
      orders={rows.map((row) => ({
        id: row.id,
        amount: row.sale_amount,
        order: {
          name: row.recipient_name ?? "",
          phone: formatPhone(row.phone ?? ""),
          address: row.address ?? "",
          postcode: row.postcode ?? "",
          weight: formatWeight(row.weight ?? ""),
          sender: row.sender_name ?? "",
        },
      }))}
    />
  );
  return (
    <>
      {list}
      {done && <NextMissing href={next} what="금액" back={statsHref(back)} />}
    </>
  );
}
