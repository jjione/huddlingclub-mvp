import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DayNav } from "@/app/day-nav";
import { HarvestBox } from "@/app/delivery/harvest-box";
import { DaySummary } from "@/app/delivery/day-summary";
import type { OtherItem } from "@/app/delivery/other-amounts";
import { DeliveryCards, type CardStore } from "@/app/delivery/delivery-cards";
import { MonthSummary } from "@/app/delivery/month-summary";
import { LoadFailed, TotalsLoading } from "@/app/history/states";
import { BackToCalendar } from "@/app/from-calendar";
import { LargeToggle } from "@/app/large-toggle";
import { NextDay, NextMissing } from "@/app/next-missing";
import { TabBar } from "@/app/tab-bar";
import { readDay, shiftDay, todayInKorea } from "@/lib/days";
import { storeTotal } from "@/lib/delivery-setup";
import { sumWeights } from "@/lib/totals";
import { createClient } from "@/lib/supabase/server";

// fix=1은 통계에서 "가격 안 적은 칸"을 눌러 온 경우예요.
type SearchParams = Promise<{
  date?: string | string[];
  fix?: string | string[];
  from?: string | string[];
  // other=1은 통계에서 "기타"를 눌러 온 경우예요.
  other?: string | string[];
  // direct=1은 통계에서 "직접 배송의 금액 안 적음"을 눌러 온 경우예요.
  direct?: string | string[];
}>;

