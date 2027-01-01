import { Art, Berries, DiaryArt } from "@/app/berry";
import { io } from "next/cache";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadFailed } from "@/app/history/states";
import { Icon } from "@/app/icons";
import { PageHeader } from "@/app/page-header";
import { KeepPlace } from "@/app/stats/keep-place";
import { StatsHelp } from "@/app/stats/help";
import { NewUserGuide } from "@/app/onboarding/new-user-guide";
import { PeriodBar } from "@/app/stats/period-bar";
import { StatsExportButton } from "@/app/stats/export-button";
import { GROUP, GroupTitle, Row, type Line } from "@/app/stats/rows";
import { ShipmentCard, type Shipment } from "@/app/stats/shipment-card";
import { ShowCost } from "@/app/stats/show-cost";
import { TabBar } from "@/app/tab-bar";
import { cutOf, returnedBetween, type Adjustment } from "@/lib/adjustments";
import { dayInKorea, shiftDay, todayInKorea } from "@/lib/days";
import { wonLabel } from "@/lib/delivery-setup";
import { readAll } from "@/lib/read-all";
import { BASE_FEE_PERCENT, rateOn, type Rate } from "@/lib/rates";
import { freeShippingDays, SHIPPING_PER_ORDER } from "@/lib/sale-price";
import { backParam } from "@/lib/stats-return";
import {
  bucketsOf,
  hrefOf,
  periodOf,
  type PeriodQuery,
  readSaved,
  unitPeriod,
} from "@/lib/stats-period";
import { createClient } from "@/lib/supabase/server";
import { dayBook, statsCsv } from "@/lib/stats-csv";
import { kgLabel, sumWeights } from "@/lib/totals";
import { PAGE } from "@/app/ui";

type SearchParams = Promise<{
  range?: string | string[];
  at?: string | string[];
  from?: string | string[];
  to?: string | string[];
}>;

type Order = {
  sent_at: string;
  weight: string | null;
  sale_amount: number | null;
  sender_name: string | null;
  phone: string | null;
};
type Delivery = {
  delivery_date: string;
  store_name: string;
  pack_grams: number;
  pack_count: number;
  pack_price: number | null;
};
type Other = {
  kind: string;
  grams: number;
  amount_date: string;
  amount?: number | null;
};

