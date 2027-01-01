import { Berries, DiaryArt } from "@/app/berry";
import { PageHeader } from "@/app/page-header";
import { StoreGuide } from "@/app/delivery/store-guide";
import { NewUserGuide } from "@/app/onboarding/new-user-guide";
import { cutOf, originalPrice } from "@/lib/adjustments";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DayNav } from "@/app/day-nav";
import { DaySummary } from "@/app/delivery/day-summary";
import type { OtherItem } from "@/app/delivery/other-amounts";
import { DeliveryCards, type CardStore } from "@/app/delivery/delivery-cards";
import { MonthSummary } from "@/app/delivery/month-summary";
import { PickedStoreProvider } from "@/app/delivery/picked-store";
import { LoadFailed, TotalsLoading } from "@/app/history/states";
import { BackToCalendar } from "@/app/from-calendar";
import { BackToStats, NextDay, NextMissing } from "@/app/next-missing";
import { TabBar } from "@/app/tab-bar";
import { readDay, shiftDay, todayInKorea } from "@/lib/days";
import { storeTotal, OTHER_KINDS } from "@/lib/delivery-setup";
import { keepBack, statsHref } from "@/lib/stats-return";
import { sumWeights } from "@/lib/totals";
import { createClient } from "@/lib/supabase/server";
import { PAGE } from "@/app/ui";

// fix=1은 통계에서 "가격 안 적은 칸"을 눌러 온 경우예요.
type SearchParams = Promise<{
  date?: string | string[];
  fix?: string | string[];
  from?: string | string[];
  // other=1은 통계에서 "기타"를 눌러 온 경우예요.
  other?: string | string[];
  // pick은 그때 누른 종류예요 (후숙·직접 배송·기타). 그 알약이 깜빡여요.
  pick?: string | string[];
  // direct=1은 통계에서 "직접 배송의 금액 안 적음"을 눌러 온 경우예요.
  direct?: string | string[];
  // back은 돌아갈 통계의 기간이에요.
  back?: string | string[];
}>;

