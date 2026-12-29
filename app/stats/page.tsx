import { Art, Berries, DiaryArt } from "@/app/berry";
import { Brand } from "@/app/brand";
import { io } from "next/cache";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadFailed } from "@/app/history/states";
import { Icon } from "@/app/icons";
import { KeepPlace } from "@/app/stats/keep-place";
import { PeriodPicker } from "@/app/stats/period-picker";
import { ShipmentBars } from "@/app/stats/shipment-bars";
import { TabBar } from "@/app/tab-bar";
import { cutOf, type Adjustment } from "@/lib/adjustments";
import { dayInKorea, presetPeriod, shiftDay, todayInKorea } from "@/lib/days";
import { wonLabel } from "@/lib/delivery-setup";
import { readAll } from "@/lib/read-all";
import { BASE_FEE_PERCENT, rateOn, type Rate } from "@/lib/rates";
import { freeShippingDays, SHIPPING_PER_ORDER } from "@/lib/sale-price";
import { backParam } from "@/lib/stats-return";
import { createClient } from "@/lib/supabase/server";
import { kgLabel, sumWeights } from "@/lib/totals";

type SearchParams = Promise<{
  range?: string | string[];
  from?: string | string[];
  to?: string | string[];
}>;

// 펼친 설명의 한 줄. 객체면 가운데의 건수를 눌러서 고치러 갈 수 있어요.
type Line =
  | string
  // 매장 한 곳: 이름은 왼쪽, 합은 오른쪽. 아래 내역도 [계산식, 금액] 두 칸이에요.
  // "1건 ›"처럼 글자 바로 옆에 화살표가 있는 링크
  | { label: string; href: string }
  // href가 있으면 줄 전체를 눌러 그날로 가요.
  | {
      name: string;
      value: string;
      details: [string, string][];
      href?: string;
      plain?: boolean;
    }
  | { before: string; count: string; after: string; href: string; go: string };