// 한 구간의 출고량. 전체 기간과 그래프의 막대 하나하나를 같은 방법으로 세요.
function shipmentOf(
  orders: Order[],
  deliveries: Delivery[],
  returns: ReturnType<typeof returnedBetween>,
  others: Other[],
  back: string,
  // 회수·할인 금액만 있는 매장 (매출 내역의 줄에 필요해요)
  cutStores: string[] = [],
) {
  const parcel = sumWeights(orders.map((row) => row.weight));
  // 회수한 것은 팔린 양이 아니에요.
  // 매장별로 가져다 놓은 양에서 회수를 빼요. 회수만 한 날은 로컬 매장이 마이너스예요.
  // 그대로 더해야 막대들의 합과 기간 합계가 맞고, 맨 위 출고량만 0에서 멈춰요.
  const netGrams = new Map<string, number>();
  for (const row of deliveries) {
    netGrams.set(
      row.store_name,
      (netGrams.get(row.store_name) ?? 0) + row.pack_grams * row.pack_count,
    );
  }
  for (const row of returns) {
    netGrams.set(
      row.store_name,
      (netGrams.get(row.store_name) ?? 0) - row.pack_grams * row.count,
    );
  }
  const deliveryGrams = [...netGrams.values()].reduce(
    (sum, grams) => sum + grams,
    0,
  );
  // 직접 배송은 돈을 받으니 판매예요. 후숙·기타는 판매에 넣지 않아요.
  const direct = others.filter((row) => row.kind === "직접 배송");
  const rest = others.filter((row) => row.kind !== "직접 배송");
  const directGrams = direct.reduce((sum, row) => sum + row.grams, 0);
  const otherGrams = rest.reduce((sum, row) => sum + row.grams, 0);

  // 펼쳤을 때 보여 줄 계산식 (글 대신 숫자로)
  // 건수는 접은 줄에 있으니, 펼칠 것은 무게를 못 읽은 건뿐이에요.
  const parcelLines =
    parcel.unknown > 0 ? [`무게 못 읽음 ${parcel.unknown}건`] : [];
  // 종류를 누르면 그 종류를 가장 최근에 적은 날로 가요.
  const otherKinds = ["후숙", "기타"].flatMap((kind) => {
    const rows = rest.filter((row) => row.kind === kind);
    if (rows.length === 0) return [];
    const day = rows
      .map((row) => row.amount_date)
      .sort()
      .at(-1);
    const grams = rows.reduce((sum, row) => sum + row.grams, 0);
    return {
      text: `${kind} ${kgLabel(grams)}`,
      href: `/delivery?date=${day}&other=1&pick=${encodeURIComponent(kind)}${back}`,
    };
  });
  const otherLines: Line[] = otherKinds.length ? [{ side: otherKinds }] : [];
  // 매장별로 나눠요. 같은 규격·가격은 팩 수를 더해요.
  const stores = new Map<
    string,
    { grams: number; sales: number; packs: Map<string, number> }
  >();
  for (const row of deliveries) {
    if (row.pack_count === 0) continue;
    const store = stores.get(row.store_name) ?? {
      grams: 0,
      sales: 0,
      packs: new Map<string, number>(),
    };
    store.grams += row.pack_grams * row.pack_count;
    store.sales += (row.pack_price ?? 0) * row.pack_count;
    if (row.pack_price) {
      const key = `${row.pack_grams}|${row.pack_price}`;
      store.packs.set(key, (store.packs.get(key) ?? 0) + row.pack_count);
    }
    stores.set(row.store_name, store);
  }
  // 회수·할인만 있는 매장도 줄을 보여 줘요.
  for (const name of [...cutStores, ...returns.map((row) => row.store_name)]) {
    if (!stores.has(name)) {
      stores.set(name, { grams: 0, sales: 0, packs: new Map() });
    }
  }
  const storeList = [...stores].sort(([a], [b]) => a.localeCompare(b, "ko"));
  // 무게 줄은 이 기간에 가져다 놓았거나 회수를 뺀 매장만 보여요.
  const weighed = storeList.filter(
    ([name, store]) =>
      store.grams > 0 || returns.some((row) => row.store_name === name),
  );
  const deliveryLines: Line[] = weighed.map(([name, store]) => {
    // 회수가 있으면 가져다 놓은 양에서 빼는 모양으로 보여 줘요.
    // 매출 내역처럼 빼는 것은 "−"로 적어요.
    const returned = returns
      .filter((row) => row.store_name === name)
      .reduce((sum, row) => sum + row.pack_grams * row.count, 0);
    const details: [string, string][] =
      returned > 0
        ? [
            ["납품", kgLabel(store.grams)],
            ["회수", `−${kgLabel(returned)}`],
          ]
        : [];
    return {
      name,
      value: kgLabel(netGrams.get(name) ?? store.grams),
      details,
      store: true,
    };
  });
  const directDay = direct
    .map((row) => row.amount_date)
    .sort()
    .at(-1);
  const data: Shipment = {
    total: Math.max(0, parcel.grams + deliveryGrams + directGrams),
    parcelCount: orders.length,
    parcelGrams: parcel.grams,
    parcelLines,
    deliveryGrams,
    deliveryLines,
    directCount: direct.length,
    directGrams,
    directLines: [
      {
        label: `${direct.length}건`,
        href: `/delivery?date=${directDay}&other=1&pick=${encodeURIComponent("직접 배송")}${back}`,
      },
    ],
    otherGrams,
    otherLines,
  };
  return { data, parcel, direct, storeList };
}

