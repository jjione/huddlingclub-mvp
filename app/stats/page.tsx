import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadFailed } from "@/app/history/states";
import { LargeToggle } from "@/app/large-toggle";
import { PeriodPicker } from "@/app/stats/period-picker";
import { TabBar } from "@/app/tab-bar";
import { shiftDay, todayInKorea } from "@/lib/days";
import { wonLabel } from "@/lib/delivery-setup";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";
import { kgLabel, sumWeights } from "@/lib/totals";

type SearchParams = Promise<{
  range?: string | string[];
  from?: string | string[];
  to?: string | string[];
}>;

const RANGES = ["week", "month", "half", "custom"] as const;
type Range = (typeof RANGES)[number];

// 날짜 글자가 실제 날짜인지 ("2026-12-09")
function isDay(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    shiftDay(value, 0) === value
  );
}

// 고른 기간의 첫날(포함)과 끝날(포함). 오늘까지만 볼 수 있어요.
function periodOf(
  range: Range,
  today: string,
  fromText: unknown,
  toText: unknown,
) {
  if (range === "week") return { first: shiftDay(today, -6), last: today };
  if (range === "month") return { first: shiftDay(today, -29), last: today };
  if (range === "half") {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() - 6);
    return { first: shiftDay(date.toISOString().slice(0, 10), 1), last: today };
  }
  // 직접: 값이 이상하면 이번 달 1일부터 오늘까지로 보여 줘요. 너무 긴 기간은 1년으로 줄여요.
  const fallback = `${today.slice(0, 7)}-01`;
  let first = isDay(fromText) && fromText <= today ? fromText : fallback;
  let last = isDay(toText) && toText <= today ? toText : today;
  if (last < first) [first, last] = [last, first];
  const limit = shiftDay(last, -365);
  if (first < limit) first = limit;
  return { first, last };
}

// "2026년 12월 16일 ~ 12월 22일"
function rangeText(first: string, last: string) {
  const part = (day: string, withYear: boolean) =>
    `${withYear ? `${day.slice(0, 4)}년 ` : ""}${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  return `${part(first, true)} ~ ${part(last, !sameYear)}`;
}

const TITLES: Record<Range, string> = {
  week: "최근 7일",
  month: "최근 30일",
  half: "최근 6개월",
  custom: "선택한 기간",
};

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

async function Stats({ searchParams }: { searchParams: SearchParams }) {
  // 로그인 확인과 오늘 날짜는 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // proxy.ts와 별개로 화면에서도 로그인을 한 번 더 확인해요.
  if (!auth?.claims) redirect("/login");

  const today = todayInKorea();
  const query = await searchParams;
  const range: Range = RANGES.includes(query.range as Range)
    ? (query.range as Range)
    : "month";
  const { first, last } = periodOf(range, today, query.from, query.to);
  // 끝날 다음 날 0시까지 (끝은 포함하지 않는 날짜)
  const until = shiftDay(last, 1);
  const label = TITLES[range];

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [orders, deliveries, others] = await Promise.all([
    readAll<{ weight: string | null; sale_amount: number | null }>((from, to) =>
      supabase
        .from("sent_orders")
        .select("weight, sale_amount")
        .gte("sent_at", `${first}T00:00:00+09:00`)
        .lt("sent_at", `${until}T00:00:00+09:00`)
        .order("id")
        .range(from, to),
    ),
    readAll<{
      pack_grams: number;
      pack_count: number;
      pack_price: number | null;
    }>((from, to) =>
      supabase
        .from("deliveries")
        .select("pack_grams, pack_count, pack_price")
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

  // 수수료율(%). 설정에서 고칠 수 있고, 없으면 12예요. 자기 것만 돌아와요.
  const { data: settings } = await supabase
    .from("farm_settings")
    .select("fee_percent")
    .maybeSingle();
  const feePercent = Number(settings?.fee_percent ?? 12);

  const select = (
    <PeriodPicker
      range={range}
      first={first}
      last={last}
      today={today}
      text={rangeText(first, last)}
    />
  );

  if (!orders || !deliveries || !others) {
    return (
      <>
        {select}
        <LoadFailed
          message={`${label} 통계를 불러오지 못했어요.`}
          href={`/stats?range=${range}&from=${first}&to=${last}`}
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

  // 금액 (D29): 납품 매출 = 팩 수 × 팩 가격, 택배 매출 = 주문마다 적은 금액.
  // 적지 않은 것은 더하지 않고 개수를 알려 줘요.
  const deliverySales = deliveries.reduce(
    (sum, row) => sum + (row.pack_price ?? 0) * row.pack_count,
    0,
  );
  const unpricedPacks = deliveries.filter(
    (row) => row.pack_count > 0 && !row.pack_price,
  ).length;
  const parcelSales = orders.reduce(
    (sum, row) => sum + (row.sale_amount ?? 0),
    0,
  );
  const noAmountOrders = orders.filter(
    (row) => row.sale_amount === null,
  ).length;
  const sales = deliverySales + parcelSales;
  // 수수료는 매장 납품 금액에서만 떼요. 택배는 직접 파는 것이라 없어요.
  const fee = Math.round((deliverySales * feePercent) / 100);
  const profit = sales - fee;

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
      {sales > 0 && (
        <>
          <ul aria-label={`${label} 금액`} className="mt-2 flex flex-col">
            <Row name="납품 매출" value={wonLabel(deliverySales)} />
            <Row name="택배 매출" value={wonLabel(parcelSales)} />
            <Row
              name={`수수료 (납품 ${feePercent}%)`}
              value={`−${wonLabel(fee)}`}
            />
          </ul>
          <section
            aria-label={`${label} 순수익`}
            className="flex flex-col gap-1 rounded-xl bg-surface px-4 py-4"
          >
            <p className="text-small text-sub">{label} 순수익</p>
            <p>
              <strong className="text-number font-extrabold">
                {profit.toLocaleString("ko-KR")}
              </strong>{" "}
              원
            </p>
          </section>
          {unpricedPacks > 0 && (
            <p className="text-small text-sub">
              가격을 안 적은 납품 {unpricedPacks}칸은 더하지 않았어요.
            </p>
          )}
          {noAmountOrders > 0 && (
            <p className="text-small text-sub">
              금액을 안 적은 택배 {noAmountOrders}건은 더하지 않았어요.
            </p>
          )}
        </>
      )}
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