const RANGES = ["month", "last", "year", "custom"] as const;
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
  if (range !== "custom") return presetPeriod(range, today);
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
// 올해 안의 기간이면 연도를 빼요.
function rangeText(first: string, last: string, today: string) {
  const part = (day: string, withYear: boolean) =>
    `${withYear ? `${day.slice(0, 4)}년 ` : ""}${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  const thisYear = sameYear && first.slice(0, 4) === today.slice(0, 4);
  return `${part(first, !thisYear)} ~ ${part(last, !sameYear)}`;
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
      <Brand className="-mb-0.5" />
      <header className="flex items-center justify-between gap-2">
        <h1 className="flex min-h-11 items-center text-title font-bold">
          통계
        </h1>
        <span className="flex items-center gap-3">
          <Link
            href="/stats/calendar"
            aria-label="달력 보기"
            className="flex size-11 items-center justify-center text-sub"
          >
            <Icon name="calendar" className="size-6" />
          </Link>
        </span>
      </header>
      <Suspense
        fallback={
          <p role="status" className="text-center text-small text-sub">
            확인 중 <Berries />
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
  let query = await searchParams;
  // 주소에 기간이 없으면 마지막에 고른 기간을 보여 줘요.
  if (!query.range) {
    const saved = (await cookies()).get("stats-period")?.value ?? "";
    const [from, to] = saved.split(".");
    query = to ? { range: "custom", from, to } : { range: saved };
  }
  const range: Range = RANGES.includes(query.range as Range)
    ? (query.range as Range)
    : "month";
  const { first, last } = periodOf(range, today, query.from, query.to);
  // 다른 화면에 갔다가 돌아올 때 보던 기간을 유지해요.
  const back = backParam(range, first, last);
  // 끝날 다음 날 0시까지 (끝은 포함하지 않는 날짜)
  const until = shiftDay(last, 1);

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [orders, delivered, others, adjustments] = await Promise.all([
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
      store_name: string;
      pack_grams: number;
      pack_count: number;
      pack_price: number | null;
    }>((from, to) =>
      supabase
        .from("deliveries")
        .select("delivery_date, store_name, pack_grams, pack_count, pack_price")
        // 회수·할인의 원래 가격을 찾으려고 2주 전 것부터 읽어요.
        .gte("delivery_date", shiftDay(first, -14))
        .lt("delivery_date", until)
        .order("id")
        .range(from, to),
    ),
    readAll<{
      kind: string;
      grams: number;
      amount_date: string;
      amount?: number | null;
    }>((from, to) =>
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
        .select(
          "adjust_date, store_name, pack_grams, discard_count, discount_count, discount_price",
        )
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

  const picker = (
    <PeriodPicker
      range={range}
      first={first}
      last={last}
      today={today}
      text={rangeText(first, last, today)}
    />
  );
  if (!orders || !delivered || !others || !adjustments) {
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
  const deliveries = delivered.filter((row) => row.delivery_date >= first);
  // 회수·할인 (D31): 원래 가격은 그 전에 가져다 놓은 기록에서 찾아요.
  const leftovers = adjustments.map((row) => ({
    ...row,
    ...cutOf(delivered, row),
  }));
  const lostSales = leftovers.reduce((sum, row) => sum + row.lost + row.off, 0);
  // 회수한 것은 팔린 양이 아니에요.
  // 매장별로 가져다 놓은 양에서 회수를 빼요. 가져다 놓은 것이 이 기간 밖이면
  // 마이너스가 되므로 0에서 멈추고, 합계는 매장별 값을 더해 서로 맞춰요.
  const netGrams = new Map<string, number>();
  for (const row of deliveries) {
    netGrams.set(
      row.store_name,
      (netGrams.get(row.store_name) ?? 0) + row.pack_grams * row.pack_count,
    );
  }
  for (const row of leftovers) {
    netGrams.set(
      row.store_name,
      (netGrams.get(row.store_name) ?? 0) - row.pack_grams * row.discard_count,
    );
  }
  const deliveryGrams = [...netGrams.values()].reduce(
    (sum, grams) => sum + Math.max(0, grams),
    0,
  );
  const unpricedDiscounts = leftovers.filter(
    (row) => row.discount_count > 0 && row.discount_price === null,
  );
  // 직접 배송은 돈을 받으니 판매예요. 후숙·기타는 판매에 넣지 않아요.
  const direct = others.filter((row) => row.kind === "직접 배송");
  const rest = others.filter((row) => row.kind !== "직접 배송");
  const directGrams = direct.reduce((sum, row) => sum + row.grams, 0);
  const otherGrams = rest.reduce((sum, row) => sum + row.grams, 0);
  const total = parcel.grams + deliveryGrams + directGrams;
  // 막대그래프: 날짜별 출고량. 회수한 만큼은 가져다 놓았던 날에서 빼요.
  const dayGrams: Record<string, number> = {};
  const addGrams = (day: string, grams: number) => {
    dayGrams[day] = (dayGrams[day] ?? 0) + grams;
  };
  for (const row of orders) {
    addGrams(dayInKorea(row.sent_at), sumWeights([row.weight]).grams);
  }
  for (const row of deliveries) {
    addGrams(row.delivery_date, row.pack_grams * row.pack_count);
  }
  for (const row of direct) addGrams(row.amount_date, row.grams);
  for (const row of leftovers) {
    addGrams(row.soldDate, -row.pack_grams * row.discard_count);
  }
  for (const day in dayGrams) dayGrams[day] = Math.max(0, dayGrams[day]);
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

  if (
    total === 0 &&
    otherGrams === 0 &&
    sales === 0 &&
    leftovers.length === 0
  ) {
    return (
      <>
        {picker}
        <p className="rounded-xl border border-line bg-background px-4 py-6 text-center text-sub">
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
  // 펼쳤을 때 보여 줄 계산식 (글 대신 숫자로)
  // 건수는 접은 줄에 있으니, 펼칠 것은 무게를 못 읽은 건뿐이에요.
  const parcelLines =
    parcel.unknown > 0 ? [`무게 못 읽음 ${parcel.unknown}건`] : [];
  // 종류를 누르면 그 종류를 가장 최근에 적은 날로 가요.
  const otherLines: Line[] = ["후숙", "기타"].flatMap((kind) => {
    const rows = rest.filter((row) => row.kind === kind);
    if (rows.length === 0) return [];
    const day = rows
      .map((row) => row.amount_date)
      .sort()
      .at(-1);
    return {
      name: kind,
      value: kgLabel(rows.reduce((sum, row) => sum + row.grams, 0)),
      details: [],
      href: `/delivery?date=${day}&other=1${back}`,
    };
  });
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
    if (!stores.has(row.store_name)) {
      stores.set(row.store_name, { grams: 0, sales: 0, packs: new Map() });
    }
  }
  const storeList = [...stores].sort(([a], [b]) => a.localeCompare(b, "ko"));
  const deliveryLines: Line[] = [
    ...storeList.map(([name, store]) => {
      // 회수가 있으면 무게가 왜 줄었는지 팩 수로 한 줄만 보여 줘요.
      const packs = new Map<number, number>();
      for (const row of leftovers) {
        if (row.store_name !== name || row.discard_count === 0) continue;
        packs.set(
          row.pack_grams,
          (packs.get(row.pack_grams) ?? 0) + row.discard_count,
        );
      }
      const returned = [...packs]
        .sort(([a], [b]) => a - b)
        .map(([grams, count]) => `${grams}g ${count}팩`)
        .join(" · ");
      const details: [string, string][] = returned ? [["회수", returned]] : [];
      return {
        name,
        value: kgLabel(Math.max(0, netGrams.get(name) ?? store.grams)),
        details,
        // 회수가 있는 매장만 굵어 보이지 않게 해요.
        plain: true,
      };
    }),
  ];
  const deliverySalesLines: Line[] = [
    ...storeList
      .filter(([name, store]) => store.packs.size > 0 || cuts.has(name))
      .map(([name, store]) => {
        const cut = cuts.get(name);
        return {
          name,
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
    href: `/delivery?date=${directDay}&other=1${back}`,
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
    sales > 0 ||
    noAmountOrders > 0 ||
    unpricedPacks > 0 ||
    noAmountDirect.length > 0;

  return (
    <>
      <KeepPlace period={`${first}.${last}`} />
      {picker}
      {/* 이 금액은 맨 위에: 이 화면에서 가장 알고 싶은 숫자예요. */}
      {/* 두 알이 합계 카드 윗변 뒤에서 올라와요. */}
      <div
        aria-hidden="true"
        // 올해 기간은 글자가 짧아서 그림이 날짜 옆까지 올라와요. 연도가 붙으면 겹치지 않게 내려요.
        className={`pointer-events-none -mb-3 flex h-[43px] justify-end overflow-hidden pr-4 ${first.slice(0, 4) === today.slice(0, 4) && last.slice(0, 4) === today.slice(0, 4) ? "-mt-11" : "-mt-6"}`}
      >
        <Art name="peek" width={68} height={43} className="berry-peek" />
      </div>
      <section
        aria-label="수수료·택배비 제외 금액"
        className="flex flex-col gap-1 rounded-xl border border-line bg-background px-4 py-4"
      >
        <p className="text-small text-sub">수수료·택배비 제외 금액</p>
        {sales > 0 ? (
          <>
            <p>
              <strong className="text-number font-extrabold">
                {profit.toLocaleString("ko-KR")}
              </strong>{" "}
              원
            </p>
            {/* 어떻게 나온 금액인지 바로 보이게 */}
            <p className="text-small text-sub">
              매출 {wonLabel(sales)} − 비용 {wonLabel(fee + shipping)}
            </p>
          </>
        ) : (
          <MissingAmount href={missingHref} />
        )}
      </section>

      {/* 기간은 맨 위에 한 번만 보여 줘요. */}
      <section className={GROUP}>
        <GroupTitle name="출고량" value={kgLabel(total)} />
        <ShipmentBars
          key={`${first}.${last}`}
          first={first}
          last={last}
          days={dayGrams}
        />
        <ul aria-label="출고량" className="flex flex-col pl-3">
          {/* 그 기간에 없는 항목은 0으로 보여 주지 않고 줄을 빼요. */}
          {orders.length > 0 && (
            <Row
              name="택배"
              value={
                <>
                  <span className="mr-2 text-small text-sub">
                    {orders.length}건
                  </span>
                  {kgLabel(parcel.grams)}
                </>
              }
              lines={parcelLines}
            />
          )}
          {deliveryLines.length > 0 && (
            <Row
              name="로컬 매장"
              value={kgLabel(deliveryGrams)}
              lines={deliveryLines}
            />
          )}
          {direct.length > 0 && (
            <Row
              name="직접 배송"
              value={kgLabel(directGrams)}
              lines={[directLink(direct.length)]}
            />
          )}
        </ul>
        {otherGrams > 0 && (
          <ul
            aria-label="기타"
            className="flex flex-col border-t border-line-strong"
          >
            <Row
              strong
              name="기타"
              value={kgLabel(otherGrams)}
              lines={otherLines}
            />
          </ul>
        )}
      </section>

      {showMoney && (
        <>
          <section className={GROUP}>
            <GroupTitle name="매출" value={wonLabel(sales)} />
            <ul aria-label="매출" className="flex flex-col pl-3">
              {orders.length > 0 && (
                <Row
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
          </section>
          <section className={GROUP}>
            <GroupTitle name="비용" value={`−${wonLabel(fee + shipping)}`} />
            <ul aria-label="비용" className="flex flex-col pl-3">
              <Row
                // 기간 안에 수수료율이 하나면 이름에 붙여요.
                name={
                  salesByPercent.size === 1
                    ? `수수료 ${[...salesByPercent.keys()][0]}%`
                    : "수수료"
                }
                value={`−${wonLabel(fee)}`}
                lines={[...salesByPercent].map(
                  ([percent, amount]) => `${wonLabel(amount)} × ${percent}%`,
                )}
              />
              {shipping > 0 && (
                <Row
                  name="택배비"
                  value={`−${wonLabel(shipping)}`}
                  lines={[...shippingByPrice].map(
                    ([price, count]) => `${count}건 × ${wonLabel(price)}`,
                  )}
                />
              )}
            </ul>
          </section>
        </>
      )}
    </>
  );
}

// 출고량·매출·비용을 한 카드씩 묶어요.
const GROUP = "rounded-xl border border-line bg-background px-4 py-1";

// 금액 묶음의 제목과 합. 오른쪽 여백은 아래 줄의 ∨ 자리만큼이에요.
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

function GroupTitle({ name, value }: { name: string; value: string }) {
  return (
    <p className="flex min-h-12 items-center justify-between pr-6 font-bold">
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
  value: React.ReactNode;
  lines: Line[];
  // 묶음 제목처럼 굵게 (위의 선은 목록이 그려요)
  strong?: boolean;
}) {
  // 펼칠 내용이 없으면 누를 수 없는 한 줄이에요.
  if (lines.length === 0) {
    return (
      <li className={strong ? "font-bold" : "border-t border-line"}>
        <p className="flex min-h-12 items-center justify-between gap-2 pr-6">
          <span>{name}</span>
          <span>{value}</span>
        </p>
      </li>
    );
  }
  return (
    <li className={strong ? "font-bold" : "border-t border-line"}>
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
          <span>{name}</span>
          <span className="flex items-center gap-1">
            {value}
            <Icon
              name="down"
              className="size-5 text-sub transition-transform group-open:rotate-180"
            />
          </span>
        </summary>
        <div className="flex flex-col gap-1 pb-3 text-small font-normal text-sub">
          {lines.map((line) =>
            typeof line === "string" ? (
              <p key={line}>{line}</p>
            ) : "label" in line ? (
              <Link
                key={line.label}
                href={line.href}
                aria-label={`${line.label}, 적은 날 보기`}
                className="flex min-h-11 items-center gap-1 self-start pr-3 text-foreground"
              >
                {line.label}
                <Icon name="right" className="size-5 text-sub" />
              </Link>
            ) : "name" in line && line.href ? (
              // › 는 위 줄의 ∨ 와 같은 자리예요.
              <Link
                key={line.name}
                href={line.href}
                aria-label={`${line.name} ${line.value}, 적은 날 보기`}
                className="flex min-h-11 items-center justify-between gap-2 text-foreground"
              >
                <span>{line.name}</span>
                <span className="flex items-center gap-1">
                  {line.value}
                  <Icon name="right" className="size-5 text-sub" />
                </span>
              </Link>
            ) : "name" in line ? (
              // 오른쪽 여백은 위 줄의 ∨ 자리만큼이에요.
              <div
                key={line.name}
                // 내역이 있는 매장끼리는 선으로 나눠요.
                className={`pr-6 ${line.details.length > 0 && !line.plain ? "border-t border-line pt-2 first:border-t-0 first:pt-0" : ""}`}
              >
                <p
                  className={`flex justify-between gap-2 text-foreground ${line.details.length > 0 && !line.plain ? "font-semibold" : ""}`}
                >
                  <span>{line.name}</span>
                  <span>{line.value}</span>
                </p>
                {line.details.map(([text, amount]) => (
                  <p key={text} className="flex justify-between gap-2 pl-3">
                    <span>{text}</span>
                    <span className="shrink-0 tabular-nums">{amount}</span>
                  </p>
                ))}
              </div>
            ) : (
              // 빨간 글씨를 누르면 그날 화면으로 가요
              <p key={line.href}>
                {line.before}{" "}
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