// 통계 탭 (S19): 한 달 동안 택배와 납품이 몇 대 몇인지 무게(kg)로 보여 줘요.
// 읽어서 더하기만 해요. 금액·수수료는 넣지 않아요 (D18).
export default function StatsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className={PAGE}>
      <Suspense
        fallback={
          <>
            <PageHeader title="통계" help={<StatsHelp />} />
            <p role="status" className="text-center text-small text-sub">
              확인 중 <Berries />
            </p>
          </>
        }
      >
        <Stats searchParams={searchParams} />
      </Suspense>
      <Suspense>
        <NewUserGuide screen="stats" />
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
  let query: PeriodQuery = await searchParams;
  // 주소에 기간이 없으면 마지막에 고른 기간을 보여 줘요. 처음에는 이번 달이에요.
  if (!query.range) {
    const saved = (await cookies()).get("stats-period")?.value ?? "";
    query = readSaved(saved);
  }
  const period = periodOf(query, today);
  const { first, end: last } = period;
  // 다른 화면에 갔다가 돌아올 때 보던 기간을 유지해요.
  const back = backParam(period.range, first, last);
  // 끝날 다음 날 0시까지 (끝은 포함하지 않는 날짜)
  const until = shiftDay(last, 1);

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [orders, delivered, others, adjustments] = await Promise.all([
    readAll<Order>((from, to) =>
      supabase
        .from("sent_orders")
        .select("sent_at, weight, sale_amount, sender_name, phone")
        .gte("sent_at", `${first}T00:00:00+09:00`)
        .lt("sent_at", `${until}T00:00:00+09:00`)
        .order("id")
        .range(from, to),
    ),
    readAll<Delivery>((from, to) =>
      supabase
        .from("deliveries")
        .select("delivery_date, store_name, pack_grams, pack_count, pack_price")
        // 회수·할인의 원래 가격을 찾으려고 2주 전 것부터 읽어요.
        .gte("delivery_date", shiftDay(first, -14))
        .lt("delivery_date", until)
        .order("id")
        .range(from, to),
    ),
    readAll<Other>((from, to) =>
      supabase
        .from("other_amounts")
        // amount 칸을 만드는 SQL 전에도 화면이 열리게 "*"로 읽어요.
        .select("*")
        .gte("amount_date", first)
        .lt("amount_date", until)
        .order("id")
        .range(from, to),
    ),
    readAll<Adjustment>((from, to) =>
      supabase
        .from("delivery_adjustments")
        .select("*")
        .gte("adjust_date", first)
        .lt("adjust_date", until)
        .order("id")
        .range(from, to),
    ),
  ]);

  // 수수료율(%)과 택배비(원)는 날짜마다 다를 수 있어요. 설정에서 정하고, 자기 것만 돌아와요.
  const [{ data: settings }, { data: changes }] = await Promise.all([
    supabase.from("farm_settings").select("fee_percent").maybeSingle(),
    supabase.from("farm_rates").select("kind, start_date, value"),
  ]);
  const rates = (changes ?? []) as Rate[];
  const baseFee = Number(settings?.fee_percent ?? BASE_FEE_PERCENT);

  const picker = <PeriodBar period={period} today={today} />;
  if (!orders || !delivered || !others || !adjustments) {
    return (
      <>
        {picker}
        <LoadFailed
          message="통계를 불러오지 못했어요."
          href={hrefOf(period, today)}
        />
      </>
    );
  }

  const deliveries = delivered.filter(
    (row) => row.delivery_date >= first && row.delivery_date < until,
  );
  // 회수는 출고량도 금액도 정리한 날에 빼요 (D31).
  const returns = returnedBetween(adjustments, first, until);
  // 회수·할인 (D31): 원래 가격은 그 전에 가져다 놓은 기록에서 찾아요.
  const leftovers = adjustments
    .filter((row) => row.adjust_date < until)
    .map((row) => ({ ...row, ...cutOf(delivered, row) }));
  const lostSales = leftovers.reduce((sum, row) => sum + row.lost + row.off, 0);
  const {
    data: shipment,
    direct,
    storeList,
  } = shipmentOf(
    orders,
    deliveries,
    returns,
    others,
    back,
    leftovers.map((row) => row.store_name),
  );
  const unpricedDiscounts = leftovers.filter(
    (row) => row.discount_count > 0 && row.discount_price === null,
  );
  // 그래프 막대 하나하나. 합계와 같이 회수한 만큼은 정리한 날에서 빼요.
  const bars = bucketsOf(period, today).map((bucket) => {
    const inside = (day: string) => day >= bucket.first && day <= bucket.last;
    const unit =
      bucket.unit === "day"
        ? unitPeriod("day", bucket.first, today)
        : bucket.unit === "month"
          ? unitPeriod("month", bucket.first, today)
          : periodOf(
              { range: "custom", from: bucket.first, to: bucket.last },
              today,
            );
    return {
      unit: bucket.unit,
      axis: bucket.axis,
      title: bucket.title,
      // 제목에 쓰는 "12/23 (수)"
      date:
        bucket.unit === "day"
          ? `${Number(bucket.first.slice(5, 7))}/${Number(bucket.first.slice(8, 10))} (${"일월화수목금토"[new Date(`${bucket.first}T00:00:00Z`).getUTCDay()]})`
          : null,
      href: hrefOf(unit, today),
      future: bucket.first > today,
      data: shipmentOf(
        orders.filter((row) => inside(dayInKorea(row.sent_at))),
        deliveries.filter((row) => inside(row.delivery_date)),
        returns.filter((row) => inside(row.date)),
        others.filter((row) => inside(row.amount_date)),
        back,
      ).data,
    };
  });
  const directSales = direct.reduce((sum, row) => sum + (row.amount ?? 0), 0);
  const noAmountDirect = direct.filter((row) => row.amount == null);

  // 금액 (D29): 납품 매출 = 팩 수 × 팩 가격, 택배 매출 = 주문마다 적은 금액.
  // 적지 않은 것은 더하지 않고 개수를 알려 줘요.
  const deliverySales =
    deliveries.reduce(
      (sum, row) => sum + (row.pack_price ?? 0) * row.pack_count,
      0,
    ) - lostSales;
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
  const sales = deliverySales + parcelSales + directSales;
  // 택배비: 무료배송(같은 사람 2kg 이상)한 건만, 보낸 날의 택배비가 농장 비용이에요.
  const shippingByPrice = new Map<number, number>();
  // 내려받는 표는 아래의 합계와 같은 자료를 날짜별로 나눠 담아요.
  const book = dayBook();
  for (const day of freeShippingDays(
    orders.map((row) => ({
      day: dayInKorea(row.sent_at),
      sender: row.sender_name,
      phone: row.phone,
      weight: row.weight,
      amount: row.sale_amount,
    })),
  )) {
    const price = rateOn(rates, "shipping", day, SHIPPING_PER_ORDER);
    shippingByPrice.set(price, (shippingByPrice.get(price) ?? 0) + 1);
    book.add(day, { shipping: price });
  }
  const shipping = [...shippingByPrice].reduce(
    (sum, [price, count]) => sum + price * count,
    0,
  );
  // 수수료는 매장 납품 금액에서만, 납품한 날의 수수료율로 떼요. 택배는 직접 팔아서 없어요.
  const salesByPercent = new Map<number, number>();
  for (const row of deliveries) {
    const amount = (row.pack_price ?? 0) * row.pack_count;
    if (amount === 0) continue;
    const percent = rateOn(rates, "fee", row.delivery_date, baseFee);
    salesByPercent.set(percent, (salesByPercent.get(percent) ?? 0) + amount);
  }
  // 회수·할인으로 덜 받은 만큼은 수수료도 안 떼요.
  for (const row of leftovers) {
    const amount = row.lost + row.off;
    if (amount === 0) continue;
    const percent = rateOn(rates, "fee", row.soldDate, baseFee);
    salesByPercent.set(percent, (salesByPercent.get(percent) ?? 0) - amount);
  }
  const fee = Math.round(
    [...salesByPercent].reduce(
      (sum, [percent, amount]) => sum + (amount * percent) / 100,
      0,
    ),
  );
  const profit = sales - fee - shipping;
  // 회수·할인이 납품보다 큰 기간에는 수수료가 음수예요 (덜 떼는 것).
  const cost = fee + shipping;
  const costLabel =
    cost > 0
      ? `−${wonLabel(cost)}`
      : cost < 0
        ? `+${wonLabel(-cost)}`
        : wonLabel(0);
  const hasCost = fee !== 0 || shipping > 0;
  // 수수료를 줄인 것이 회수인지 할인인지
  const lessFeeBy = [
    leftovers.some((row) => row.lost > 0) ? "회수" : "",
    leftovers.some((row) => row.off > 0) ? "할인" : "",
  ]
    .filter(Boolean)
    .join("·");

  for (const row of orders) {
    book.add(dayInKorea(row.sent_at), {
      parcelCount: 1,
      parcelGrams: sumWeights([row.weight]).grams,
      parcelSales: row.sale_amount ?? 0,
      missing: row.sale_amount === null ? 1 : 0,
    });
  }
  for (const row of deliveries) {
    if (row.pack_count === 0) continue;
    const amount = (row.pack_price ?? 0) * row.pack_count;
    book.add(row.delivery_date, {
      storeGrams: row.pack_grams * row.pack_count,
      storeSales: amount,
      fee: (amount * rateOn(rates, "fee", row.delivery_date, baseFee)) / 100,
      missing: row.pack_price ? 0 : 1,
    });
  }
  // 회수는 무게도 금액도 정리한 날에서 빼요 (D31).
  for (const row of returns) {
    book.add(row.date, { storeGrams: -row.pack_grams * row.count });
  }
  for (const row of leftovers) {
    const amount = row.lost + row.off;
    const missing = row.discount_count > 0 && row.discount_price === null;
    if (amount === 0 && !missing) continue;
    book.add(row.adjust_date, {
      storeSales: -amount,
      fee: (-amount * rateOn(rates, "fee", row.soldDate, baseFee)) / 100,
      missing: missing ? 1 : 0,
    });
  }
  for (const row of others) {
    const sold = row.kind === "직접 배송";
    book.add(row.amount_date, {
      directGrams: sold ? row.grams : 0,
      directSales: sold ? (row.amount ?? 0) : 0,
      otherGrams: sold ? 0 : row.grams,
      missing: sold && row.amount == null ? 1 : 0,
    });
  }

  if (
    shipment.total === 0 &&
    shipment.otherGrams === 0 &&
    sales === 0 &&
    leftovers.length === 0
  ) {
    // 지난 기간이 비었으면 돌아가는 버튼을 둬요. 오늘이 든 기간은 이미 와 있어요.
    const now = period.first <= today && today <= period.last;
    const unit =
      period.range === "day" || period.range === "week"
        ? period.range
        : "month";
    return (
      <>
        {/* 빈 기간에도 내려받기는 두고, 누르면 기록이 없다고 알려요. */}
        <PeriodBar
          period={period}
          today={today}
          aside={<StatsExportButton name="" />}
        />
        {/* 로컬 매장·주문 기록의 "오늘 보기"와 같은 글자 링크, 같은 자리 */}
        {!now && (
          <Link
            href={hrefOf(unitPeriod(unit, today, today), today)}
            className="flex min-h-11 items-center self-center text-small font-semibold"
          >
            {{ day: "오늘", week: "이번 주", month: "이번 달" }[unit]} 보기
          </Link>
        )}
        <p className="py-6 text-center break-keep text-sub">
          <DiaryArt />이 기간에는 택배와 로컬 매장 기록이 없어요.
        </p>
      </>
    );
  }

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
  // 금액이 하나도 없을 때 카드에서 바로 적으러 갈 곳
  const missingHref = missingAmountDay
    ? `/history?date=${missingAmountDay}&fix=1${back}`
    : unpricedDay
      ? `/delivery?date=${unpricedDay}&fix=1${back}`
      : noAmountDirect.length > 0
        ? `/delivery?date=${noAmountDirect
            .map((row) => row.amount_date)
            .sort()
            .at(-1)}&direct=1${back}`
        : null;
  // 회수·할인은 그 매장에서 빼고, 펼친 줄에 따로 적어요.
  const cuts = new Map<
    string,
    {
      discard: number;
      discount: number;
      lost: number;
      off: number;
    }
  >();
  for (const row of leftovers) {
    const cut = cuts.get(row.store_name) ?? {
      discard: 0,
      discount: 0,
      lost: 0,
      off: 0,
    };
    cut.discard += row.discard_count;
    cut.discount += row.discount_count;
    cut.lost += row.lost;
    cut.off += row.off;
    cuts.set(row.store_name, cut);
  }
  const deliverySalesLines: Line[] = [
    ...storeList
      .filter(([name, store]) => store.packs.size > 0 || cuts.has(name))
      .map(([name, store]) => {
        const cut = cuts.get(name);
        return {
          name,
          store: true,
          value: wonLabel(store.sales - (cut ? cut.lost + cut.off : 0)),
          details: [
            ...[...store.packs]
              .map(([key, count]) => {
                const [grams, price] = key.split("|").map(Number);
                return { grams, price, count };
              })
              .sort((a, b) => a.grams - b.grams || a.price - b.price)
              .map(({ grams, price, count }): [string, string] => [
                `${grams}g ${count}팩`,
                wonLabel(price * count),
              ]),
            ...(cut && cut.discard > 0
              ? [[`회수 ${cut.discard}팩`, minus(cut.lost)] as [string, string]]
              : []),
            // 빠지는 금액이 없어도(할인가를 안 적었거나 더 비쌈) 팩 수는 보여 줘요.
            ...(cut && cut.discount > 0
              ? [[`할인 ${cut.discount}팩`, minus(cut.off)] as [string, string]]
              : []),
          ],
        };
      }),
    ...(unpricedDiscounts.length > 0
      ? [
          {
            before: "미기재 할인가",
            count: `${unpricedDiscounts.length}건`,
            after: "",
            href: `/delivery?date=${unpricedDiscounts
              .map((row) => row.adjust_date)
              .sort()
              .at(-1)}${back}`,
            go: "할인 가격 적으러 가기",
          },
        ]
      : []),
    ...(unpricedPacks > 0
      ? [
          {
            before: "미기재 가격",
            count: `${unpricedPacks}건`,
            after: "",
            href: `/delivery?date=${unpricedDay}&fix=1${back}`,
            go: "가격 적으러 가기",
          },
        ]
      : []),
  ];
  // 택배도 매장처럼 [내용, 금액] 두 칸으로, 주문이 많아도 길지 않게 무게별로 묶어요.
  const byWeight = new Map<number, { count: number; amount: number }>();
  for (const row of orders) {
    if (row.sale_amount === null) continue;
    const grams = sumWeights([row.weight]).grams;
    const group = byWeight.get(grams) ?? { count: 0, amount: 0 };
    group.count += 1;
    group.amount += row.sale_amount;
    byWeight.set(grams, group);
  }
  const parcelSalesLines: Line[] = [
    ...[...byWeight]
      .sort(([a], [b]) => a - b)
      .map(([grams, { count, amount }]) => ({
        name: `${grams > 0 ? kgLabel(grams) : "무게 모름"} · ${count}건`,
        value: wonLabel(amount),
        details: [],
      })),
    ...(noAmountOrders > 0
      ? [
          {
            before: "미기재 금액",
            count: `${noAmountOrders}건`,
            after: "",
            href: `/history?date=${missingAmountDay}&fix=1${back}`,
            go: "금액 적으러 가기",
          },
        ]
      : []),
  ];
  // 직접 배송은 그 밖의 양에 적으므로, 가장 최근에 적은 날로 가요.
  const directDay = direct
    .map((row) => row.amount_date)
    .sort()
    .at(-1);
  const directLink = (count: number): Line => ({
    label: `${count}건`,
    href: `/delivery?date=${directDay}&other=1&pick=${encodeURIComponent("직접 배송")}${back}`,
  });
  const noAmountDirectDay = noAmountDirect
    .map((row) => row.amount_date)
    .sort()
    .at(-1);
  const directSalesLines: Line[] = [
    ...(direct.length > noAmountDirect.length
      ? [directLink(direct.length - noAmountDirect.length)]
      : []),
    ...(noAmountDirect.length > 0
      ? [
          {
            before: "미기재 금액",
            count: `${noAmountDirect.length}건`,
            after: "",
            href: `/delivery?date=${noAmountDirectDay}&direct=1${back}`,
            go: "금액 적으러 가기",
          },
        ]
      : []),
  ];
  const showMoney =
    sales !== 0 ||
    hasCost ||
    noAmountOrders > 0 ||
    unpricedPacks > 0 ||
    noAmountDirect.length > 0;

  return (
    <>
      <KeepPlace period={`${first}.${last}`} />
      <PeriodBar
        period={period}
        today={today}
        aside={
          <StatsExportButton
            name={`블루베리 통계_${first}_${last}.csv`}
            csv={statsCsv(book.days)}
          />
        }
      />
      {/* 이 금액은 맨 위에: 이 화면에서 가장 알고 싶은 숫자예요. */}
      <section
        aria-label="예상 정산 금액"
        className="flex flex-col gap-1 rounded-xl border border-line bg-background px-4 pt-4 pb-2"
      >
        {/* 두 알이 아랫줄의 구분선 뒤에서 올라와요. */}
        <div className="flex items-end justify-between gap-1">
          <div className="flex min-w-0 flex-col gap-1 pb-2">
            <p className="text-small text-sub">예상 정산 금액</p>
            {sales !== 0 && (
              <p>
                <strong className="text-number font-extrabold break-all">
                  {profit.toLocaleString("ko-KR").replace("-", "−")}
                </strong>{" "}
                원
              </p>
            )}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none flex h-[51px] shrink-0 overflow-hidden max-[359px]:hidden"
          >
            <Art name="peek" width={80} height={51} className="berry-peek" />
          </div>
        </div>
        {sales === 0 ? (
          <MissingAmount href={missingHref} />
        ) : (
          hasCost && <ShowCost />
        )}
      </section>

      <ShipmentCard key={`${first}.${last}`} all={shipment} bars={bars} />

      {showMoney && (
        <section aria-label="매출" className={GROUP}>
          <GroupTitle name="매출" value={wonLabel(sales)} />
          <ul aria-label="매출 내역" className="flex flex-col pl-2">
            {orders.length > 0 && (
              <Row
                icon="box"
                name="택배"
                value={
                  parcelSales === 0 && noAmountOrders > 0
                    ? "아직 안 적음"
                    : wonLabel(parcelSales)
                }
                lines={parcelSalesLines}
              />
            )}
            {deliverySalesLines.length > 0 && (
              <Row
                icon="store"
                name="로컬 매장"
                value={
                  deliverySales === 0 && unpricedPacks > 0
                    ? "아직 안 적음"
                    : wonLabel(deliverySales)
                }
                lines={deliverySalesLines}
              />
            )}
            {direct.length > 0 && (
              <Row
                icon="direct"
                name="직접 배송"
                value={
                  directSales === 0 && noAmountDirect.length > 0
                    ? "아직 안 적음"
                    : wonLabel(directSales)
                }
                lines={directSalesLines}
              />
            )}
          </ul>
          {/* 비용(수수료·택배비)은 매출 아래에 두고, 누르면 계산식이 펼쳐져요. */}
          {hasCost && (
            <details
              id="cost"
              key={`${first}.${last}`}
              className="group border-t border-line-strong [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-clip [&::details-content]:[transition:height_220ms,content-visibility_220ms_allow-discrete] open:[&::details-content]:h-auto motion-reduce:[&::details-content]:[transition:none]"
            >
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-strong font-bold [&::-webkit-details-marker]:hidden">
                <span>비용</span>
                <span className="flex items-center gap-1">
                  {costLabel}
                  <Icon
                    name="down"
                    className="size-5 shrink-0 text-sub transition-transform group-open:rotate-180"
                  />
                </span>
              </summary>
              <ul aria-label="비용" className="flex flex-col pl-2 text-small">
                {fee > 0 && (
                  <CostLine
                    name="수수료"
                    value={`−${wonLabel(fee)}`}
                    lines={[...salesByPercent].map(
                      ([percent, amount]) =>
                        `매장 ${wonLabel(amount)} × ${percent}%`,
                    )}
                  />
                )}
                {shipping > 0 && (
                  <CostLine
                    name="택배비"
                    value={`−${wonLabel(shipping)}`}
                    lines={[...shippingByPrice].map(
                      ([price, count]) =>
                        `무료배송 ${count}건 × ${wonLabel(price)}`,
                    )}
                  />
                )}
                {/* 덜 뗀 수수료는 비용에서 빠지는 것이라 "+"로 적어요. */}
                {fee < 0 && (
                  <CostLine
                    name={`${lessFeeBy || "회수"}${lessFeeBy.endsWith("할인") ? "으로" : "로"} 줄어든 수수료`}
                    value={`+${wonLabel(-fee)}`}
                    lines={[]}
                  />
                )}
              </ul>
            </details>
          )}
        </section>
      )}
    </>
  );
}

// 비용 한 줄: 계산식을 바로 아래에 적어요 (또 누르지 않게).
function CostLine({
  name,
  value,
  lines,
}: {
  name: string;
  value: string;
  lines: string[];
}) {
  return (
    <li className="border-t border-line py-2 pr-6">
      <p className="flex justify-between gap-2">
        <span>{name}</span>
        <span>{value}</span>
      </p>
      {lines.map((line) => (
        <p key={line} className="text-sub">
          {line}
        </p>
      ))}
    </li>
  );
}

// 금액이 없을 때는 설명 대신 적으러 가는 한 줄만 보여요.
function MissingAmount({ href }: { href: string | null }) {
  if (!href) return <p className="text-sub">아직 판매 금액이 없어요</p>;
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center gap-1 font-semibold"
    >
      금액 적으러 가기
      <Icon name="right" className="size-5" />
    </Link>
  );
}

const minus = (amount: number) =>
  amount > 0 ? `−${wonLabel(amount)}` : wonLabel(0);
