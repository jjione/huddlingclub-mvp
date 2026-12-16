import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DayNav } from "@/app/day-nav";
import { HistoryList } from "@/app/history/day-orders";
import { ScreenLinks } from "@/app/screen-links";
import { monthOf, readDay, shiftDay, todayInKorea } from "@/lib/days";
import { formatPhone, formatWeight } from "@/lib/parse-orders";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";
import { kgLabel, sumWeights } from "@/lib/totals";

type Row = {
  id: string;
  recipient_name: string | null;
  phone: string | null;
  address: string | null;
  postcode: string | null;
  weight: string | null;
  sender_name: string | null;
};

type SearchParams = Promise<{ date?: string | string[] }>;

export default function HistoryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4">
      <ScreenLinks current="/history" />
      <h1 className="text-xl font-bold">보낸 기록</h1>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <History searchParams={searchParams} />
      </Suspense>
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
  const day = readDay((await searchParams).date, today);

  return (
    <>
      <DayNav base="/history" day={day} today={today} />
      <MonthTotals day={day} />
      <DayOrders day={day} />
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

  return (
    <p className="rounded bg-gray-500/10 p-3 font-bold">
      {label} 택배{" "}
      {parcel
        ? `${parcel.count}건 · ${kgLabel(parcel.grams)}`
        : "합계를 불러오지 못했어요"}
      {parcel && parcel.unknown > 0 && ` (무게 미확인 ${parcel.unknown}건)`}
    </p>
  );
}

async function DayOrders({ day }: { day: string }) {
  const supabase = await createClient();
  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const { data, error } = await supabase
    .from("sent_orders")
    .select(
      "id, recipient_name, phone, address, postcode, weight, sender_name",
    )
    .gte("sent_at", `${day}T00:00:00+09:00`)
    .lt("sent_at", `${shiftDay(day, 1)}T00:00:00+09:00`)
    .order("sent_at", { ascending: false })
    .order("id");

  if (error) {
    return (
      <div role="alert" className="flex flex-col gap-2 rounded border p-3">
        <p>기록을 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요.</p>
        {/* 새로 불러와야 하므로 일반 링크를 써요. */}
        <a href={`/history?date=${day}`} className="underline">
          다시 불러오기
        </a>
      </div>
    );
  }

  const rows = data as Row[];
  if (!rows.length) {
    return <p className="text-center">이 날은 보낸 택배가 없어요.</p>;
  }

  // 날짜를 옮기면 체크한 것이 남지 않게 key에 날짜를 둬요.
  return (
    <HistoryList
      key={day}
      total={sumWeights(rows.map((row) => row.weight))}
      orders={rows.map((row) => ({
        id: row.id,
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
}
