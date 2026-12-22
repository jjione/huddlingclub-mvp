import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadFailed } from "@/app/history/states";
import { LargeToggle } from "@/app/large-toggle";
import { MonthSelect } from "@/app/stats/month-select";
import { TabBar } from "@/app/tab-bar";
import { monthOf, todayInKorea } from "@/lib/days";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";
import { kgLabel, sumWeights } from "@/lib/totals";

type SearchParams = Promise<{ month?: string | string[] }>;

// 통계 탭 (S19): 한 달 동안 택배와 납품이 몇 대 몇인지 무게(kg)로 보여 줘요.
// 읽어서 더하기만 해요. 금액·수수료는 넣지 않아요 (D18).
export default function StatsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="flex min-h-11 items-center text-title font-bold">
          통계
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
        <Stats searchParams={searchParams} />
      </Suspense>
      <TabBar current="stats" />
    </main>
  );
}

// 오늘이 속한 달부터 거꾸로 12개월. 주소로 온 달이 더 옛날이면 그 달도 넣어요.
function monthOptions(thisMonth: string, chosen: string) {
  const months: string[] = [];
  const [year, month] = thisMonth.split("-").map(Number);
  for (let back = 0; back < 12; back += 1) {
    const date = new Date(Date.UTC(year, month - 1 - back, 1));
    months.push(date.toISOString().slice(0, 7));
  }
  if (!months.includes(chosen)) months.push(chosen);
  return months.map((value) => ({
    value,
    label: monthOf(`${value}-01`).label,
  }));
}

async function Stats({ searchParams }: { searchParams: SearchParams }) {
  // 로그인 확인과 오늘 날짜는 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // proxy.ts와 별개로 화면에서도 로그인을 한 번 더 확인해요.
  if (!auth?.claims) redirect("/login");

  const thisMonth = todayInKorea().slice(0, 7);
  const asked = (await searchParams).month;
  // 실제 달이고 이번 달보다 뒤가 아닐 때만 써요.
  const month =
    typeof asked === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) &&
    asked <= thisMonth
      ? asked
      : thisMonth;
  const { first, until, label } = monthOf(`${month}-01`);

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [orders, deliveries, others] = await Promise.all([
    readAll<{ weight: string | null }>((from, to) =>
      supabase
        .from("sent_orders")
        .select("weight")
        .gte("sent_at", `${first}T00:00:00+09:00`)
        .lt("sent_at", `${until}T00:00:00+09:00`)
        .order("id")
        .range(from, to),
    ),
    readAll<{ pack_grams: number; pack_count: number }>((from, to) =>
      supabase
        .from("deliveries")
        .select("pack_grams, pack_count")
        .gte("delivery_date", first)
        .lt("delivery_date", until)
        .order("id")
        .range(from, to),
    ),
    readAll<{ grams: number }>((from, to) =>
      supabase
        .from("other_amounts")
        .select("grams")
        .gte("amount_date", first)
        .lt("amount_date", until)
        .order("id")
        .range(from, to),
    ),
  ]);

  const select = (
    <MonthSelect value={month} options={monthOptions(thisMonth, month)} />
  );

  if (!orders || !deliveries || !others) {
    return (
      <>
        {select}
        <LoadFailed
          message={`${label} 통계를 불러오지 못했어요.`}
          href={`/stats?month=${month}`}
        />
      </>
    );
  }

  const parcel = sumWeights(orders.map((row) => row.weight));
  const deliveryGrams = deliveries.reduce(
    (sum, row) => sum + row.pack_grams * row.pack_count,
    0,
  );
  const otherGrams = others.reduce((sum, row) => sum + row.grams, 0);
  const total = parcel.grams + deliveryGrams;

  if (total === 0) {
    return (
      <>
        {select}
        <p className="rounded-xl border border-line-strong px-4 py-6 text-center text-sub">
          {label}에 비율로 볼 기록이 없어요.
        </p>
      </>
    );
  }

  // 10칸으로 나눈 비율. 조금이라도 있으면 최소 1칸은 보여 줘요.
  let parcelPart = Math.round((parcel.grams / total) * 10);
  if (parcel.grams > 0 && parcelPart === 0) parcelPart = 1;
  if (deliveryGrams > 0 && parcelPart === 10) parcelPart = 9;
  const deliveryPart = 10 - parcelPart;

  return (
    <>
      {select}
      <section
        aria-label={`${label} 택배와 납품의 비율`}
        className="flex flex-col gap-3 rounded-xl bg-surface px-4 py-4"
      >
        <p className="text-small text-sub">{label} 택배 : 납품</p>
        <p className="flex items-baseline gap-2">
          <strong className="text-number font-extrabold">{parcelPart}</strong>
          <span>:</span>
          <strong className="text-number font-extrabold">{deliveryPart}</strong>
        </p>
        {/* 글자로도 적혀 있어서, 색을 못 봐도 뜻을 알 수 있어요. */}
        <div
          aria-hidden="true"
          className="flex h-3 overflow-hidden rounded-md border border-line-strong"
        >
          <span className="bg-foreground" style={{ flex: parcelPart }} />
          <span className="bg-background" style={{ flex: deliveryPart }} />
        </div>
      </section>
      <ul aria-label={`${label} 무게`} className="flex flex-col">
        <Row name="택배" value={kgLabel(parcel.grams)} />
        <Row name="납품" value={kgLabel(deliveryGrams)} />
        <Row name="합계" value={kgLabel(total)} strong />
      </ul>
      {parcel.unknown > 0 && (
        <p className="text-small text-sub">
          택배 무게 미확인 {parcel.unknown}건은 더하지 않았어요.
        </p>
      )}
      {otherGrams > 0 && (
        <p className="text-small text-sub">
          후숙·직접 배송 등 기타 {kgLabel(otherGrams)}은 비율에 넣지 않았어요.
        </p>
      )}
    </>
  );
}

// 이름은 왼쪽, 숫자는 오른쪽에 맞춰요.
function Row({
  name,
  value,
  strong = false,
}: {
  name: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <li
      className={`flex min-h-12 items-center justify-between border-t border-line ${strong ? "font-bold" : ""}`}
    >
      <span>{name}</span>
      <span>{value}</span>
    </li>
  );
}