// 납품 탭 (S21~S23). 날짜를 고르면 그날 화면이 열리고, 그날 수확량과 등록한 매장·규격을 보여 줘요.
export default function DeliveryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className={PAGE}>
      <PageHeader title="로컬 매장" help={<StoreGuide />} />
      <Suspense>
        <NewUserGuide screen="store" />
      </Suspense>
      {/* 달력에서 들어왔을 때의 뒤로 가기. 머리말 아래에 둬야 제목이 밀리지 않아요. */}
      <Suspense>
        <BackToCalendar />
      </Suspense>
      <Suspense
        fallback={
          <p role="status" className="text-center text-small text-sub">
            확인 중 <Berries />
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
  const pick = OTHER_KINDS.find((kind) => kind === query.pick);
  const keep = keepBack(query.back);
  const backHref = statsHref(query.back);

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [
    harvest,
    stores,
    sizes,
    deliveries,
    parcels,
    others,
    adjusted,
    priced,
  ] = await Promise.all([
    supabase
      .from("harvests")
      .select("grams")
      .eq("harvest_date", day)
      .maybeSingle(),
    supabase.from("stores").select("id, name").order("created_at").order("id"),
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
    // 그날 정리한 회수·할인 (D31)
    supabase
      .from("delivery_adjustments")
      .select("*")
      .eq("adjust_date", day)
      .order("created_at"),
    // 회수·할인한 팩의 원래 가격을 찾으려고 2주 전 납품부터 읽어요.
    supabase
      .from("deliveries")
      .select("delivery_date, store_name, pack_grams, pack_price")
      .gte("delivery_date", shiftDay(day, -14))
      .lt("delivery_date", shiftDay(day, 1)),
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
    !others.data?.length &&
    !adjusted.data?.length;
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
  // 지난 것 정리만 남은 매장·규격도 카드에 보여요.
  for (const row of adjusted.data ?? []) {
    let card = cards.find((item) => item.name === row.store_name);
    if (!card) {
      card = { name: row.store_name, registered: false, sizes: [] };
      cards.push(card);
    }
    if (!card.sizes.some((size) => size.grams === row.pack_grams)) {
      card.sizes.push({
        grams: row.pack_grams,
        registered: false,
        price: null,
      });
    }
  }
  for (const card of cards) card.sizes.sort((a, b) => a.grams - b.grams);

  // 이 날 가격을 다 적었으면, 가격이 없는 가장 최근 날을 찾아 안내해요.
  let next: string | null = null;
  // 통계에서 기타를 눌러 왔으면, 그 전에 기타를 적은 날로 이어서 갈 수 있게 해요.
  let olderOther: string | null = null;
  if (fromOther) {
    // 직접 배송처럼 한 종류를 눌러 왔으면, 그 종류를 적은 날만 이어서 가요.
    let older = supabase
      .from("other_amounts")
      .select("amount_date")
      .lt("amount_date", day);
    if (pick) older = older.eq("kind", pick);
    const { data } = await older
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
    next = date ? `/delivery?date=${date}&fix=1${keep}` : null;
  }
  // 직접 배송의 금액을 적으러 온 경우: 이 날을 다 적었으면 다음 안 적은 날로 안내해요.
  const directDone =
    openDirect &&
    !error &&
    !(others.data ?? []).some(
      (row) => row.kind === "직접 배송" && row.amount == null,
    );
  let nextDirect: string | null = null;
  if (directDone) {
    const missing = await supabase
      .from("other_amounts")
      .select("amount_date")
      .eq("kind", "직접 배송")
      .is("amount", null)
      .order("amount_date", { ascending: false })
      .limit(1);
    const date = missing.data?.[0]?.amount_date;
    nextDirect = date ? `/delivery?date=${date}&direct=1${keep}` : null;
  }

  // 고른 매장만 보여 줄 수 있게, 월 합계에도 화면의 매장 이름을 넘겨요.
  const onlyAdd = empty && day !== today;
  const names = registryFailed || onlyAdd ? [] : cards.map((card) => card.name);

  // 회수·할인에서 쓰는, 매장·팩별 원래 가격
  const originalOf = (store: string, grams: number) =>
    originalPrice(priced.data ?? [], {
      adjust_date: day,
      store_name: store,
      pack_grams: grams,
      discard_count: 0,
      discount_count: 0,
      discount_price: null,
    })?.price ?? null;
  const originals: Record<string, number> = {};
  for (const card of cards) {
    for (const size of card.sizes) {
      const { grams } = size;
      // 납품 기록이 없으면 매장에 정해 둔 한 팩 가격을 써요.
      const price = originalOf(card.name, grams) ?? size.price;
      if (price !== null) originals[`${card.name}\n${grams}`] = price;
    }
  }

  return (
    // 가격을 적으러 온 날은 날짜마다 전체부터 보여, 고칠 카드가 숨지 않게 해요.
    <PickedStoreProvider key={fix ? day : ""}>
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
            pick={pick}
            parcelGrams={parcel.grams}
            parcelUnknown={parcel.unknown}
            deliveryGrams={deliveryGrams}
            day={day}
            others={(others.data ?? []) as OtherItem[]}
          />
          {empty && day !== today && (
            <p className="py-6 text-center text-sub">
              <DiaryArt />이 날 적은 기록이 없어요.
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
              originals={originals}
              fix={fix}
              leftovers={
                adjusted.error
                  ? null
                  : (adjusted.data ?? []).map((row) => ({
                      id: row.id,
                      amount: ((cut) => cut.lost + cut.off)(
                        cutOf(priced.data ?? [], { ...row, adjust_date: day }),
                      ),
                      store: row.store_name,
                      grams: row.pack_grams,
                      discard: row.discard_count,
                      discount: row.discount_count,
                      price: row.discount_price,
                      original:
                        row.original_price ??
                        originalOf(row.store_name, row.pack_grams),
                    }))
              }
              // 지난 날 중 기록이 없는 날만 매장 카드를 숨겨요. 오늘은 바로 적을 수 있어야 해요.
              onlyAdd={onlyAdd}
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
            <MonthSummary day={day} stores={names} />
          </Suspense>
          {done && <NextMissing href={next} what="가격" back={backHref} />}
          {directDone && (
            <NextMissing href={nextDirect} what="금액" back={backHref} />
          )}
          {fromOther &&
            (olderOther ? (
              <NextDay
                href={`/delivery?date=${olderOther}&other=1${pick ? `&pick=${encodeURIComponent(pick)}` : ""}${keep}`}
                label={`다음 ${pick ?? "기타"} 보기`}
              />
            ) : (
              <BackToStats
                message={`${pick ?? "기타"} 기록을 모두 봤어요.`}
                href={backHref}
              />
            ))}
        </>
      )}
    </PickedStoreProvider>
  );
}