// 납품 탭 (S21~S23). 날짜를 고르면 그날 화면이 열리고, 그날 수확량과 등록한 매장·규격을 보여 줘요.
export default function DeliveryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4">
      <Suspense>
        <BackToCalendar />
      </Suspense>
      <header className="flex items-center justify-between gap-2">
        <h1 className="flex min-h-11 items-center text-title font-bold">
          로컬 매장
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
  const query = await searchParams;
  const day = readDay(query.date, today);
  const fix = query.fix === "1";
  const from = query.from === "calendar" ? "calendar" : "";
  const fromOther = query.other === "1";
  const openDirect = query.direct === "1";

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [harvest, stores, sizes, deliveries, parcels, others] =
    await Promise.all([
      supabase
        .from("harvests")
        .select("grams")
        .eq("harvest_date", day)
        .maybeSingle(),
      supabase
        .from("stores")
        .select("id, name")
        .order("created_at")
        .order("id"),
      supabase
        .from("pack_sizes")
        .select("store_id, grams, pack_price")
        .order("grams"),
      supabase
        .from("deliveries")
        .select("store_name, pack_grams, pack_count, pack_price")
        .eq("delivery_date", day),
      // 택배 무게는 새로 적지 않고, 그날 보낸 기록을 읽기만 해요 (D23).
      supabase
        .from("sent_orders")
        .select("weight")
        .gte("sent_at", `${day}T00:00:00+09:00`)
        .lt("sent_at", `${shiftDay(day, 1)}T00:00:00+09:00`),
      // 후숙·직접 배송 등 그 밖의 양 (S28)
      supabase
        .from("other_amounts")
        .select("*")
        .eq("amount_date", day)
        .order("created_at"),
    ]);
  const { data, error: harvestError } = harvest;
  const error =
    harvestError || deliveries.error || parcels.error || others.error;
  const parcel = sumWeights((parcels.data ?? []).map((row) => row.weight));
  const deliveryGrams = storeTotal(
    (deliveries.data ?? []).map((row) => ({
      grams: row.pack_grams,
      count: row.pack_count,
    })),
  );
  // 수확도 택배도 납품도 기타도 없는 날
  const empty =
    !data &&
    !deliveries.data?.length &&
    !parcels.data?.length &&
    !others.data?.length;
  const registryFailed = Boolean(stores.error || sizes.error);

  // 목록에서 지우거나 이름·무게를 바꾼 매장·규격도, 그날 기록이 있으면 카드에 보여요 (D21).
  const rows = deliveries.data ?? [];
  const cards: CardStore[] = (stores.data ?? []).map((store) => ({
    name: store.name,
    registered: true,
    sizes: (sizes.data ?? [])
      .filter((size) => size.store_id === store.id)
      .map((size) => ({
        grams: size.grams,
        registered: true,
        price: size.pack_price,
      })),
  }));
  for (const row of rows) {
    let card = cards.find((item) => item.name === row.store_name);
    if (!card) {
      card = { name: row.store_name, registered: false, sizes: [] };
      cards.push(card);
    }
    if (!card.sizes.some((size) => size.grams === row.pack_grams)) {
      card.sizes.push({
        grams: row.pack_grams,
        registered: false,
        price: row.pack_price,
      });
    }
  }
  for (const card of cards) card.sizes.sort((a, b) => a.grams - b.grams);

  // 이 날 가격을 다 적었으면, 가격이 없는 가장 최근 날을 찾아 안내해요.
  let next: string | null = null;
  // 통계에서 기타를 눌러 왔으면, 그 전에 기타를 적은 날로 이어서 갈 수 있게 해요.
  let olderOther: string | null = null;
  if (fromOther) {
    const { data } = await supabase
      .from("other_amounts")
      .select("amount_date")
      .neq("kind", "직접 배송")
      .lt("amount_date", day)
      .order("amount_date", { ascending: false })
      .limit(1);
    olderOther = data?.[0]?.amount_date ?? null;
  }
  const done = fix && !error && !rows.some((row) => !row.pack_price);
  if (done) {
    const missing = await supabase
      .from("deliveries")
      .select("delivery_date")
      .or("pack_price.is.null,pack_price.eq.0")
      .order("delivery_date", { ascending: false })
      .limit(1);
    const date = missing.data?.[0]?.delivery_date;
    next = date ? `/delivery?date=${date}&fix=1` : null;
  }

  return (
    <>
      <DayNav base="/delivery" day={day} today={today} from={from} />
      {error ? (
        <LoadFailed
          list
          message="기록을 불러오지 못했어요. 다시 확인해 주세요."
          href={`/delivery?date=${day}`}
        />
      ) : (
        <>
          {/* 날짜를 옮기면 적던 글이 남지 않게 key에 날짜를 둬요. */}
          <DaySummary
            harvestGrams={data?.grams ?? null}
            openDirect={openDirect}
            parcelGrams={parcel.grams}
            parcelUnknown={parcel.unknown}
            deliveryGrams={deliveryGrams}
            day={day}
            others={(others.data ?? []) as OtherItem[]}
            harvestBox={
              <HarvestBox key={day} day={day} grams={data?.grams ?? null} />
            }
          />
          {empty && (
            <p className="py-6 text-center text-sub">
              이 날 적은 기록이 없어요.
            </p>
          )}
          {registryFailed ? (
            <LoadFailed
              list
              message="매장과 팩 종류를 불러오지 못했어요. 다시 확인해 주세요."
              href={`/delivery?date=${day}`}
            />
          ) : (
            <DeliveryCards
              key={day}
              day={day}
              fix={fix}
              // 기록이 없는 날은 매장 카드를 숨기고 "+ 매장 추가하기"만 보여요.
              onlyAdd={empty}
              stores={cards}
              saved={rows.map((row) => ({
                store: row.store_name,
                grams: row.pack_grams,
                count: row.pack_count,
                price: row.pack_price,
              }))}
            />
          )}
          {/* 달 합계는 가끔 보는 것이라, 적는 칸들 아래에 둬요. */}
          <Suspense key={day.slice(0, 7)} fallback={<TotalsLoading />}>
            <MonthSummary day={day} />
          </Suspense>
          {done && <NextMissing href={next} what="가격" />}
          {fromOther &&
            (olderOther ? (
              <NextDay
                href={`/delivery?date=${olderOther}&other=1`}
                label="지난 기타 보기"
              />
            ) : (
              <p role="status" className="py-2 text-center text-sub">
                기타를 모두 봤어요.
              </p>
            ))}
        </>
      )}
    </>
  );
}
