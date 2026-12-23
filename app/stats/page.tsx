import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadFailed } from "@/app/history/states";
import { Icon } from "@/app/icons";
import { LargeToggle } from "@/app/large-toggle";
import { Diary } from "@/app/stats/diary";
import { PeriodPicker } from "@/app/stats/period-picker";
import { TabBar } from "@/app/tab-bar";
import { dayInKorea, monthOf, shiftDay, todayInKorea } from "@/lib/days";
import { wonLabel } from "@/lib/delivery-setup";
import { readAll } from "@/lib/read-all";
import { freeShippingCount, SHIPPING_PER_ORDER } from "@/lib/sale-price";
import { createClient } from "@/lib/supabase/server";
import { kgLabel, sumWeights } from "@/lib/totals";

type SearchParams = Promise<{
  range?: string | string[];
  from?: string | string[];
  to?: string | string[];
  month?: string | string[];
  day?: string | string[];
}>;

// 펼친 설명의 한 줄. 객체면 가운데의 건수를 눌러서 고치러 갈 수 있어요.
type Line =
  | string
  | { before: string; count: string; after: string; href: string; go: string };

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

  // 다이어리 달과 고른 날. 이상한 값이면 이번 달·오늘로 보여 줘요.
  const thisMonth = today.slice(0, 7);
  const month =
    typeof query.month === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(query.month) &&
    query.month <= thisMonth
      ? query.month
      : thisMonth;
  const day =
    isDay(query.day) && query.day.startsWith(month) && query.day <= today
      ? query.day
      : month === thisMonth
        ? today
        : null;
  const diaryMonth = monthOf(`${month}-01`);
  const rest = `&range=${range}&from=${first}&to=${last}`;

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [orders, deliveries, others, monthOrders, monthDeliveries] =
    await Promise.all([
      readAll<{
        sent_at: string;
        weight: string | null;
        sale_amount: number | null;
        sender_name: string | null;
        phone: string | null;
      }>((from, to) =>
        supabase
          .from("sent_orders")
          .select("sent_at, weight, sale_amount, sender_name, phone")
          .gte("sent_at", `${first}T00:00:00+09:00`)
          .lt("sent_at", `${until}T00:00:00+09:00`)
          .order("id")
          .range(from, to),
      ),
      readAll<{
        delivery_date: string;
        pack_grams: number;
        pack_count: number;
        pack_price: number | null;
      }>((from, to) =>
        supabase
          .from("deliveries")
          .select("delivery_date, pack_grams, pack_count, pack_price")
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
      // 다이어리: 고른 달의 보낸 시각·무게와 납품
      readAll<{ sent_at: string; weight: string | null }>((from, to) =>
        supabase
          .from("sent_orders")
          .select("sent_at, weight")
          .gte("sent_at", `${diaryMonth.first}T00:00:00+09:00`)
          .lt("sent_at", `${diaryMonth.until}T00:00:00+09:00`)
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
          .gte("delivery_date", diaryMonth.first)
          .lt("delivery_date", diaryMonth.until)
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

  const picker = (
    <PeriodPicker
      first={first}
      last={last}
      today={today}
      text={rangeText(first, last)}
      keep={`month=${month}${day ? `&day=${day}` : ""}&`}
    />
  );
  const diary =
    monthOrders && monthDeliveries ? (
      <Diary
        month={month}
        day={day}
        today={today}
        orders={monthOrders}
        deliveries={monthDeliveries}
        rest={rest}
      />
    ) : (
      <p className="text-small text-sub">다이어리를 불러오지 못했어요.</p>
    );

  if (!orders || !deliveries || !others) {
    return (
      <>
        {picker}
        <LoadFailed
          message="통계를 불러오지 못했어요."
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
  // 배송비: 무료배송(같은 사람 2kg 이상)한 건만 건당 4,000원이 농장 비용이에요.
  const freeShipped = freeShippingCount(
    orders.map((row) => ({
      day: dayInKorea(row.sent_at),
      sender: row.sender_name,
      phone: row.phone,
      weight: row.weight,
      amount: row.sale_amount,
    })),
  );
  const shipping = freeShipped * SHIPPING_PER_ORDER;
  // 수수료는 매장 납품 금액에서만 떼요. 택배는 직접 파는 것이라 없어요.
  const fee = Math.round((deliverySales * feePercent) / 100);
  const profit = sales - fee - shipping;

  if (total === 0 && sales === 0) {
    return (
      <>
        {picker}
        <p className="rounded-xl border border-line-strong px-4 py-6 text-center text-sub">
          이 기간에는 택배와 로컬 매장 기록이 없어요.
        </p>
        {diary}
      </>
    );
  }

  // 제목에 붙이는 짧은 기간: 11/23~12/22
  const short = (day: string) =>
    `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;
  const shortRange = `${short(first)}~${short(last)}`;
  // 안 적은 곳 중 가장 최근 날짜: 눌러서 바로 고치러 가요.
  const missingAmountDay = orders
    .filter((row) => row.sale_amount === null)
    .map((row) => dayInKorea(row.sent_at))
    .sort()
    .at(-1);
  const unpricedDay = deliveries
    .filter((row) => row.pack_count > 0 && !row.pack_price)
    .map((row) => row.delivery_date)
    .sort()
    .at(-1);
  // 펼쳤을 때 보여 줄 계산식 (글 대신 숫자로)
  const parcelLines = [
    `보낸 주문 ${orders.length - parcel.unknown}건 = ${kgLabel(parcel.grams)}`,
    ...(parcel.unknown > 0
      ? [`무게를 못 읽은 ${parcel.unknown}건은 빠졌어요.`]
      : []),
  ];
  const packTotals = new Map<number, number>();
  for (const row of deliveries) {
    packTotals.set(
      row.pack_grams,
      (packTotals.get(row.pack_grams) ?? 0) + row.pack_count,
    );
  }
  const deliveryLines = [
    ...[...packTotals]
      .sort((a, b) => a[0] - b[0])
      .map(
        ([grams, count]) =>
          `${grams}g × ${count}팩 = ${kgLabel(grams * count)}`,
      ),
    ...(otherGrams > 0
      ? [`후숙·직접 배송 등 기타 ${kgLabel(otherGrams)}은 넣지 않았어요.`]
      : []),
  ];
  const priceTotals = new Map<string, number>();
  for (const row of deliveries) {
    if (!row.pack_price) continue;
    const key = `${row.pack_grams}|${row.pack_price}`;
    priceTotals.set(key, (priceTotals.get(key) ?? 0) + row.pack_count);
  }
  const deliverySalesLines: Line[] = [
    ...[...priceTotals].map(([key, count]) => {
      const [grams, price] = key.split("|").map(Number);
      return `${grams}g · ${wonLabel(price)} × ${count}팩`;
    }),
    ...(unpricedPacks > 0
      ? [
          {
            before: "안 적음",
            count: `${unpricedPacks}칸`,
            after: "",
            href: `/delivery?date=${unpricedDay}&fix=1`,
            go: "가격 적으러 가기",
          },
        ]
      : []),
  ];
  const parcelSalesLines: Line[] = [
    ...(orders.length > noAmountOrders
      ? [`${orders.length - noAmountOrders}건`]
      : []),
    ...(noAmountOrders > 0
      ? [
          {
            before: "안 적음",
            count: `${noAmountOrders}건`,
            after: "",
            href: `/history?date=${missingAmountDay}&fix=1`,
            go: "금액 적으러 가기",
          },
        ]
      : []),
  ];
  const showMoney = sales > 0 || noAmountOrders > 0 || unpricedPacks > 0;

  return (
    <>
      {picker}
      {/* 순수익은 맨 위에: 이 화면에서 가장 알고 싶은 숫자예요. */}
      <section
        aria-label="순수익"
        className="flex flex-col gap-1 rounded-xl bg-surface px-4 py-4"
      >
        <p className="text-small text-sub">순수익</p>
        {sales > 0 ? (
          <>
            <p>
              <strong className="text-number font-extrabold">
                {profit.toLocaleString("ko-KR")}
              </strong>{" "}
              원
            </p>
          </>
        ) : (
          <p className="text-sub">
            금액을 적으면 여기에 순수익이 보여요. 택배는 보낼 때 1kg 가격을
            적고, 로컬 매장은 팩 가격을 적어요.
          </p>
        )}
      </section>

      {diary}

      {showMoney && (
        <>
          <h2 className="mt-2 font-bold">
            금액{" "}
            <span className="text-small font-normal text-sub">
              {shortRange}
            </span>
          </h2>
          <GroupTitle name="매출" value={wonLabel(sales)} />
          <ul aria-label="매출" className="flex flex-col pl-3">
            <Row
              name="로컬 매장"
              value={
                deliverySales === 0 && unpricedPacks > 0
                  ? "아직 안 적음"
                  : wonLabel(deliverySales)
              }
              lines={deliverySalesLines}
            />
            <Row
              name="택배"
              value={
                parcelSales === 0 && noAmountOrders > 0
                  ? "아직 안 적음"
                  : wonLabel(parcelSales)
              }
              lines={parcelSalesLines}
            />
          </ul>
          <GroupTitle name="비용" value={`−${wonLabel(fee + shipping)}`} />
          <ul aria-label="비용" className="flex flex-col pl-3">
            <Row
              name={`수수료 ${feePercent}%`}
              value={`−${wonLabel(fee)}`}
              lines={[`${wonLabel(deliverySales)} × ${feePercent}%`]}
            />
            {shipping > 0 && (
              <Row
                name="배송비"
                value={`−${wonLabel(shipping)}`}
                lines={[
                  `무료배송 ${freeShipped}건 × ${wonLabel(SHIPPING_PER_ORDER)}`,
                ]}
              />
            )}
          </ul>
        </>
      )}

      <h2 className="mt-2 font-bold">
        무게{" "}
        <span className="text-small font-normal text-sub">{shortRange}</span>
      </h2>
      <ul aria-label="무게" className="flex flex-col">
        <Row name="택배" value={kgLabel(parcel.grams)} lines={parcelLines} />
        <Row
          name="로컬 매장"
          value={kgLabel(deliveryGrams)}
          lines={deliveryLines}
        />
        <Row
          name="합계"
          value={kgLabel(total)}
          strong
          lines={[
            `${kgLabel(parcel.grams)} + ${kgLabel(deliveryGrams)} = ${kgLabel(total)}`,
          ]}
        />
      </ul>
    </>
  );
}

// 금액 묶음의 제목과 합. 오른쪽 여백은 아래 줄의 ∨ 자리만큼이에요.
function GroupTitle({ name, value }: { name: string; value: string }) {
  return (
    <p className="flex min-h-10 items-center justify-between border-t border-line-strong pr-6 font-bold">
      <span>{name}</span>
      <span>{value}</span>
    </p>
  );
}

// 이름은 왼쪽, 숫자는 오른쪽. 누르면 숫자의 기준이 펼쳐져요.
function Row({
  name,
  value,
  lines,
  strong = false,
}: {
  name: string;
  value: string;
  lines: Line[];
  strong?: boolean;
}) {
  return (
    <li className="border-t border-line">
      <details className="group">
        <summary
          className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden ${strong ? "font-bold" : ""}`}
        >
          <span>{name}</span>
          <span className="flex items-center gap-1">
            {value}
            <Icon
              name="down"
              className="size-5 text-sub transition-transform group-open:rotate-180"
            />
          </span>
        </summary>
        <div className="flex flex-col gap-1 pb-3 text-small text-sub">
          {lines.map((line) =>
            typeof line === "string" ? (
              <p key={line}>{line}</p>
            ) : (
              // 누르면 안 적은 곳으로 가요
              <p key={line.count}>
                {line.before} {/* 빨간 건수를 누르면 안 적은 곳으로 가요 */}
                <Link
                  href={line.href}
                  aria-label={`${line.count}, ${line.go}`}
                  className="inline-flex min-h-10 items-center font-semibold text-error underline underline-offset-4"
                >
                  {line.count}
                </Link>
                {line.after}
              </p>
            ),
          )}
        </div>
      </details>
    </li>
  );
}
