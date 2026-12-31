import { Icon } from "@/app/icons";
import { LoadFailed } from "@/app/history/states";
import { ForStore } from "@/app/delivery/picked-store";
import { returnedBetween, type Adjustment } from "@/lib/adjustments";
import { monthOf, todayInKorea } from "@/lib/days";
import { OTHER_KINDS } from "@/lib/delivery-setup";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";
import { kgLabel } from "@/lib/totals";

// 고른 날이 속한 달의 합계 (S27, D24): 수확·납품·회수 무게. 금액은 통계에서만 봐요.
// 전체와 매장별 것을 모두 만들어 두고, 알약으로 고른 것만 보여요.
// 납품 탭이라서 택배는 넣지 않아요. 읽어서 더하기만 해요.
export async function MonthSummary({
  day,
  stores,
}: {
  day: string;
  stores: string[];
}) {
  const supabase = await createClient();
  const { first, until, label: full } = monthOf(day);
  // 날짜 표시처럼 올해는 연도를 빼요.
  const label =
    day.slice(0, 4) === todayInKorea().slice(0, 4)
      ? full.slice(full.indexOf(" ") + 1)
      : full;

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [harvests, deliveries, others, adjusted] = await Promise.all([
    readAll<{ grams: number }>((from, to) =>
      supabase
        .from("harvests")
        .select("grams")
        .gte("harvest_date", first)
        .lt("harvest_date", until)
        .order("id")
        .range(from, to),
    ),
    readAll<{
      store_name: string;
      pack_grams: number;
      pack_count: number;
    }>((from, to) =>
      supabase
        .from("deliveries")
        .select("store_name, pack_grams, pack_count")
        .gte("delivery_date", first)
        .lt("delivery_date", until)
        .order("id")
        .range(from, to),
    ),
    // 후숙·직접 배송 등 그 밖의 양 (S28)
    readAll<{ kind: string; grams: number }>((from, to) =>
      supabase
        .from("other_amounts")
        .select("kind, grams")
        .gte("amount_date", first)
        .lt("amount_date", until)
        .order("id")
        .range(from, to),
    ),
    // 그 달의 회수·할인 (D31)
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

  if (!harvests || !deliveries || !others || !adjusted) {
    return (
      <LoadFailed
        message={`${label} 합계를 불러오지 못했어요.`}
        href={`/delivery?date=${day}`}
      />
    );
  }

  // 회수는 정리한 날 기준이에요. 납품에서는 빼지 않고 따로 보여요 (D31).
  const returns = returnedBetween(adjusted, first, until);
  const sumGrams = <T extends { pack_grams: number }>(
    rows: T[],
    count: (row: T) => number,
  ) => rows.reduce((sum, row) => sum + row.pack_grams * count(row), 0);

  function card(store: string | null) {
    const mine = <T extends { store_name: string }>(rows: T[]) =>
      store === null ? rows : rows.filter((row) => row.store_name === store);
    const placed = mine(deliveries!);
    const back = mine(returns);
    const empty =
      store === null
        ? !harvests!.length &&
          !deliveries!.length &&
          !others!.length &&
          !adjusted!.length
        : !placed.length && !mine(adjusted!).length;
    if (empty) {
      return (
        <p className="py-3 text-center text-small text-sub">
          {label}
          {store === null ? "" : ` ${store}`}에 적은 기록이 없어요.
        </p>
      );
    }
    // 종류별 합계 (정해진 순서대로, 적은 것만). 기타는 전체에서만 보여요.
    const byKind =
      store === null
        ? OTHER_KINDS.map((kind) => ({
            kind,
            grams: others!
              .filter((row) => row.kind === kind)
              .reduce((sum, row) => sum + row.grams, 0),
          })).filter((item) => item.grams > 0)
        : [];
    const title = `${label} ${store ?? "전체"} 합계`;
    const figures = (
      <>
        {/* 통계 카드처럼 제목 아래에 이름은 왼쪽, 숫자는 오른쪽 */}
        <span className="flex items-center justify-between gap-2">
          <span className="text-strong font-bold">{title}</span>
          {byKind.length > 0 && (
            <span
              aria-hidden="true"
              className="text-sub transition-transform group-open:rotate-180"
            >
              <Icon name="down" />
            </span>
          )}
        </span>
        {store === null && (
          <Figure
            name="수확"
            text={kgLabel(harvests!.reduce((sum, row) => sum + row.grams, 0))}
          />
        )}
        <Figure
          name="납품"
          text={kgLabel(sumGrams(placed, (row) => row.pack_count))}
        />
        <Figure
          name="회수"
          text={kgLabel(sumGrams(back, (row) => row.count))}
        />
      </>
    );
    const box = "rounded-xl border border-line bg-background px-4 py-3";
    // 접어 두면 제목과 합계만 보여요. 눌러서 펼치면 기타가 나와요.
    if (!byKind.length) {
      return (
        <section aria-label={title} className={`${box} flex flex-col gap-1`}>
          {figures}
        </section>
      );
    }
    return (
      <details aria-label={title} className={`group ${box}`}>
        <summary className="flex cursor-pointer list-none flex-col gap-1 [&::-webkit-details-marker]:hidden">
          {figures}
        </summary>
        <ul
          aria-label="기타"
          className="mt-3 flex flex-col gap-1 border-t border-line pt-2"
        >
          <li className="text-small text-sub">기타</li>
          {byKind.map((item) => (
            <li key={item.kind} className="flex justify-between text-small">
              <span>{item.kind}</span>
              <span>{kgLabel(item.grams)}</span>
            </li>
          ))}
        </ul>
      </details>
    );
  }

  return [null, ...stores].map((store) => (
    <ForStore key={store ?? ""} store={store} names={stores}>
      {card(store)}
    </ForStore>
  ));
}

function Figure({ name, text }: { name: string; text: string }) {
  return (
    <span className="flex items-center justify-between gap-2">
      <span>{name}</span>
      <span>{text}</span>
    </span>
  );
}
